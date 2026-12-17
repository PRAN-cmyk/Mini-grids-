import * as THREE from 'three';
import { BoostPad, RepairZone, RoadHazard, TrafficSignalState } from '../game/physics';
import { projectOntoTrack, TrackSplineData } from '../game/trackMath';
import { GraphicsQuality } from '../types/game';
import { ProceduralTextureSet } from './textures';

export interface CityEnvironmentHandle {
  group: THREE.Group;
  roadMaterial: THREE.MeshStandardMaterial;
  updateSignals: (signals: TrafficSignalState[]) => void;
  updatePedestrians: (timeSec: number) => void;
  updateAtmosphere: (roadWetness: number, isNight: boolean) => void;
  dispose: () => void;
}

function buildRoadRibbonGeometry(spline: TrackSplineData, halfWidth: number, yOffset = 0): THREE.BufferGeometry {
  const { samples } = spline;
  const n = samples.length;
  const positions = new Float32Array((n + 1) * 2 * 3);
  const normals = new Float32Array((n + 1) * 2 * 3);
  const uvs = new Float32Array((n + 1) * 2 * 2);
  const indices: number[] = [];

  for (let i = 0; i <= n; i++) {
    const s = samples[i % n];
    const dist = i === n ? spline.totalLength : s.distance;
    const vCoord = dist / 18;

    const lx = s.x - s.nx * halfWidth;
    const lz = s.z - s.nz * halfWidth;
    const rx = s.x + s.nx * halfWidth;
    const rz = s.z + s.nz * halfWidth;

    const vi = i * 2;
    positions[vi * 3] = lx;
    positions[vi * 3 + 1] = yOffset;
    positions[vi * 3 + 2] = lz;

    positions[(vi + 1) * 3] = rx;
    positions[(vi + 1) * 3 + 1] = yOffset;
    positions[(vi + 1) * 3 + 2] = rz;

    normals[vi * 3 + 1] = 1;
    normals[(vi + 1) * 3 + 1] = 1;

    uvs[vi * 2] = 0;
    uvs[vi * 2 + 1] = vCoord;
    uvs[(vi + 1) * 2] = 1;
    uvs[(vi + 1) * 2 + 1] = vCoord;

    if (i < n) {
      const a = vi;
      const b = vi + 1;
      const c = vi + 2;
      const d = vi + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function buildBarrierWallGeometry(
  spline: TrackSplineData,
  offsetFromCenter: number,
  wallHeight: number,
  wallThickness: number,
): THREE.BufferGeometry {
  const { samples } = spline;
  const n = samples.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const innerOffset = offsetFromCenter - Math.sign(offsetFromCenter) * wallThickness * 0.5;
  const outerOffset = offsetFromCenter + Math.sign(offsetFromCenter) * wallThickness * 0.5;

  for (let i = 0; i <= n; i++) {
    const s = samples[i % n];
    const dist = i === n ? spline.totalLength : s.distance;
    const u = dist / 12;

    const ix = s.x + s.nx * innerOffset;
    const iz = s.z + s.nz * innerOffset;
    const ox = s.x + s.nx * outerOffset;
    const oz = s.z + s.nz * outerOffset;

    positions.push(
      ix, 0, iz,
      ix, wallHeight, iz,
      ox, wallHeight, oz,
      ox, 0, oz,
    );
    uvs.push(u, 0, u, 1, u, 1, u, 0);

    if (i < n) {
      const b0 = i * 4;
      const b1 = (i + 1) * 4;
      indices.push(b0 + 0, b1 + 0, b1 + 1, b0 + 0, b1 + 1, b0 + 1);
      indices.push(b0 + 1, b1 + 1, b1 + 2, b0 + 1, b1 + 2, b0 + 2);
      indices.push(b0 + 2, b1 + 2, b1 + 3, b0 + 2, b1 + 3, b0 + 3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildSpikeStripMesh(): { group: THREE.Group; dispose: () => void } {
  const group = new THREE.Group();
  const baseGeo = new THREE.BoxGeometry(4.2, 0.08, 0.48);
  const spikeGeo = new THREE.ConeGeometry(0.06, 0.24, 5);
  const baseMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1.6 });
  const spikeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 });

  const base = new THREE.Mesh(baseGeo, baseMat);
  base.position.y = 0.05;
  group.add(base);

  for (let x = -1.8; x <= 1.8; x += 0.36) {
    const s = new THREE.Mesh(spikeGeo, spikeMat);
    s.position.set(x, 0.16, 0);
    group.add(s);
  }

  return {
    group,
    dispose: () => {
      baseGeo.dispose();
      spikeGeo.dispose();
      baseMat.dispose();
      spikeMat.dispose();
    },
  };
}

const _pedDummy = new THREE.Object3D();

export function buildNeonCityAndTrack(
  spline: TrackSplineData,
  boostPads: BoostPad[],
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
  hazards: RoadHazard[] = [],
  signals: TrafficSignalState[] = [],
  repairZones: RepairZone[] = [],
  quality: GraphicsQuality = 'high',
): CityEnvironmentHandle {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const { track } = spline;

  // 1. Vast reflective ground plane
  const groundGeo = new THREE.PlaneGeometry(5400, 5400);
  groundGeo.rotateX(-Math.PI / 2);
  geometries.push(groundGeo);
  const groundMat = new THREE.MeshStandardMaterial({
    color: 0x050814,
    roughness: 0.35,
    metalness: 0.45,
  });
  materials.push(groundMat);
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.y = -0.18;
  ground.receiveShadow = true;
  group.add(ground);

  // 2. Wet reflective asphalt track ribbon
  const roadGeo = buildRoadRibbonGeometry(spline, spline.roadHalfWidth, 0);
  geometries.push(roadGeo);
  const roadMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.roadColor,
    roughnessMap: textures.roadRoughness,
    roughness: 0.72,
    metalness: 0.18,
    envMapIntensity: 0.55,
  });
  materials.push(roadMaterial);
  const roadMesh = new THREE.Mesh(roadGeo, roadMaterial);
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  // 3. Guardrails + Neon rail strip
  const barrierMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.4,
    metalness: 0.75,
  });
  materials.push(barrierMat);

  for (const side of [-1, 1]) {
    const barrierGeo = buildBarrierWallGeometry(spline, side * (spline.roadHalfWidth + 0.55), 0.85, 0.45);
    geometries.push(barrierGeo);
    group.add(new THREE.Mesh(barrierGeo, barrierMat));

    const railGeo = buildBarrierWallGeometry(spline, side * (spline.roadHalfWidth + 0.35), 0.92, 0.14);
    geometries.push(railGeo);
    const railMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(side === -1 ? track.neonPrimary : track.neonSecondary),
      emissive: new THREE.Color(side === -1 ? track.neonPrimary : track.neonSecondary),
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });
    materials.push(railMat);
    group.add(new THREE.Mesh(railGeo, railMat));
  }

  // 4. Boost Pads
  const padGeo = new THREE.PlaneGeometry(3.2, 6.8);
  padGeo.rotateX(-Math.PI / 2);
  geometries.push(padGeo);
  const padMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.boostPad,
    emissive: new THREE.Color(track.neonPrimary),
    emissiveMap: textures.boostPad,
    emissiveIntensity: 1.7,
    roughness: 0.25,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  materials.push(padMat);
  for (const pad of boostPads) {
    const padMesh = new THREE.Mesh(padGeo, padMat);
    padMesh.position.set(pad.x, 0.03, pad.z);
    padMesh.rotation.y = pad.heading;
    group.add(padMesh);
  }

  // 4b. Gas / Repair Pit Zones
  if (repairZones.length > 0) {
    const rzPadGeo = new THREE.PlaneGeometry(4.4, 8.6);
    rzPadGeo.rotateX(-Math.PI / 2);
    const rzPillarGeo = new THREE.BoxGeometry(0.45, 4.5, 0.45);
    const rzSignGeo = new THREE.BoxGeometry(4.8, 0.8, 0.4);
    geometries.push(rzPadGeo, rzPillarGeo, rzSignGeo);

    const rzMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 2.0,
      transparent: true,
      opacity: 0.55,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const rzFrameMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, metalness: 0.7, roughness: 0.35 });
    materials.push(rzMat, rzFrameMat);

    for (const rz of repairZones) {
      const g = new THREE.Group();
      g.position.set(rz.x, 0, rz.z);
      g.rotation.y = rz.heading;

      const floorPad = new THREE.Mesh(rzPadGeo, rzMat);
      floorPad.position.y = 0.035;
      g.add(floorPad);

      for (const sx of [-2.2, 2.2]) {
        const p = new THREE.Mesh(rzPillarGeo, rzFrameMat);
        p.position.set(sx, 2.25, 0);
        g.add(p);
      }
      const sign = new THREE.Mesh(rzSignGeo, rzMat);
      sign.position.set(0, 4.3, 0);
      g.add(sign);
      group.add(g);
    }
  }

  // 4c. Road Hazard Barriers
  if (hazards.length > 0) {
    const hzBaseGeo = new THREE.BoxGeometry(3.2, 0.68, 0.72);
    const hzStripeGeo = new THREE.BoxGeometry(3.0, 0.22, 0.76);
    const hzBeaconGeo = new THREE.CylinderGeometry(0.16, 0.22, 0.24, 10);
    geometries.push(hzBaseGeo, hzStripeGeo, hzBeaconGeo);

    const hzBaseMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55, metalness: 0.45 });
    const hzWarnMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 2.2, roughness: 0.25 });
    const hzBeaconMat = new THREE.MeshStandardMaterial({ color: 0xff2a4b, emissive: 0xff1e42, emissiveIntensity: 3.0, roughness: 0.2 });
    materials.push(hzBaseMat, hzWarnMat, hzBeaconMat);

    for (const hz of hazards) {
      const hg = new THREE.Group();
      hg.position.set(hz.x, 0, hz.z);
      hg.rotation.y = hz.heading;

      const base = new THREE.Mesh(hzBaseGeo, hzBaseMat);
      base.position.y = 0.34;
      const stripe = new THREE.Mesh(hzStripeGeo, hzWarnMat);
      stripe.position.y = 0.46;
      hg.add(base, stripe);

      for (const bx of [-1.1, 1.1]) {
        const beacon = new THREE.Mesh(hzBeaconGeo, hzBeaconMat);
        beacon.position.set(bx, 0.80, 0);
        hg.add(beacon);
      }
      group.add(hg);
    }
  }

  // 5. Start / Finish Arch
  const s0 = spline.samples[0];
  const archGroup = new THREE.Group();
  archGroup.position.set(s0.x, 0, s0.z);
  archGroup.rotation.y = Math.atan2(s0.tx, s0.tz);

  const pillarGeo = new THREE.BoxGeometry(1.4, 9.5, 1.4);
  geometries.push(pillarGeo);
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.25 });
  materials.push(pillarMat);

  for (const side of [-1, 1]) {
    const p = new THREE.Mesh(pillarGeo, pillarMat);
    p.position.set(side * (spline.roadHalfWidth + 1.4), 4.75, 0);
    archGroup.add(p);
  }

  const beamGeo = new THREE.BoxGeometry(track.roadWidth + 4.4, 2.4, 1.2);
  geometries.push(beamGeo);
  const bannerMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.startBanner,
    emissive: 0xffffff,
    emissiveMap: textures.startBanner,
    emissiveIntensity: 1.15,
    roughness: 0.2,
  });
  materials.push(bannerMat);
  const beam = new THREE.Mesh(beamGeo, bannerMat);
  beam.position.set(0, 8.8, 0);
  archGroup.add(beam);

  const startLineGeo = new THREE.PlaneGeometry(track.roadWidth - 1.5, 2.6);
  startLineGeo.rotateX(-Math.PI / 2);
  geometries.push(startLineGeo);
  const startLine = new THREE.Mesh(startLineGeo, bannerMat);
  startLine.position.set(0, 0.035, 0);
  archGroup.add(startLine);
  group.add(archGroup);

  // 5b. Live Traffic Signal Gantries
  const signalHeads: Array<{
    id: string;
    redMat: THREE.MeshStandardMaterial;
    yellowMat: THREE.MeshStandardMaterial;
    greenMat: THREE.MeshStandardMaterial;
  }> = [];
  if (signals.length > 0) {
    const sigPoleGeo = new THREE.BoxGeometry(0.42, 7.6, 0.42);
    const sigBeamGeo = new THREE.BoxGeometry(track.roadWidth + 2.8, 0.36, 0.36);
    const sigBoxGeo = new THREE.BoxGeometry(0.95, 2.2, 0.55);
    const bulbGeo = new THREE.CircleGeometry(0.24, 14);
    geometries.push(sigPoleGeo, sigBeamGeo, sigBoxGeo, bulbGeo);

    for (const sig of signals) {
      const s = projectOntoTrack(spline, sig.x, sig.z).sample;
      const sg = new THREE.Group();
      sg.position.set(sig.x, 0, sig.z);
      sg.rotation.y = sig.heading;

      for (const side of [-1, 1]) {
        const pole = new THREE.Mesh(sigPoleGeo, pillarMat);
        pole.position.set(side * (spline.roadHalfWidth + 1.2), 3.8, 0);
        sg.add(pole);
      }
      const cross = new THREE.Mesh(sigBeamGeo, pillarMat);
      cross.position.set(0, 7.4, 0);
      sg.add(cross);

      const box = new THREE.Mesh(sigBoxGeo, pillarMat);
      box.position.set(0, 6.7, 0);
      sg.add(box);

      const redMat = new THREE.MeshStandardMaterial({ color: 0xff1e42, emissive: 0xff0033, emissiveIntensity: 0.1 });
      const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.1 });
      const greenMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x10b981, emissiveIntensity: 3.0 });
      materials.push(redMat, yellowMat, greenMat);

      for (const zDir of [-0.29, 0.29]) {
        const rotY = zDir < 0 ? Math.PI : 0;
        const rM = new THREE.Mesh(bulbGeo, redMat);
        rM.position.set(0, 7.32, zDir);
        rM.rotation.y = rotY;
        const yM = new THREE.Mesh(bulbGeo, yellowMat);
        yM.position.set(0, 6.7, zDir);
        yM.rotation.y = rotY;
        const gM = new THREE.Mesh(bulbGeo, greenMat);
        gM.position.set(0, 6.08, zDir);
        gM.rotation.y = rotY;
        sg.add(rM, yM, gM);
      }
      void s;
      group.add(sg);
      signalHeads.push({ id: sig.id, redMat, yellowMat, greenMat });
    }
  }

  // 6. Overhead Neon Light Gantries
  const gantryCount = quality === 'low' ? 18 : 30;
  const gantryPostGeo = new THREE.BoxGeometry(0.45, 8.2, 0.45);
  const gantryBarGeo = new THREE.BoxGeometry(track.roadWidth + 2.8, 0.28, 0.28);
  geometries.push(gantryPostGeo, gantryBarGeo);

  const postInst = new THREE.InstancedMesh(gantryPostGeo, pillarMat, gantryCount * 2);
  const barMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(track.neonPrimary),
    emissive: new THREE.Color(track.neonPrimary),
    emissiveIntensity: 1.6,
  });
  materials.push(barMat);
  const barInst = new THREE.InstancedMesh(gantryBarGeo, barMat, gantryCount);

  const dummy = new THREE.Object3D();
  for (let i = 0; i < gantryCount; i++) {
    const idx = Math.floor(((i + 0.5) / gantryCount) * spline.samples.length);
    const s = spline.samples[idx];
    const yaw = Math.atan2(s.tx, s.tz);

    dummy.position.set(s.x, 8.0, s.z);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    barInst.setMatrixAt(i, dummy.matrix);

    for (let side = 0; side < 2; side++) {
      const sign = side === 0 ? -1 : 1;
      dummy.position.set(
        s.x + s.nx * sign * (spline.roadHalfWidth + 1.2),
        4.1,
        s.z + s.nz * sign * (spline.roadHalfWidth + 1.2),
      );
      dummy.updateMatrix();
      postInst.setMatrixAt(i * 2 + side, dummy.matrix);
    }
  }
  postInst.instanceMatrix.needsUpdate = true;
  barInst.instanceMatrix.needsUpdate = true;
  postInst.computeBoundingSphere();
  barInst.computeBoundingSphere();
  group.add(postInst, barInst);

  // 7. Zone-Aware District Structures: Tunnels, Bridges, Coastal Ocean, Mountain Cliffs, Industrial Towers & City Skyscrapers
  const tunnelArchGeo = new THREE.TorusGeometry(spline.roadHalfWidth + 2.2, 0.65, 6, 18, Math.PI);
  const tunnelShellGeo = new THREE.CylinderGeometry(
    spline.roadHalfWidth + 2.8,
    spline.roadHalfWidth + 2.8,
    18,
    16,
    1,
    true,
    -Math.PI * 0.5,
    Math.PI,
  );
  tunnelShellGeo.rotateZ(Math.PI / 2);
  tunnelShellGeo.rotateY(Math.PI / 2);
  const pylonBridgeGeo = new THREE.BoxGeometry(2.2, 34, 2.2);
  const rockGeo = new THREE.ConeGeometry(16, 46, 6);
  const siloGeo = new THREE.CylinderGeometry(8, 10, 44, 14);
  geometries.push(tunnelArchGeo, tunnelShellGeo, pylonBridgeGeo, rockGeo, siloGeo);

  const rockMat = new THREE.MeshStandardMaterial({ color: 0x1e2536, roughness: 0.92, metalness: 0.08, flatShading: true });
  const siloMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.72 });
  const tunnelMat = new THREE.MeshStandardMaterial({ color: 0x0b1222, roughness: 0.55, metalness: 0.5, side: THREE.DoubleSide });
  const waterMat = new THREE.MeshPhysicalMaterial({ color: 0x04152b, roughness: 0.08, metalness: 0.6, clearcoat: 1.0 });
  materials.push(rockMat, siloMat, tunnelMat, waterMat);

  let hasCoastalWater = false;
  for (let i = 0; i < spline.samples.length; i += 8) {
    const s = spline.samples[i];
    const yaw = Math.atan2(s.tx, s.tz);

    if (s.zone === 'tunnel') {
      const shell = new THREE.Mesh(tunnelShellGeo, tunnelMat);
      shell.position.set(s.x, 0, s.z);
      shell.rotation.y = yaw;
      group.add(shell);

      const rib = new THREE.Mesh(tunnelArchGeo, barMat);
      rib.position.set(s.x, 0, s.z);
      rib.rotation.y = yaw;
      group.add(rib);
    } else if (s.zone === 'bridge' && i % 24 === 0) {
      for (const side of [-1, 1]) {
        const pylon = new THREE.Mesh(pylonBridgeGeo, pillarMat);
        pylon.position.set(
          s.x + s.nx * side * (spline.roadHalfWidth + 2.4),
          17,
          s.z + s.nz * side * (spline.roadHalfWidth + 2.4),
        );
        pylon.rotation.y = yaw;
        group.add(pylon);
      }
    } else if (s.zone === 'coastal' && !hasCoastalWater) {
      hasCoastalWater = true;
      const waterGeo = new THREE.PlaneGeometry(1800, 1800);
      waterGeo.rotateX(-Math.PI / 2);
      geometries.push(waterGeo);
      const water = new THREE.Mesh(waterGeo, waterMat);
      water.position.set(s.x + s.nx * 920, -0.1, s.z + s.nz * 920);
      group.add(water);
    } else if (s.zone === 'mountain' && i % 16 === 0) {
      for (const side of [-1, 1]) {
        const cliff = new THREE.Mesh(rockGeo, rockMat);
        cliff.position.set(
          s.x + s.nx * side * (spline.roadHalfWidth + 24),
          18,
          s.z + s.nz * side * (spline.roadHalfWidth + 24),
        );
        cliff.rotation.y = (i * 0.7) % Math.PI;
        cliff.scale.set(1.2, 0.9 + (i % 3) * 0.4, 1.3);
        group.add(cliff);
      }
    } else if (s.zone === 'industrial' && i % 32 === 0) {
      const silo = new THREE.Mesh(siloGeo, siloMat);
      silo.position.set(
        s.x + s.nx * (spline.roadHalfWidth + 26),
        22,
        s.z + s.nz * (spline.roadHalfWidth + 26),
      );
      group.add(silo);
    }
  }

  // 8. Skyline Buildings (InstancedMesh, district height scaled by zone)
  const bldgGeo = new THREE.BoxGeometry(1, 1, 1);
  geometries.push(bldgGeo);
  const bldgMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.buildingFacade,
    emissive: 0x38bdf8,
    emissiveMap: textures.buildingFacade,
    emissiveIntensity: 0.72,
    roughness: 0.35,
    metalness: 0.65,
  });
  materials.push(bldgMat);

  const buildingCandidates: Array<{ x: number; z: number; w: number; d: number; h: number; yaw: number; color: THREE.Color }> = [];
  const clearance = spline.roadHalfWidth + 16;

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const stationCount = quality === 'low' ? 54 : 76;
  const rowOffsets = quality === 'low' ? [14, 54] : [14, 52, 98];
  for (let si = 0; si < stationCount; si++) {
    const sampleIdx = Math.floor((si / stationCount) * spline.samples.length);
    const s = spline.samples[sampleIdx];
    const baseYaw = Math.atan2(s.tx, s.tz);

    // Leave coastal open water side unobstructed on coastal stretches
    const sides = s.zone === 'coastal' ? [-1] : [-1, 1];
    for (const side of sides) {
      for (let ri = 0; ri < rowOffsets.length; ri++) {
        if (ri === 2 && si % 2 === 1) continue;
        const alongJitter = (rand() - 0.5) * 18;
        const lateralDist = clearance + rowOffsets[ri] + rand() * 16;
        const wx = s.x + s.nx * side * lateralDist + s.tx * alongJitter;
        const wz = s.z + s.nz * side * lateralDist + s.tz * alongJitter;

        const proj = projectOntoTrack(spline, wx, wz);
        if (Math.abs(proj.lateralOffset) < clearance) continue;

        let tooClose = false;
        for (let bi = buildingCandidates.length - 1; bi >= Math.max(0, buildingCandidates.length - 28); bi--) {
          const prev = buildingCandidates[bi];
          const dx = prev.x - wx;
          const dz = prev.z - wz;
          if (dx * dx + dz * dz < 26 * 26) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;

        const zoneHeightScale =
          s.zone === 'residential'
            ? 0.42
            : s.zone === 'industrial'
              ? 0.55
              : s.zone === 'mountain'
                ? 0.35
                : 1.0;

        const w = 16 + rand() * 16;
        const d = 16 + rand() * 16;
        const h = (42 + ri * 22 + rand() * 120) * zoneHeightScale;
        const tint = new THREE.Color().setHSL(0.52 + rand() * 0.32, 0.35, 0.78);
        buildingCandidates.push({
          x: wx,
          z: wz,
          w,
          d,
          h,
          yaw: baseYaw + Math.floor(rand() * 2) * (Math.PI * 0.5),
          color: tint,
        });
      }
    }
  }

  const maxBldgs = buildingCandidates.length;
  const bldgInst = new THREE.InstancedMesh(bldgGeo, bldgMat, maxBldgs);
  const crownGeo = new THREE.BoxGeometry(1.02, 0.04, 1.02);
  geometries.push(crownGeo);
  const crownMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  materials.push(crownMat);
  const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, maxBldgs);

  const neonChoices = [
    new THREE.Color(track.neonPrimary),
    new THREE.Color(track.neonSecondary),
    new THREE.Color('#a855f7'),
    new THREE.Color('#ffb703'),
  ];

  for (let i = 0; i < maxBldgs; i++) {
    const b = buildingCandidates[i];
    dummy.position.set(b.x, b.h * 0.5 - 0.2, b.z);
    dummy.rotation.set(0, b.yaw, 0);
    dummy.scale.set(b.w, b.h, b.d);
    dummy.updateMatrix();
    bldgInst.setMatrixAt(i, dummy.matrix);
    bldgInst.setColorAt(i, b.color);

    dummy.position.set(b.x, b.h - 0.8, b.z);
    dummy.scale.set(b.w, 16, b.d);
    dummy.updateMatrix();
    crownInst.setMatrixAt(i, dummy.matrix);
    crownInst.setColorAt(i, neonChoices[i % neonChoices.length]);
  }
  bldgInst.instanceMatrix.needsUpdate = true;
  if (bldgInst.instanceColor) bldgInst.instanceColor.needsUpdate = true;
  bldgInst.computeBoundingSphere();

  crownInst.instanceMatrix.needsUpdate = true;
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
  crownInst.computeBoundingSphere();
  group.add(bldgInst, crownInst);

  // 9. Animated Instanced Pedestrians along city & residential sidewalks
  const pedCount = quality === 'low' ? 24 : 48;
  const pedGeo = new THREE.CapsuleGeometry(0.24, 1.15, 4, 8);
  geometries.push(pedGeo);
  const pedMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 });
  materials.push(pedMat);
  const pedInst = new THREE.InstancedMesh(pedGeo, pedMat, pedCount);
  pedInst.frustumCulled = false;

  const pedestrians = Array.from({ length: pedCount }, (_, i) => {
    const idx = Math.floor(((i + 0.25) / pedCount) * spline.samples.length);
    const s = spline.samples[idx];
    const side = i % 2 === 0 ? -1 : 1;
    const distOut = spline.roadHalfWidth + 3.8 + (i % 3) * 0.8;
    return {
      baseX: s.x + s.nx * side * distOut,
      baseZ: s.z + s.nz * side * distOut,
      tx: s.tx,
      tz: s.tz,
      phase: i * 0.9,
      speed: 1.2 + (i % 4) * 0.35,
    };
  });
  for (let i = 0; i < pedCount; i++) {
    pedInst.setColorAt(i, new THREE.Color().setHSL((i * 0.17) % 1, 0.55, 0.65));
  }
  if (pedInst.instanceColor) pedInst.instanceColor.needsUpdate = true;
  group.add(pedInst);

  // 10. Roadside Billboards
  const boardGeo = new THREE.PlaneGeometry(16, 8);
  const boardBackGeo = new THREE.BoxGeometry(16.6, 8.6, 0.5);
  geometries.push(boardGeo, boardBackGeo);

  const boardMats = textures.billboards.map((tex) => {
    const m = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex,
      emissive: 0xffffff,
      emissiveMap: tex,
      emissiveIntensity: 1.05,
      roughness: 0.2,
    });
    materials.push(m);
    return m;
  });

  const billboardCount = 20;
  for (let i = 0; i < billboardCount; i++) {
    const idx = Math.floor(((i + 0.35) / billboardCount) * spline.samples.length);
    const s = spline.samples[idx];
    const side = i % 2 === 0 ? -1 : 1;
    const distOut = spline.roadHalfWidth + 6.5;

    const holder = new THREE.Group();
    holder.position.set(s.x + s.nx * side * distOut, 10.5, s.z + s.nz * side * distOut);
    holder.rotation.y = Math.atan2(-s.tx, -s.tz) + side * 0.28;

    const frame = new THREE.Mesh(boardBackGeo, pillarMat);
    const face = new THREE.Mesh(boardGeo, boardMats[i % boardMats.length]);
    face.position.z = 0.28;
    const pole = new THREE.Mesh(pillarGeo, pillarMat);
    pole.scale.set(0.5, 1.1, 0.5);
    pole.position.set(0, -5.8, -0.2);

    holder.add(frame, face, pole);
    group.add(holder);
  }

  return {
    group,
    roadMaterial,
    updateSignals: (liveSignals) => {
      for (const sh of signalHeads) {
        const match = liveSignals.find((x) => x.id === sh.id);
        if (!match) continue;
        sh.redMat.emissiveIntensity = match.phase === 'red' ? 3.8 : 0.12;
        sh.yellowMat.emissiveIntensity = match.phase === 'yellow' ? 3.8 : 0.12;
        sh.greenMat.emissiveIntensity = match.phase === 'green' ? 3.8 : 0.12;
      }
    },
    updatePedestrians: (timeSec) => {
      for (let i = 0; i < pedCount; i++) {
        const p = pedestrians[i];
        const walk = Math.sin(timeSec * p.speed + p.phase) * 4.5;
        const bob = Math.abs(Math.sin(timeSec * p.speed * 4 + p.phase)) * 0.08;
        _pedDummy.position.set(p.baseX + p.tx * walk, 0.85 + bob, p.baseZ + p.tz * walk);
        _pedDummy.rotation.set(0, Math.atan2(p.tx, p.tz), 0);
        _pedDummy.scale.set(1, 1, 1);
        _pedDummy.updateMatrix();
        pedInst.setMatrixAt(i, _pedDummy.matrix);
      }
      pedInst.instanceMatrix.needsUpdate = true;
    },
    updateAtmosphere: (roadWetness, isNight) => {
      roadMaterial.roughness = 0.85 - roadWetness * 0.58;
      roadMaterial.metalness = 0.08 + roadWetness * 0.34;
      roadMaterial.envMapIntensity = 0.35 + roadWetness * 0.85;
      groundMat.roughness = 0.65 - roadWetness * 0.38;
      groundMat.metalness = 0.25 + roadWetness * 0.32;
      bldgMat.emissiveIntensity = isNight ? 0.78 : 0.18;
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
