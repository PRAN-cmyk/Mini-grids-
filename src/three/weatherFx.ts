import * as THREE from 'three';
import { GraphicsQuality, TimeOfDay, WeatherType } from '../types/game';

export interface AtmospherePreset {
  skyColor: number;
  fogColor: number;
  fogDensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  keyColor: number;
  keyIntensity: number;
  keyPos: [number, number, number];
  rimColor: number;
  rimIntensity: number;
  exposure: number;
  roadWetness: number; // 0..1
  rainRate: number; // 0..1
  fogRate: number; // 0..1 volumetric mist wisps
  stormFlash: boolean;
}

const TIME_BASE: Record<TimeOfDay, Omit<AtmospherePreset, 'rainRate' | 'fogRate' | 'stormFlash' | 'roadWetness'>> = {
  night: {
    skyColor: 0x050814,
    fogColor: 0x091024,
    fogDensity: 0.0021,
    hemiSky: 0x38bdf8,
    hemiGround: 0x050814,
    hemiIntensity: 0.6,
    keyColor: 0xdbeafe,
    keyIntensity: 0.95,
    keyPos: [80, 140, 60],
    rimColor: 0xff2a85,
    rimIntensity: 0.55,
    exposure: 1.15,
  },
  sunrise: {
    skyColor: 0x2c1b3d,
    fogColor: 0x5c3456,
    fogDensity: 0.0019,
    hemiSky: 0xfdba74,
    hemiGround: 0x1e1b4b,
    hemiIntensity: 0.9,
    keyColor: 0xffb36b,
    keyIntensity: 1.45,
    keyPos: [140, 48, -90],
    rimColor: 0x38bdf8,
    rimIntensity: 0.48,
    exposure: 1.2,
  },
  sunset: {
    skyColor: 0x2a122c,
    fogColor: 0x562138,
    fogDensity: 0.002,
    hemiSky: 0xfb7185,
    hemiGround: 0x17153b,
    hemiIntensity: 0.85,
    keyColor: 0xff7b54,
    keyIntensity: 1.38,
    keyPos: [-130, 42, 85],
    rimColor: 0xa855f7,
    rimIntensity: 0.52,
    exposure: 1.18,
  },
  day: {
    skyColor: 0x3b6ea5,
    fogColor: 0x628ec0,
    fogDensity: 0.0014,
    hemiSky: 0xe0f2fe,
    hemiGround: 0x1e293b,
    hemiIntensity: 1.15,
    keyColor: 0xfff7ed,
    keyIntensity: 1.85,
    keyPos: [95, 165, 70],
    rimColor: 0x93c5fd,
    rimIntensity: 0.4,
    exposure: 1.05,
  },
};

export function getAtmospherePreset(timeOfDay: TimeOfDay, weather: WeatherType): AtmospherePreset {
  const base = TIME_BASE[timeOfDay] ?? TIME_BASE.night;
  let fogDensity = base.fogDensity;
  let keyIntensity = base.keyIntensity;
  let hemiIntensity = base.hemiIntensity;
  let roadWetness = 0.25;
  let rainRate = 0;
  let fogRate = 0;
  let stormFlash = false;
  let skyColor = base.skyColor;
  let fogColor = base.fogColor;

  if (weather === 'fog') {
    fogDensity = 0.0112;
    keyIntensity *= 0.68;
    hemiIntensity *= 1.12;
    roadWetness = 0.48;
    fogRate = 1.0;
    if (timeOfDay === 'night') {
      skyColor = 0x1e293b;
      fogColor = 0x334155;
    } else if (timeOfDay === 'day') {
      skyColor = 0x94a3b8;
      fogColor = 0xcbd5e1;
    } else {
      fogColor = 0x7a657c;
    }
  } else if (weather === 'rain') {
    fogDensity = Math.max(fogDensity, 0.0038);
    keyIntensity *= 0.8;
    roadWetness = 0.85;
    rainRate = 0.56;
    fogRate = 0.28;
  } else if (weather === 'heavy_rain') {
    fogDensity = Math.max(fogDensity, 0.0056);
    keyIntensity *= 0.65;
    roadWetness = 1.0;
    rainRate = 0.92;
    fogRate = 0.45;
  } else if (weather === 'storm') {
    fogDensity = Math.max(fogDensity, 0.0064);
    keyIntensity *= 0.55;
    hemiIntensity *= 0.78;
    roadWetness = 1.0;
    rainRate = 1.0;
    fogRate = 0.55;
    stormFlash = true;
    if (timeOfDay === 'day') {
      skyColor = 0x1c273b;
      fogColor = 0x26344a;
    }
  }

  return {
    ...base,
    skyColor,
    fogColor,
    fogDensity,
    keyIntensity,
    hemiIntensity,
    roadWetness,
    rainRate,
    fogRate,
    stormFlash,
  };
}

export interface WeatherRainSystem {
  mesh: THREE.InstancedMesh;
  update: (
    dt: number,
    centerX: number,
    centerZ: number,
    heading: number,
    speedMs: number,
    rainRate: number,
    stormFlash: boolean,
    keyLight: THREE.DirectionalLight,
    baseKeyIntensity: number,
  ) => number; // returns active lightning flash boost 0..1
  dispose: () => void;
}

const _rainDummy = new THREE.Object3D();

export function createWeatherRainSystem(quality: GraphicsQuality): WeatherRainSystem {
  const maxDrops = quality === 'high' ? 480 : quality === 'medium' ? 290 : 165;
  const geo = new THREE.BoxGeometry(0.024, 2.2, 0.024);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xdbeafe,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    fog: false,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, maxDrops);
  mesh.frustumCulled = false;
  mesh.visible = false;

  const spawnOffset = () => {
    let x = (Math.random() - 0.5) * 48;
    let z = (Math.random() - 0.5) * 48;
    if (x * x + z * z < 16) {
      x += x >= 0 ? 4.5 : -4.5;
    }
    return { ox: x, oz: z };
  };

  const drops = Array.from({ length: maxDrops }, () => {
    const pos = spawnOffset();
    return {
      ox: pos.ox,
      oy: Math.random() * 20,
      oz: pos.oz,
      speed: 30 + Math.random() * 16,
    };
  });

  let flashTimer = 2.6;
  let flashBurst = 0;

  return {
    mesh,
    update: (dt, centerX, centerZ, heading, speedMs, rainRate, stormFlash, keyLight, baseKeyIntensity) => {
      if (rainRate <= 0.01) {
        mesh.visible = false;
        keyLight.intensity = baseKeyIntensity;
        return 0;
      }

      mesh.visible = true;
      mat.opacity = 0.44 + rainRate * 0.28;

      const fx = Math.sin(heading);
      const fz = Math.cos(heading);
      const focusX = centerX + fx * 17;
      const focusZ = centerZ + fz * 17;

      const speedStretch = 0.9 + rainRate * 0.55 + Math.min(1.4, speedMs / 55);
      const streakPitch = Math.min(0.75, 0.14 + (speedMs / 95) * 0.48 + rainRate * 0.14);

      const activeCount = Math.floor(maxDrops * rainRate);
      for (let i = 0; i < maxDrops; i++) {
        if (i >= activeCount) {
          _rainDummy.position.set(0, -120, 0);
          _rainDummy.scale.setScalar(0.001);
        } else {
          const d = drops[i];
          d.oy -= d.speed * (0.85 + rainRate * 0.4) * dt;
          if (d.oy < 0) {
            const pos = spawnOffset();
            d.oy = 17 + Math.random() * 5;
            d.ox = pos.ox;
            d.oz = pos.oz;
          }
          _rainDummy.position.set(focusX + d.ox, d.oy, focusZ + d.oz);
          // Align slant toward player driving direction so high-speed rain forms streaks
          _rainDummy.rotation.set(streakPitch, heading, -0.07);
          _rainDummy.scale.set(1, speedStretch, 1);
        }
        _rainDummy.updateMatrix();
        mesh.setMatrixAt(i, _rainDummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;

      let flashNorm = 0;
      if (stormFlash) {
        flashTimer -= dt;
        if (flashTimer <= 0) {
          flashTimer = 3.4 + Math.random() * 5.2;
          flashBurst = 0.34;
        }
        if (flashBurst > 0) {
          flashBurst = Math.max(0, flashBurst - dt);
          flashNorm = flashBurst / 0.34;
          keyLight.intensity = baseKeyIntensity + flashBurst * 12;
        } else {
          keyLight.intensity = baseKeyIntensity;
        }
      } else {
        keyLight.intensity = baseKeyIntensity;
      }
      return flashNorm;
    },
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}

export interface WeatherFogSystem {
  mesh: THREE.InstancedMesh;
  update: (dt: number, centerX: number, centerZ: number, heading: number, cameraYaw: number, fogRate: number) => void;
  dispose: () => void;
}

function createMistTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0, 'rgba(226, 232, 240, 0.42)');
    grad.addColorStop(0.5, 'rgba(148, 163, 184, 0.18)');
    grad.addColorStop(1, 'rgba(148, 163, 184, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const _fogDummy = new THREE.Object3D();

export function createWeatherFogSystem(quality: GraphicsQuality): WeatherFogSystem {
  const maxWisps = quality === 'high' ? 28 : quality === 'medium' ? 20 : 12;
  const tex = createMistTexture();
  const geo = new THREE.PlaneGeometry(18, 7.5);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    color: 0xcbd5e1,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.DoubleSide,
    fog: false,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, maxWisps);
  mesh.frustumCulled = false;
  mesh.visible = false;

  const wisps = Array.from({ length: maxWisps }, (_, i) => ({
    forwardDist: 10 + (i / maxWisps) * 65,
    lateralOffset: ((i % 5) - 2) * 9 + (Math.random() - 0.5) * 4,
    height: 1.6 + (i % 4) * 1.1,
    driftPhase: i * 1.37,
    scale: 0.85 + (i % 3) * 0.38,
  }));

  let elapsed = 0;

  return {
    mesh,
    update: (dt, centerX, centerZ, heading, cameraYaw, fogRate) => {
      if (fogRate <= 0.02) {
        mesh.visible = false;
        return;
      }
      elapsed += dt;
      mesh.visible = true;
      mat.opacity = 0.14 + fogRate * 0.34;

      const fx = Math.sin(heading);
      const fz = Math.cos(heading);
      const rx = -fz;
      const rz = fx;
      const activeCount = Math.max(1, Math.floor(maxWisps * fogRate));

      for (let i = 0; i < maxWisps; i++) {
        if (i >= activeCount) {
          _fogDummy.position.set(0, -120, 0);
          _fogDummy.scale.setScalar(0.001);
        } else {
          const w = wisps[i];
          const sway = Math.sin(elapsed * 0.55 + w.driftPhase) * 3.5;
          const x = centerX + fx * w.forwardDist + rx * (w.lateralOffset + sway);
          const z = centerZ + fz * w.forwardDist + rz * (w.lateralOffset + sway);
          _fogDummy.position.set(x, w.height, z);
          _fogDummy.rotation.set(0, cameraYaw, 0);
          _fogDummy.scale.set(w.scale * (0.9 + fogRate * 0.35), w.scale, 1);
        }
        _fogDummy.updateMatrix();
        mesh.setMatrixAt(i, _fogDummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose: () => {
      tex.dispose();
      geo.dispose();
      mat.dispose();
    },
  };
}
