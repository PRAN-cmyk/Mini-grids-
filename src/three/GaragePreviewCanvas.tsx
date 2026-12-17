import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getCarSpec } from '../game/progression';
import { CarCustomization } from '../types/game';
import { buildSportsCar, CarMeshRig } from './carBuilder';
import { createCarPbrTextures, createContactShadowTexture } from './textures';

interface GaragePreviewCanvasProps {
  carId: string;
  carColor: string;
  customization?: Partial<CarCustomization>;
  damagePct?: number;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const GaragePreviewCanvas: React.FC<GaragePreviewCanvasProps> = ({
  carId,
  carColor,
  customization,
  damagePct = 0,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const updateCarRef = useRef<((id: string, color: string, cust?: Partial<CarCustomization>, dmg?: number) => void) | null>(null);
  const carPropsRef = useRef({ carId, carColor, customization, damagePct });
  carPropsRef.current = { carId, carColor, customization, damagePct };

  const customSignature = JSON.stringify(customization ?? {});

  useEffect(() => {
    if (updateCarRef.current) {
      updateCarRef.current(carId, carColor, customization, damagePct);
    }
  }, [carId, carColor, customSignature, damagePct, customization]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.setPixelRatio(isSoftwareGl ? 0.85 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth || 640, container.clientHeight || 360);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070b18);
    scene.fog = new THREE.FogExp2(0x070b18, 0.032);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      40,
      (container.clientWidth || 640) / (container.clientHeight || 360),
      0.1,
      100,
    );
    camera.position.set(3.8, 1.62, 4.7);
    camera.lookAt(0, 0.5, 0);

    const hemi = new THREE.HemisphereLight(0x38bdf8, 0x0f172a, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.6);
    keyLight.position.set(5, 8, 5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 25;
      keyLight.shadow.camera.left = -4;
      keyLight.shadow.camera.right = 4;
      keyLight.shadow.camera.top = 4;
      keyLight.shadow.camera.bottom = -4;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimMagenta = new THREE.DirectionalLight(0xff2a85, 1.0);
    rimMagenta.position.set(-5, 3, -5);
    scene.add(rimMagenta);

    const rimCyan = new THREE.DirectionalLight(0x00e5ff, 0.8);
    rimCyan.position.set(5, 2, -4);
    scene.add(rimCyan);

    const floorGeo = new THREE.PlaneGeometry(60, 60);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x050812,
      roughness: 0.48,
      metalness: 0.35,
      envMapIntensity: 0.45,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -0.14;
    floor.receiveShadow = true;
    scene.add(floor);

    const padGeo = new THREE.CylinderGeometry(3.2, 3.45, 0.14, 48);
    const padMat = new THREE.MeshStandardMaterial({
      color: 0x0a1020,
      roughness: 0.38,
      metalness: 0.65,
      envMapIntensity: 0.55,
    });
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.y = -0.07;
    pad.receiveShadow = true;
    scene.add(pad);

    const ringGeo = new THREE.RingGeometry(3.12, 3.24, 64);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.01;
    scene.add(ring);

    const ledBarGeo = new THREE.BoxGeometry(0.08, 0.06, 14);
    const ledBarMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
    const ledGroup = new THREE.Group();
    for (const lx of [-2.6, -0.9, 0.9, 2.6]) {
      const bar = new THREE.Mesh(ledBarGeo, ledBarMat);
      bar.position.set(lx, 3.8, 0);
      ledGroup.add(bar);
    }
    const archGeo = new THREE.BoxGeometry(0.06, 0.06, 16);
    const archMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    for (const side of [-1, 1]) {
      for (const ly of [1.1, 2.2]) {
        const sideBar = new THREE.Mesh(archGeo, archMat);
        sideBar.position.set(side * 5.6, ly, -1);
        ledGroup.add(sideBar);
      }
    }
    scene.add(ledGroup);

    const contactShadowTex = createContactShadowTexture();
    const carPbr = createCarPbrTextures(renderer.capabilities.getMaxAnisotropy());
    const turntable = new THREE.Group();
    scene.add(turntable);

    let currentRig: CarMeshRig | null = null;
    let builtSignature = '';

    function rebuildCar(id: string, color: string, cust?: Partial<CarCustomization>, dmg = 0) {
      const sig = `${id}|${JSON.stringify(cust ?? {})}`;
      if (currentRig && builtSignature === sig) {
        currentRig.paintMaterial.color.set(color);
        currentRig.updateVisualState({
          braking: false,
          reversing: false,
          nitroActive: false,
          damagePct: dmg,
          frontLeftBroken: dmg > 60,
          frontRightBroken: dmg > 45,
          timeSec: 0,
        });
        return;
      }
      if (currentRig) {
        turntable.remove(currentRig.root);
        currentRig.dispose();
        currentRig = null;
      }
      const spec = getCarSpec(id);
      builtSignature = sig;
      currentRig = buildSportsCar(spec, color, contactShadowTex, isSoftwareGl, carPbr, cust);
      currentRig.updateVisualState({
        braking: false,
        reversing: false,
        nitroActive: false,
        damagePct: dmg,
        frontLeftBroken: dmg > 60,
        frontRightBroken: dmg > 45,
        timeSec: 0,
      });
      ringMat.color.set(cust?.underglowHex && cust.underglowHex !== 'none' ? cust.underglowHex : spec.accentColor);
      turntable.add(currentRig.root);
    }

    rebuildCar(
      carPropsRef.current.carId,
      carPropsRef.current.carColor,
      carPropsRef.current.customization,
      carPropsRef.current.damagePct,
    );
    updateCarRef.current = (id, color, cust, dmg = 0) => {
      rebuildCar(id, color, cust, dmg);
      requestRender();
    };

    let yaw = 0.4;
    let targetYaw = 0.4;
    let dragging = false;
    let lastClientX = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastClientX = e.clientX;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastClientX;
      lastClientX = e.clientX;
      targetYaw += dx * 0.012;
      requestRender();
    };
    const onPointerUp = () => {
      dragging = false;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 360;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastT = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 4);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 16);
        }
      };
      frameId = window.setTimeout(poll, 4);
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        yaw += (targetYaw - yaw) * 0.25;
        turntable.rotation.y = yaw;
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    function gpuLoop() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastT) / 1000, 0.05);
      lastT = now;

      if (!dragging) {
        targetYaw += dt * 0.42;
      }
      yaw += (targetYaw - yaw) * (1 - Math.exp(-8 * dt));
      turntable.rotation.y = yaw;
      renderer.render(scene, camera);
      frameId = requestAnimationFrame(gpuLoop);
    }

    if (isSoftwareGl) {
      requestRender();
    } else {
      frameId = requestAnimationFrame(gpuLoop);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      updateCarRef.current = null;
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', handleResize);
      if (currentRig) {
        currentRig.dispose();
      }
      floorGeo.dispose();
      floorMat.dispose();
      padGeo.dispose();
      padMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      ledBarGeo.dispose();
      ledBarMat.dispose();
      archGeo.dispose();
      archMat.dispose();
      contactShadowTex.dispose();
      carPbr.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="garage-preview-canvas"
      className="relative w-full h-full cursor-grab active:cursor-grabbing overflow-hidden rounded-lg bg-[#070b18]"
    />
  );
};
