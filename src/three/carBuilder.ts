import * as THREE from 'three';
import { PoliceUnitState, TrafficVehicleKind } from '../game/physics';
import { CarArchetype, CarCustomization, CarSpec } from '../types/game';
import { CarPbrTextures } from './textures';

export interface CarMeshRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  paintMaterial: THREE.MeshPhysicalMaterial;
  tailLightMaterial: THREE.MeshStandardMaterial;
  reverseLightMaterial: THREE.MeshStandardMaterial;
  headLightLeftMat: THREE.MeshStandardMaterial;
  headLightRightMat: THREE.MeshStandardMaterial;
  underglowMaterial: THREE.MeshBasicMaterial;
  wheelMeshes: THREE.Group[];
  frontWheelPivots: THREE.Group[];
  nitroFlames: THREE.Mesh[];
  underglowMesh: THREE.Mesh;
  updateVisualState: (opts: {
    braking: boolean;
    reversing: boolean;
    nitroActive: boolean;
    damagePct: number;
    frontLeftBroken: boolean;
    frontRightBroken: boolean;
    timeSec: number;
  }) => void;
  dispose: () => void;
}

export interface PoliceVehicleRig {
  root: THREE.Group;
  wheelMeshes: THREE.Group[];
  updateSiren: (phase: number) => void;
  dispose: () => void;
}

export interface PoliceHelicopterRig {
  root: THREE.Group;
  mainRotor: THREE.Group;
  tailRotor: THREE.Group;
  update: (dt: number, x: number, z: number, heading: number) => void;
  dispose: () => void;
}

export interface TrafficVehicleRig {
  group: THREE.Group;
  updateLights: (braking: boolean, turnSignal: 'none' | 'left' | 'right', blinkOn: boolean, timeSec: number) => void;
  dispose: () => void;
}

interface HypercarParams {
  length: number;
  width: number;
  noseHeight: number;
  hoodCrown: number;
  fenderPeak: number;
  roofHeight: number;
  rearDeckHeight: number;
  waistPinch: number;
  rideLift: number;
  wingStyle: 'active' | 'swan' | 'split' | 'fin' | 'spider' | 'offroad';
  seatColor: number;
}

const ARCHETYPE_PARAMS: Record<CarArchetype, HypercarParams> = {
  coupe: { length: 4.56, width: 1.98, noseHeight: 0.30, hoodCrown: 0.56, fenderPeak: 0.67, roofHeight: 1.10, rearDeckHeight: 0.72, waistPinch: 0.87, rideLift: 0, wingStyle: 'active', seatColor: 0xb47b4e },
  gt: { length: 4.64, width: 2.04, noseHeight: 0.29, hoodCrown: 0.55, fenderPeak: 0.68, roofHeight: 1.09, rearDeckHeight: 0.72, waistPinch: 0.85, rideLift: 0, wingStyle: 'swan', seatColor: 0x991b1b },
  cyber: { length: 4.60, width: 2.02, noseHeight: 0.30, hoodCrown: 0.56, fenderPeak: 0.68, roofHeight: 1.10, rearDeckHeight: 0.74, waistPinch: 0.86, rideLift: 0, wingStyle: 'split', seatColor: 0x0f766e },
  muscle: { length: 4.72, width: 2.08, noseHeight: 0.36, hoodCrown: 0.63, fenderPeak: 0.73, roofHeight: 1.16, rearDeckHeight: 0.77, waistPinch: 0.91, rideLift: 0.02, wingStyle: 'active', seatColor: 0x78350f },
  track: { length: 4.62, width: 2.06, noseHeight: 0.27, hoodCrown: 0.53, fenderPeak: 0.67, roofHeight: 1.06, rearDeckHeight: 0.71, waistPinch: 0.84, rideLift: 0, wingStyle: 'swan', seatColor: 0xdc2626 },
  wedge: { length: 4.72, width: 2.08, noseHeight: 0.25, hoodCrown: 0.51, fenderPeak: 0.66, roofHeight: 1.03, rearDeckHeight: 0.70, waistPinch: 0.83, rideLift: 0, wingStyle: 'active', seatColor: 0xb45309 },
  spider: { length: 4.52, width: 2.02, noseHeight: 0.28, hoodCrown: 0.54, fenderPeak: 0.67, roofHeight: 1.01, rearDeckHeight: 0.72, waistPinch: 0.85, rideLift: 0, wingStyle: 'spider', seatColor: 0xc98a5b },
  proto: { length: 4.84, width: 2.12, noseHeight: 0.26, hoodCrown: 0.52, fenderPeak: 0.69, roofHeight: 1.04, rearDeckHeight: 0.73, waistPinch: 0.82, rideLift: 0, wingStyle: 'fin', seatColor: 0x334155 },
  hyper: { length: 4.78, width: 2.12, noseHeight: 0.26, hoodCrown: 0.52, fenderPeak: 0.69, roofHeight: 1.04, rearDeckHeight: 0.72, waistPinch: 0.82, rideLift: 0, wingStyle: 'split', seatColor: 0xb47b4e },
  valkyrie: { length: 4.88, width: 2.15, noseHeight: 0.24, hoodCrown: 0.50, fenderPeak: 0.69, roofHeight: 1.02, rearDeckHeight: 0.74, waistPinch: 0.81, rideLift: 0, wingStyle: 'swan', seatColor: 0xd97706 },
  drift: { length: 4.58, width: 2.06, noseHeight: 0.29, hoodCrown: 0.56, fenderPeak: 0.70, roofHeight: 1.08, rearDeckHeight: 0.73, waistPinch: 0.85, rideLift: 0, wingStyle: 'swan', seatColor: 0xe11d48 },
  luxury: { length: 4.92, width: 2.06, noseHeight: 0.34, hoodCrown: 0.60, fenderPeak: 0.71, roofHeight: 1.18, rearDeckHeight: 0.78, waistPinch: 0.90, rideLift: 0.015, wingStyle: 'active', seatColor: 0xd6b08c },
  offroad: { length: 4.76, width: 2.14, noseHeight: 0.44, hoodCrown: 0.69, fenderPeak: 0.80, roofHeight: 1.32, rearDeckHeight: 0.86, waistPinch: 0.92, rideLift: 0.14, wingStyle: 'offroad', seatColor: 0x475569 },
};

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function evalBodyPoint(
  p: HypercarParams,
  tZ: number,
  s: number,
): { x: number; y: number; z: number } {
  const halfL = p.length * 0.5;
  const halfW = p.width * 0.5;
  const frontWheelZ = p.length * 0.31;
  const rearWheelZ = -p.length * 0.31;
  const archR = p.wingStyle === 'offroad' ? 0.44 : 0.385;
  const wheelCenterY = 0.32 + p.rideLift * 0.45;

  const z = -halfL + tZ * p.length;
  const absS = Math.abs(s);

  const noseTaper = 1 - 0.22 * Math.pow(smoothstep(0.76, 1.0, tZ), 1.45);
  const tailTaper = 1 - 0.14 * Math.pow(smoothstep(0.22, 0.0, tZ), 1.5);
  const frontHaunchEnv = Math.exp(-Math.pow((z - frontWheelZ) / 0.52, 2));
  const rearHaunchEnv = Math.exp(-Math.pow((z - rearWheelZ) / 0.58, 2));
  const frontHaunch = 0.08 * frontHaunchEnv;
  const rearHaunch = 0.10 * rearHaunchEnv;
  const waist = 1 - (1 - p.waistPinch) * Math.exp(-Math.pow((z - 0.03) / 0.60, 2));
  const stationHalfW =
    halfW * Math.min(1.07, noseTaper * tailTaper * waist + frontHaunch + rearHaunch);

  const frontDrop = smoothstep(0.75, 1.0, tZ);
  const centerY =
    (1 - frontDrop) * p.rearDeckHeight +
    frontDrop * p.noseHeight -
    0.095 * Math.exp(-Math.pow((z - 0.08) / 0.88, 2));
  const shoulderY =
    p.hoodCrown +
    0.16 * rearHaunchEnv +
    0.145 * frontHaunchEnv -
    frontDrop * (p.hoodCrown - p.noseHeight + 0.015);

  let archCutY = 0.215 + p.rideLift;
  let archHighlight = 0;
  for (const wz of [frontWheelZ, rearWheelZ]) {
    const dz = Math.abs(z - wz);
    if (dz < archR) {
      const archFrac = Math.sqrt(Math.max(0, 1 - (dz / archR) * (dz / archR)));
      archCutY = Math.max(archCutY, wheelCenterY + archFrac * 0.36);
      archHighlight = Math.max(archHighlight, archFrac);
    }
  }

  let x = s * stationHalfW;

  const sideScoopMask =
    Math.exp(-Math.pow((z + 0.42) / 0.38, 2)) *
    smoothstep(0.72, 0.90, absS) *
    (1 - smoothstep(0.92, 1.0, absS));
  x -= Math.sign(s) * sideScoopMask * 0.065;

  const sideTuck = smoothstep(0.78, 1.0, absS);
  x -= Math.sign(s) * sideTuck * (0.045 * (1 - archHighlight) - 0.018 * archHighlight);

  const frontBumperRound = smoothstep(0.93, 1.0, tZ) * Math.pow(absS, 2.2) * 0.08;
  const zFinal = z - frontBumperRound;

  const fenderBump = Math.exp(-Math.pow((absS - 0.63) / 0.22, 2));
  const centerCrown = Math.cos(absS * Math.PI * 0.5);

  let y: number;
  if (absS <= 0.78) {
    const uNorm = absS / 0.78;
    const deckBase = centerY * (1 - uNorm * 0.24) + shoulderY * (uNorm * 0.24);
    y = deckBase + fenderBump * (p.fenderPeak - p.hoodCrown + 0.035) * (1 - frontDrop * 0.48);
  } else {
    const flankT = (absS - 0.78) / 0.22;
    const shoulderEdgeY =
      centerY * 0.76 +
      shoulderY * 0.24 +
      Math.exp(-Math.pow((0.78 - 0.63) / 0.22, 2)) *
        (p.fenderPeak - p.hoodCrown + 0.035) *
        (1 - frontDrop * 0.48);
    const curve = Math.pow(flankT, 1.42);
    y = shoulderEdgeY * (1 - curve) + archCutY * curve;
    x -= Math.sign(s) * Math.pow(flankT, 2) * (0.065 * (1 - archHighlight));
  }

  const hoodVentMask =
    Math.exp(-Math.pow((z - p.length * 0.27) / 0.34, 2)) *
    (1 - smoothstep(0.05, 0.23, absS));
  y -= hoodVentMask * 0.082;

  const hlPocketZ = Math.exp(-Math.pow((tZ - 0.90) / 0.045, 2));
  const hlPocketS = Math.exp(-Math.pow((absS - 0.56) / 0.135, 2));
  y -= hlPocketZ * hlPocketS * 0.062;

  const cockpitMask =
    (1 - smoothstep(0.55, 0.95, Math.abs(z + 0.1))) *
    (1 - smoothstep(0.28, 0.50, absS));
  y -= cockpitMask * 0.28;

  const noseRollDown = smoothstep(0.945, 1.0, tZ);
  const tailRollDown = smoothstep(0.05, 0.0, tZ);
  y -= noseRollDown * (0.065 + absS * 0.035);
  y -= tailRollDown * (0.055 + absS * 0.025);
  x *= 1 - noseRollDown * 0.06 - tailRollDown * 0.04;

  y += centerCrown * 0.014;
  return { x, y, z: zFinal };
}

function createSculptedHypercarBody(p: HypercarParams): THREE.BufferGeometry {
  const nz = 52;
  const nu = 36;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iz = 0; iz <= nz; iz++) {
    const tZ = iz / nz;
    for (let iu = 0; iu <= nu; iu++) {
      const s = (iu / nu) * 2 - 1;
      const pt = evalBodyPoint(p, tZ, s);
      positions.push(pt.x, pt.y, pt.z);
      uvs.push(iu / nu, tZ);
    }
  }

  const stride = nu + 1;
  for (let iz = 0; iz < nz; iz++) {
    for (let iu = 0; iu < nu; iu++) {
      const v00 = iz * stride + iu;
      const v10 = (iz + 1) * stride + iu;
      const v01 = iz * stride + (iu + 1);
      const v11 = (iz + 1) * stride + (iu + 1);
      indices.push(v00, v10, v01, v10, v11, v01);
    }
  }

  for (let iz = 0; iz < nz; iz++) {
    const l0 = iz * stride;
    const l1 = (iz + 1) * stride;
    const r0 = iz * stride + nu;
    const r1 = (iz + 1) * stride + nu;
    indices.push(l0, r0, l1, r0, r1, l1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createTeardropCanopyGeometry(p: HypercarParams): {
  geo: THREE.BufferGeometry;
  leftRailPts: THREE.Vector3[];
  rightRailPts: THREE.Vector3[];
} {
  const nz = 22;
  const nu = 18;
  const frontZ = p.length * 0.24;
  const rearZ = -p.length * 0.34;
  const spanZ = frontZ - rearZ;
  const maxHalfW = p.width * (p.wingStyle === 'offroad' ? 0.39 : 0.35);

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const leftRailPts: THREE.Vector3[] = [];
  const rightRailPts: THREE.Vector3[] = [];

  for (let iz = 0; iz <= nz; iz++) {
    const tZ = iz / nz;
    const z = rearZ + tZ * spanZ;
    const wScale = Math.sin(Math.pow(tZ, 0.68) * Math.PI);
    const stationW = maxHalfW * (0.38 + 0.62 * wScale);
    const archH = Math.sin(Math.pow(tZ, 0.86) * Math.PI);
    const baseEdgeY = p.hoodCrown + 0.012 + (1 - tZ) * 0.095;

    for (let iu = 0; iu <= nu; iu++) {
      const s = (iu / nu) * 2 - 1;
      const x = s * stationW;
      const dome = Math.sqrt(Math.max(0, 1 - s * s * 0.88));
      const y = baseEdgeY + archH * (p.roofHeight - baseEdgeY) * dome;
      positions.push(x, y, z);
      uvs.push(iu / nu, tZ);

      if (iu === 0) leftRailPts.push(new THREE.Vector3(x, y, z));
      if (iu === nu) rightRailPts.push(new THREE.Vector3(x, y, z));
    }
  }

  const stride = nu + 1;
  for (let iz = 0; iz < nz; iz++) {
    for (let iu = 0; iu < nu; iu++) {
      const v00 = iz * stride + iu;
      const v10 = (iz + 1) * stride + iu;
      const v01 = iz * stride + (iu + 1);
      const v11 = (iz + 1) * stride + (iu + 1);
      indices.push(v00, v10, v01, v10, v11, v01);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return { geo, leftRailPts, rightRailPts };
}

function createRoundedTireGeometry(outerR = 0.32, halfW = 0.125): THREE.BufferGeometry {
  const rimR = outerR * 0.67;
  const pts = [
    new THREE.Vector2(rimR, -halfW * 0.85),
    new THREE.Vector2(rimR + 0.04, -halfW),
    new THREE.Vector2(outerR - 0.022, -halfW * 0.98),
    new THREE.Vector2(outerR, -halfW * 0.72),
    new THREE.Vector2(outerR, halfW * 0.72),
    new THREE.Vector2(outerR - 0.022, halfW * 0.98),
    new THREE.Vector2(rimR + 0.04, halfW),
    new THREE.Vector2(rimR, halfW * 0.85),
  ];
  const geo = new THREE.LatheGeometry(pts, 26);
  geo.rotateZ(Math.PI / 2);
  return geo;
}

function createRimBarrelGeometry(rimR = 0.218, halfW = 0.115): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.05, -halfW * 0.55),
    new THREE.Vector2(rimR * 0.82, -halfW * 0.75),
    new THREE.Vector2(rimR, -halfW),
    new THREE.Vector2(rimR + 0.004, -halfW * 0.8),
    new THREE.Vector2(rimR * 0.9, 0),
    new THREE.Vector2(rimR + 0.004, halfW * 0.8),
    new THREE.Vector2(rimR, halfW),
    new THREE.Vector2(rimR * 0.82, halfW * 0.75),
    new THREE.Vector2(0.05, halfW * 0.55),
  ];
  const geo = new THREE.LatheGeometry(pts, 22);
  geo.rotateZ(Math.PI / 2);
  return geo;
}

function createExhaustTipGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.045, 0),
    new THREE.Vector2(0.068, 0.02),
    new THREE.Vector2(0.068, 0.16),
    new THREE.Vector2(0.055, 0.17),
    new THREE.Vector2(0.052, 0.02),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.rotateX(Math.PI / 2);
  return geo;
}

function createAirfoilWingGeometry(span: number, chord: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-chord * 0.5, 0.008);
  shape.quadraticCurveTo(0, 0.036, chord * 0.5, 0.004);
  shape.quadraticCurveTo(0, -0.01, -chord * 0.5, 0.008);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: span,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.center();
  geo.rotateY(Math.PI / 2);
  return geo;
}

function createFrontSplitterGeometry(width: number): THREE.BufferGeometry {
  const hw = width * 0.43;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -0.18);
  shape.lineTo(-hw + 0.08, 0.10);
  shape.quadraticCurveTo(0, 0.24, hw - 0.08, 0.10);
  shape.lineTo(hw, -0.18);
  shape.lineTo(hw - 0.12, -0.18);
  shape.quadraticCurveTo(0, 0.06, -hw + 0.12, -0.18);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  return geo;
}

function createBucketSeatGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.18, 0);
  shape.lineTo(0.18, 0);
  shape.lineTo(0.20, 0.10);
  shape.lineTo(-0.04, 0.11);
  shape.lineTo(-0.13, 0.46);
  shape.quadraticCurveTo(-0.14, 0.56, -0.22, 0.54);
  shape.lineTo(-0.24, 0.12);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  geo.center();
  geo.rotateY(-Math.PI / 2);
  return geo;
}

export function buildSportsCar(
  spec: CarSpec,
  paintHex: string,
  contactShadowTex?: THREE.Texture,
  isSoftwareGl = false,
  carPbr?: CarPbrTextures,
  customization?: Partial<CarCustomization>,
): CarMeshRig {
  const p = ARCHETYPE_PARAMS[spec.archetype] ?? ARCHETYPE_PARAMS.coupe;
  const finish = customization?.paintFinish ?? 'metallic';
  const bodyKit = customization?.bodyKit ?? 'stock';
  const spoiler = customization?.spoiler ?? 'stock';
  const rimStyle = customization?.rimStyle ?? 'split_y';
  const tireCompound = customization?.tireCompound ?? (spec.category === 'OFFROAD' ? 'allterrain' : 'street');
  const underglowHex = customization?.underglowHex ?? spec.accentColor;
  const windowTint = customization?.windowTint ?? 0.58;
  const decal = customization?.decal ?? 'none';
  const exhaustStyle = customization?.exhaustStyle ?? 'dual';
  const interiorHex = customization?.interiorColor;

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  // Multi-finish automotive paint (Metallic / Matte / Pearlescent)
  const paintMaterial = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(paintHex),
    metalness: finish === 'matte' ? 0.24 : finish === 'pearlescent' ? 0.88 : 0.84,
    roughness: finish === 'matte' ? 0.72 : finish === 'pearlescent' ? 0.12 : 0.15,
    clearcoat: finish === 'matte' ? 0.08 : 1.0,
    clearcoatRoughness: finish === 'matte' ? 0.55 : 0.035,
    iridescence: finish === 'pearlescent' ? 0.92 : 0,
    iridescenceIOR: 1.38,
    iridescenceThicknessMinimum: 120,
    iridescenceThicknessMaximum: 480,
    envMapIntensity: finish === 'matte' ? 0.9 : 1.85,
  });
  materials.push(paintMaterial);

  const carbonMaterial = new THREE.MeshStandardMaterial({
    color: carPbr ? 0xffffff : 0x0b0f17,
    map: carPbr?.carbonWeave ?? null,
    roughness: 0.42,
    metalness: 0.35,
    envMapIntensity: 1.15,
  });
  materials.push(carbonMaterial);

  const matteTrimMaterial = new THREE.MeshStandardMaterial({
    color: 0x070a10,
    roughness: 0.78,
    metalness: 0.12,
  });
  materials.push(matteTrimMaterial);

  const glassMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x060d17,
    metalness: 0.12,
    roughness: 0.03,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    transparent: true,
    opacity: Math.max(0.38, Math.min(0.9, windowTint)),
    depthWrite: false,
    envMapIntensity: 2.2,
  });
  materials.push(glassMaterial);

  const interiorSeatMat = new THREE.MeshStandardMaterial({
    color: interiorHex ? new THREE.Color(interiorHex) : p.seatColor,
    roughness: 0.76,
    metalness: 0.04,
  });
  materials.push(interiorSeatMat);

  const accentMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(spec.accentColor),
    emissive: new THREE.Color(spec.accentColor),
    emissiveIntensity: 1.35,
    roughness: 0.22,
    metalness: 0.55,
  });
  materials.push(accentMaterial);

  const chromeMaterial = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.96,
    roughness: 0.11,
    envMapIntensity: 1.9,
  });
  materials.push(chromeMaterial);

  const alloyMaterial = new THREE.MeshStandardMaterial({
    color: rimStyle === 'deep_5' ? 0xe2e8f0 : rimStyle === 'mesh' ? 0x94a3b8 : 0xcbd5e1,
    metalness: 0.92,
    roughness: rimStyle === 'mesh' ? 0.22 : 0.16,
    envMapIntensity: 1.75,
  });
  materials.push(alloyMaterial);

  const headLightLeftMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xdbeafe,
    emissiveIntensity: 3.6,
    roughness: 0.05,
  });
  const headLightRightMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xdbeafe,
    emissiveIntensity: 3.6,
    roughness: 0.05,
  });
  materials.push(headLightLeftMat, headLightRightMat);

  const tailLightMaterial = new THREE.MeshStandardMaterial({
    color: 0xff1e42,
    emissive: 0xff0a33,
    emissiveIntensity: 2.5,
    roughness: 0.14,
  });
  const reverseLightMaterial = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xffffff,
    emissiveIntensity: 0,
    roughness: 0.1,
  });
  materials.push(tailLightMaterial, reverseLightMaterial);

  // 1. Sculpted Aerodynamic Body Shell
  const bodyGeo = createSculptedHypercarBody(p);
  geometries.push(bodyGeo);
  const bodyMesh = new THREE.Mesh(bodyGeo, paintMaterial);
  bodyMesh.castShadow = !isSoftwareGl;
  bodyMesh.receiveShadow = true;
  bodyPivot.add(bodyMesh);

  // Optional Decals (Racing Stripes / Cyber Side Lines / Number Plates)
  if (decal === 'racing_stripe') {
    const stripeGeo = new THREE.BoxGeometry(0.16, 0.015, p.length * 0.88);
    geometries.push(stripeGeo);
    const decalMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(spec.accentColor),
      roughness: 0.28,
      metalness: 0.4,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    materials.push(decalMat);
    for (const sx of [-0.14, 0.14]) {
      const st = new THREE.Mesh(stripeGeo, decalMat);
      st.position.set(sx, p.hoodCrown + 0.04, 0.05);
      bodyPivot.add(st);
    }
  } else if (decal === 'cyber_hex') {
    const lineGeo = new THREE.BoxGeometry(0.025, 0.04, p.length * 0.62);
    geometries.push(lineGeo);
    for (const side of [-1, 1]) {
      const l = new THREE.Mesh(lineGeo, accentMaterial);
      l.position.set(side * (p.width * 0.48), 0.46 + p.rideLift * 0.5, -0.05);
      bodyPivot.add(l);
    }
  } else if (decal === 'apex_side') {
    const plateGeo = new THREE.BoxGeometry(0.028, 0.09, p.length * 0.44);
    geometries.push(plateGeo);
    for (const side of [-1, 1]) {
      const sideStripe = new THREE.Mesh(plateGeo, accentMaterial);
      sideStripe.position.set(side * (p.width * 0.485), 0.38 + p.rideLift * 0.5, 0.0);
      bodyPivot.add(sideStripe);
    }
  }

  // 2. Detailed Interior Cockpit (Bucket Seats, Dashboard Cowl, Steering Wheel, Console)
  const bucketSeatGeo = createBucketSeatGeometry();
  const consoleGeo = new THREE.BoxGeometry(0.14, 0.22, 0.78);
  const dashGeo = new THREE.BoxGeometry(p.width * 0.52, 0.16, 0.28);
  const wheelRimGeo = new THREE.TorusGeometry(0.115, 0.016, 8, 20);
  const wheelHubGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.04, 12);
  wheelHubGeo.rotateX(Math.PI / 2);
  geometries.push(bucketSeatGeo, consoleGeo, dashGeo, wheelRimGeo, wheelHubGeo);

  for (const side of [-0.25, 0.25]) {
    const seat = new THREE.Mesh(bucketSeatGeo, interiorSeatMat);
    seat.position.set(side, 0.54 + p.rideLift * 0.5, -0.22);
    bodyPivot.add(seat);
  }
  const consoleMesh = new THREE.Mesh(consoleGeo, carbonMaterial);
  consoleMesh.position.set(0, 0.48 + p.rideLift * 0.5, -0.10);
  bodyPivot.add(consoleMesh);

  const dashMesh = new THREE.Mesh(dashGeo, matteTrimMaterial);
  dashMesh.position.set(0, 0.62 + p.rideLift * 0.5, 0.28);
  bodyPivot.add(dashMesh);

  const swGroup = new THREE.Group();
  swGroup.position.set(-0.25, 0.70 + p.rideLift * 0.5, 0.14);
  swGroup.rotation.x = -0.32;
  swGroup.add(new THREE.Mesh(wheelRimGeo, matteTrimMaterial));
  swGroup.add(new THREE.Mesh(wheelHubGeo, chromeMaterial));
  bodyPivot.add(swGroup);

  // 3. Automotive Greenhouse + Offroad Roof Rack
  if (p.wingStyle !== 'spider') {
    const { geo: canopyGeo, leftRailPts, rightRailPts } = createTeardropCanopyGeometry(p);
    geometries.push(canopyGeo);
    const canopyMesh = new THREE.Mesh(canopyGeo, glassMaterial);
    canopyMesh.renderOrder = 2;
    bodyPivot.add(canopyMesh);

    for (const railPts of [leftRailPts, rightRailPts]) {
      const curve = new THREE.CatmullRomCurve3(railPts);
      const pillarGeo = new THREE.TubeGeometry(curve, 20, 0.024, 6, false);
      geometries.push(pillarGeo);
      bodyPivot.add(new THREE.Mesh(pillarGeo, carbonMaterial));
    }

    if (p.wingStyle === 'offroad') {
      // Rugged roof lightbar + utility rack
      const rackGeo = new THREE.BoxGeometry(p.width * 0.54, 0.05, 0.9);
      const barGeo = new THREE.BoxGeometry(p.width * 0.48, 0.06, 0.08);
      geometries.push(rackGeo, barGeo);
      const rack = new THREE.Mesh(rackGeo, matteTrimMaterial);
      rack.position.set(0, p.roofHeight + 0.03, -0.18);
      bodyPivot.add(rack);
      const lightbar = new THREE.Mesh(barGeo, headLightLeftMat);
      lightbar.position.set(0, p.roofHeight + 0.07, 0.25);
      bodyPivot.add(lightbar);
    } else {
      const spineGeo = new THREE.BoxGeometry(0.075, 0.018, p.length * 0.24);
      geometries.push(spineGeo);
      const spine = new THREE.Mesh(spineGeo, paintMaterial);
      spine.position.set(0, p.roofHeight - 0.004, -0.22);
      bodyPivot.add(spine);

      const louverGeo = new THREE.BoxGeometry(0.62, 0.016, 0.055);
      geometries.push(louverGeo);
      for (let lv = 0; lv < 4; lv++) {
        const louver = new THREE.Mesh(louverGeo, carbonMaterial);
        louver.position.set(0, p.rearDeckHeight + 0.035 - lv * 0.012, -p.length * 0.26 - lv * 0.14);
        louver.rotation.x = -0.22;
        bodyPivot.add(louver);
      }
    }
  } else {
    const windGeo = new THREE.CylinderGeometry(
      p.width * 0.34,
      p.width * 0.38,
      0.26,
      18,
      1,
      true,
      -Math.PI * 0.42,
      Math.PI * 0.84,
    );
    geometries.push(windGeo);
    const wind = new THREE.Mesh(windGeo, glassMaterial);
    wind.position.set(0, p.hoodCrown + 0.15, 0.30);
    wind.rotation.x = -0.38;
    wind.renderOrder = 2;
    bodyPivot.add(wind);

    const hoopGeo = new THREE.TorusGeometry(0.14, 0.032, 8, 16, Math.PI);
    geometries.push(hoopGeo);
    for (const side of [-0.25, 0.25]) {
      const hoop = new THREE.Mesh(hoopGeo, chromeMaterial);
      hoop.position.set(side, p.hoodCrown + 0.16, -0.45);
      bodyPivot.add(hoop);
    }
  }

  // 4. Body Kit: Splitter, Canards, Widebody Fender Flares, Grille & Side Mirrors
  const kitScale = bodyKit === 'widebody' ? 1.07 : bodyKit === 'street' ? 1.03 : 1.0;
  const splitterGeo = createFrontSplitterGeometry(p.width * kitScale);
  geometries.push(splitterGeo);
  const splitter = new THREE.Mesh(splitterGeo, carbonMaterial);
  splitter.position.set(0, 0.18 + p.rideLift, p.length * 0.43);
  bodyPivot.add(splitter);

  if (bodyKit !== 'stock') {
    const canardGeo = new THREE.BoxGeometry(0.03, 0.1, 0.24);
    geometries.push(canardGeo);
    for (const side of [-1, 1]) {
      const canard = new THREE.Mesh(canardGeo, carbonMaterial);
      canard.position.set(side * (p.width * 0.435 * kitScale), 0.22 + p.rideLift, p.length * 0.41);
      canard.rotation.y = side * 0.24;
      bodyPivot.add(canard);
    }
  }

  if (bodyKit === 'widebody') {
    const flareGeo = new THREE.TorusGeometry(0.39, 0.048, 8, 16, Math.PI);
    geometries.push(flareGeo);
    for (const wz of [p.length * 0.31, -p.length * 0.31]) {
      for (const side of [-1, 1]) {
        const flare = new THREE.Mesh(flareGeo, carbonMaterial);
        flare.position.set(side * (p.width * 0.44), 0.33 + p.rideLift * 0.45, wz);
        flare.rotation.y = Math.PI / 2;
        bodyPivot.add(flare);
      }
    }
  }

  const grilleGeo = new THREE.BoxGeometry(p.width * 0.42, 0.12, 0.12);
  const intakeGeo = new THREE.BoxGeometry(p.width * 0.16, 0.11, 0.12);
  geometries.push(grilleGeo, intakeGeo);

  const grille = new THREE.Mesh(grilleGeo, matteTrimMaterial);
  grille.position.set(0, 0.24 + p.rideLift, p.length * 0.465);
  bodyPivot.add(grille);

  for (const side of [-1, 1]) {
    const intake = new THREE.Mesh(intakeGeo, matteTrimMaterial);
    intake.position.set(side * (p.width * 0.305), 0.25 + p.rideLift, p.length * 0.435);
    intake.rotation.y = side * 0.36;
    bodyPivot.add(intake);
  }

  const skirtGeo = new THREE.BoxGeometry(p.width * 0.85 * kitScale, 0.045, p.length * 0.42);
  geometries.push(skirtGeo);
  const skirts = new THREE.Mesh(skirtGeo, carbonMaterial);
  skirts.position.set(0, 0.17 + p.rideLift, 0);
  bodyPivot.add(skirts);

  // Side Mirrors
  const mirrorCapGeo = new THREE.SphereGeometry(0.068, 14, 10);
  mirrorCapGeo.scale(1.25, 0.58, 0.85);
  const stalkGeo = new THREE.BoxGeometry(0.11, 0.024, 0.035);
  geometries.push(mirrorCapGeo, stalkGeo);
  for (const side of [-1, 1]) {
    const mountPt = evalBodyPoint(p, 0.585, side * 0.82);
    const stalk = new THREE.Mesh(stalkGeo, carbonMaterial);
    stalk.position.set(mountPt.x + side * 0.045, mountPt.y + 0.048, mountPt.z);
    stalk.rotation.z = side * 0.38;
    bodyPivot.add(stalk);

    const mirror = new THREE.Mesh(mirrorCapGeo, carbonMaterial);
    mirror.position.set(mountPt.x + side * 0.098, mountPt.y + 0.082, mountPt.z);
    mirror.rotation.y = -side * 0.22;
    bodyPivot.add(mirror);
  }

  // 5. Recessed Projector Headlights + Swept DRL Tubes (Independent L/R materials for damage!)
  const projectorGeo = new THREE.SphereGeometry(0.036, 12, 10);
  projectorGeo.scale(1.15, 0.72, 1.35);
  const hlPodGeo = new THREE.SphereGeometry(0.14, 16, 12);
  hlPodGeo.scale(0.82, 0.16, 1.45);
  const hlLensGeo = new THREE.SphereGeometry(0.146, 16, 12);
  hlLensGeo.scale(0.84, 0.14, 1.48);
  geometries.push(projectorGeo, hlPodGeo, hlLensGeo);

  const _hlUp = new THREE.Vector3();
  const _hlRight = new THREE.Vector3();
  const _hlFwd = new THREE.Vector3();
  const _hlMat = new THREE.Matrix4();

  for (const side of [-1, 1]) {
    const hlMat = side === -1 ? headLightLeftMat : headLightRightMat;
    const cPt = evalBodyPoint(p, 0.905, side * 0.56);
    const fPt = evalBodyPoint(p, 0.93, side * 0.51);
    const rPt = evalBodyPoint(p, 0.875, side * 0.60);
    const oPt = evalBodyPoint(p, 0.905, side * 0.65);
    const iPt = evalBodyPoint(p, 0.905, side * 0.47);

    _hlFwd.set(fPt.x - rPt.x, fPt.y - rPt.y, fPt.z - rPt.z).normalize();
    const latSign = side === 1 ? 1 : -1;
    _hlRight
      .set((oPt.x - iPt.x) * latSign, (oPt.y - iPt.y) * latSign, (oPt.z - iPt.z) * latSign)
      .normalize();
    _hlUp.crossVectors(_hlFwd, _hlRight).normalize();
    _hlRight.crossVectors(_hlUp, _hlFwd).normalize();
    _hlMat.makeBasis(_hlRight, _hlUp, _hlFwd);

    const hlGroup = new THREE.Group();
    hlGroup.position.set(cPt.x, cPt.y, cPt.z);
    hlGroup.quaternion.setFromRotationMatrix(_hlMat);

    const housing = new THREE.Mesh(hlPodGeo, matteTrimMaterial);
    housing.position.set(0, -0.006, 0);
    hlGroup.add(housing);

    for (const [ox, oz] of [
      [-0.032 * side, 0.045],
      [0.038 * side, -0.04],
    ]) {
      const proj = new THREE.Mesh(projectorGeo, hlMat);
      proj.position.set(ox, 0.008, oz);
      hlGroup.add(proj);
    }

    const cover = new THREE.Mesh(hlLensGeo, glassMaterial);
    cover.position.set(0, 0.012, 0);
    cover.renderOrder = 3;
    hlGroup.add(cover);
    bodyPivot.add(hlGroup);

    const drlCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(rPt.x + side * 0.04, rPt.y + 0.014, rPt.z),
      new THREE.Vector3(cPt.x + side * 0.055, cPt.y + 0.014, cPt.z + 0.025),
      new THREE.Vector3(fPt.x - side * 0.02, fPt.y + 0.014, fPt.z + 0.02),
    ]);
    const drlGeo = new THREE.TubeGeometry(drlCurve, 14, 0.011, 6, false);
    geometries.push(drlGeo);
    bodyPivot.add(new THREE.Mesh(drlGeo, hlMat));
  }

  // 6. Rear Fascia: Diffuser, LED Tailbar & Reverse Lights
  const diffBaseGeo = new THREE.BoxGeometry(p.width * 0.78, 0.19, 0.25);
  const diffFinGeo = new THREE.BoxGeometry(0.03, 0.16, 0.28);
  geometries.push(diffBaseGeo, diffFinGeo);
  const diffuser = new THREE.Mesh(diffBaseGeo, carbonMaterial);
  diffuser.position.set(0, 0.24 + p.rideLift, -p.length * 0.5 + 0.12);
  bodyPivot.add(diffuser);
  for (const fx of [-0.42, -0.15, 0.15, 0.42]) {
    const fin = new THREE.Mesh(diffFinGeo, carbonMaterial);
    fin.position.set(fx, 0.22 + p.rideLift, -p.length * 0.5 + 0.10);
    bodyPivot.add(fin);
  }

  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-p.width * 0.36, p.rearDeckHeight - 0.12, -p.length * 0.5 + 0.11),
    new THREE.Vector3(-p.width * 0.18, p.rearDeckHeight - 0.10, -p.length * 0.5 + 0.05),
    new THREE.Vector3(0, p.rearDeckHeight - 0.095, -p.length * 0.5 + 0.04),
    new THREE.Vector3(p.width * 0.18, p.rearDeckHeight - 0.10, -p.length * 0.5 + 0.05),
    new THREE.Vector3(p.width * 0.36, p.rearDeckHeight - 0.12, -p.length * 0.5 + 0.11),
  ]);
  const tailBarGeo = new THREE.TubeGeometry(tailCurve, 20, 0.022, 6, false);
  const revGeo = new THREE.BoxGeometry(0.14, 0.04, 0.04);
  geometries.push(tailBarGeo, revGeo);
  bodyPivot.add(new THREE.Mesh(tailBarGeo, tailLightMaterial));
  for (const side of [-0.28, 0.28]) {
    const rev = new THREE.Mesh(revGeo, reverseLightMaterial);
    rev.position.set(side, p.rearDeckHeight - 0.16, -p.length * 0.5 + 0.06);
    bodyPivot.add(rev);
  }

  // 7. Spoiler (Customization overrides archetype default unless 'stock')
  const effectiveSpoiler =
    spoiler === 'gt_wing'
      ? 'swan'
      : spoiler === 'lip'
        ? 'active'
        : p.wingStyle === 'offroad'
          ? 'none'
          : p.wingStyle;

  if (effectiveSpoiler === 'swan') {
    const wingY = p.rearDeckHeight + 0.29;
    const wingBladeGeo = createAirfoilWingGeometry(p.width * 0.88, 0.30);
    geometries.push(wingBladeGeo);
    const wingBlade = new THREE.Mesh(wingBladeGeo, carbonMaterial);
    wingBlade.position.set(0, wingY, -p.length * 0.5 + 0.24);
    wingBlade.rotation.x = 0.08;
    wingBlade.castShadow = !isSoftwareGl;
    bodyPivot.add(wingBlade);

    const plateGeo = new THREE.BoxGeometry(0.032, 0.17, 0.33);
    geometries.push(plateGeo);
    for (const side of [-1, 1]) {
      const plate = new THREE.Mesh(plateGeo, paintMaterial);
      plate.position.set(side * p.width * 0.445, wingY - 0.02, -p.length * 0.5 + 0.24);
      bodyPivot.add(plate);
    }

    const pylonGeo = new THREE.BoxGeometry(0.038, 0.29, 0.13);
    geometries.push(pylonGeo);
    for (const side of [-0.28, 0.28]) {
      const pylon = new THREE.Mesh(pylonGeo, carbonMaterial);
      pylon.position.set(side, p.rearDeckHeight + 0.14, -p.length * 0.5 + 0.28);
      bodyPivot.add(pylon);
    }
  } else if (effectiveSpoiler === 'active' || effectiveSpoiler === 'split') {
    const lipGeo = createAirfoilWingGeometry(p.width * 0.72, 0.20);
    geometries.push(lipGeo);
    const lip = new THREE.Mesh(lipGeo, carbonMaterial);
    lip.position.set(0, p.rearDeckHeight + 0.055, -p.length * 0.5 + 0.22);
    lip.rotation.x = 0.15;
    bodyPivot.add(lip);
  } else if (effectiveSpoiler === 'fin') {
    const finGeo = new THREE.BoxGeometry(0.038, 0.25, 0.90);
    geometries.push(finGeo);
    const fin = new THREE.Mesh(finGeo, paintMaterial);
    fin.position.set(0, p.rearDeckHeight + 0.15, -p.length * 0.34);
    bodyPivot.add(fin);
  }

  // 8. Exhaust Tips (Dual / Quad / Titanium) + Nitro Flame Cones
  const exhaustGeo = createExhaustTipGeometry();
  const boreGeo = new THREE.CircleGeometry(0.046, 12);
  boreGeo.rotateY(Math.PI);
  geometries.push(exhaustGeo, boreGeo);

  const exhaustMat =
    exhaustStyle === 'titanium'
      ? new THREE.MeshStandardMaterial({ color: 0x67e8f9, metalness: 0.95, roughness: 0.14, emissive: 0x0891b2, emissiveIntensity: 0.35 })
      : chromeMaterial;
  if (exhaustStyle === 'titanium') materials.push(exhaustMat);

  const flameGeo = new THREE.ConeGeometry(0.085, 0.85, 10);
  flameGeo.rotateX(-Math.PI / 2);
  flameGeo.translate(0, 0, -0.45);
  geometries.push(flameGeo);
  const flameMat = new THREE.MeshBasicMaterial({
    color: exhaustStyle === 'titanium' ? 0x38bdf8 : 0x00f0ff,
    transparent: true,
    opacity: 0.9,
  });
  materials.push(flameMat);

  const tipOffsets = exhaustStyle === 'quad' ? [-0.36, -0.22, 0.22, 0.36] : [-0.30, 0.30];
  const nitroFlames: THREE.Mesh[] = [];
  for (const side of tipOffsets) {
    const pipe = new THREE.Mesh(exhaustGeo, exhaustMat);
    pipe.position.set(side, 0.24 + p.rideLift, -p.length * 0.5 - 0.02);
    bodyPivot.add(pipe);

    const bore = new THREE.Mesh(boreGeo, matteTrimMaterial);
    bore.position.set(side, 0.24 + p.rideLift, -p.length * 0.5 - 0.015);
    bodyPivot.add(bore);

    const flame = new THREE.Mesh(flameGeo, flameMat);
    flame.position.set(side, 0.24 + p.rideLift, -p.length * 0.5 - 0.06);
    flame.visible = false;
    bodyPivot.add(flame);
    nitroFlames.push(flame);
  }

  // 9. Neon Underglow Strip
  const underglowGeo = new THREE.PlaneGeometry(p.width * 0.86, p.length * 0.8);
  underglowGeo.rotateX(-Math.PI / 2);
  geometries.push(underglowGeo);
  const hasGlow = underglowHex !== 'none' && underglowHex !== '#000000';
  const underglowMaterial = new THREE.MeshBasicMaterial({
    color: new THREE.Color(hasGlow ? underglowHex : '#000000'),
    transparent: true,
    opacity: hasGlow ? 0.26 : 0,
    depthWrite: false,
  });
  materials.push(underglowMaterial);
  const underglowMesh = new THREE.Mesh(underglowGeo, underglowMaterial);
  underglowMesh.position.set(0, 0.04, 0);
  underglowMesh.visible = hasGlow;
  root.add(underglowMesh);

  // 10. Multi-Piece Wheels (Custom Tires & Rim Styles)
  const outerR = tireCompound === 'allterrain' ? 0.38 : 0.32;
  const halfW = tireCompound === 'allterrain' ? 0.145 : 0.125;
  const rimR = outerR * 0.67;
  const tireGeo = createRoundedTireGeometry(outerR, halfW);
  const rimBarrelGeo = createRimBarrelGeometry(rimR, halfW * 0.92);
  const hubGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.16, 16);
  hubGeo.rotateZ(Math.PI / 2);
  const spokeStrutGeo = new THREE.BoxGeometry(0.024, rimR * 0.8, 0.022);
  const fanDiscGeo = new THREE.CylinderGeometry(rimR * 0.92, rimR * 0.92, 0.024, 24);
  fanDiscGeo.rotateZ(Math.PI / 2);
  const rotorGeo = new THREE.CylinderGeometry(rimR * 0.76, rimR * 0.76, 0.022, 24);
  rotorGeo.rotateZ(Math.PI / 2);
  const caliperGeo = new THREE.BoxGeometry(0.09, 0.12, 0.075);
  const wellGeo = new THREE.CylinderGeometry(outerR + 0.045, outerR + 0.045, 0.3, 16);
  wellGeo.rotateZ(Math.PI / 2);
  geometries.push(tireGeo, rimBarrelGeo, hubGeo, spokeStrutGeo, fanDiscGeo, rotorGeo, caliperGeo, wellGeo);

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x101216,
    roughness: tireCompound === 'slick' ? 0.55 : tireCompound === 'allterrain' ? 0.94 : 0.86,
    metalness: 0.06,
    bumpMap: tireCompound === 'slick' ? null : carPbr?.tireTread ?? null,
    bumpScale: tireCompound === 'allterrain' ? 0.028 : 0.015,
  });
  const wheelWellMat = new THREE.MeshStandardMaterial({ color: 0x05070c, roughness: 0.96 });
  const rotorMat = new THREE.MeshStandardMaterial({
    color: carPbr ? 0xffffff : 0x94a3b8,
    map: carPbr?.brakeRotor ?? null,
    metalness: 0.85,
    roughness: 0.24,
  });
  materials.push(tireMat, wheelWellMat, rotorMat);

  const wheelMeshes: THREE.Group[] = [];
  const frontWheelPivots: THREE.Group[] = [];

  const wheelY = outerR;
  const wheelPositions: Array<[number, number, number, boolean]> = [
    [-p.width * 0.382 * kitScale, wheelY, p.length * 0.31, true],
    [p.width * 0.382 * kitScale, wheelY, p.length * 0.31, true],
    [-p.width * 0.398 * kitScale, wheelY, -p.length * 0.31, false],
    [p.width * 0.398 * kitScale, wheelY, -p.length * 0.31, false],
  ];

  for (const [wx, wy, wz, isFront] of wheelPositions) {
    const signX = Math.sign(wx);
    const well = new THREE.Mesh(wellGeo, wheelWellMat);
    well.position.set(wx - signX * 0.08, wy + 0.02, wz);
    bodyPivot.add(well);

    const pivot = new THREE.Group();
    pivot.position.set(wx, wy, wz);

    const wheelSpinGroup = new THREE.Group();
    const tireMesh = new THREE.Mesh(tireGeo, tireMat);
    tireMesh.castShadow = !isSoftwareGl;
    wheelSpinGroup.add(tireMesh);

    const rimBarrel = new THREE.Mesh(rimBarrelGeo, alloyMaterial);
    wheelSpinGroup.add(rimBarrel);

    const hub = new THREE.Mesh(hubGeo, accentMaterial);
    hub.position.x = signX * 0.04;
    wheelSpinGroup.add(hub);

    const spokeCount = rimStyle === 'mesh' ? 7 : rimStyle === 'deep_5' ? 5 : 5;
    for (let sp = 0; sp < spokeCount; sp++) {
      const baseAngle = (sp / spokeCount) * Math.PI * 2;
      const offsets = rimStyle === 'deep_5' ? [0] : [-0.18, 0.18];
      for (const delta of offsets) {
        const spoke = new THREE.Mesh(spokeStrutGeo, alloyMaterial);
        const a = baseAngle + delta * 0.55;
        const r = rimR * 0.52;
        spoke.position.set(signX * (rimStyle === 'deep_5' ? 0.045 : 0.075), Math.cos(a) * r, Math.sin(a) * r);
        spoke.rotation.x = -(baseAngle + delta * 1.45);
        spoke.rotation.z = signX * 0.12;
        wheelSpinGroup.add(spoke);
      }
    }

    const rotor = new THREE.Mesh(rotorGeo, rotorMat);
    rotor.position.x = signX * 0.015;
    wheelSpinGroup.add(rotor);

    pivot.add(wheelSpinGroup);

    const caliper = new THREE.Mesh(caliperGeo, accentMaterial);
    caliper.position.set(signX * 0.03, 0.06, -0.115);
    caliper.rotation.x = -0.35;
    pivot.add(caliper);

    root.add(pivot);
    wheelMeshes.push(wheelSpinGroup);
    if (isFront) frontWheelPivots.push(pivot);
  }

  if (contactShadowTex) {
    const shadowGeo = new THREE.PlaneGeometry(p.width * 1.42, p.length * 1.2);
    shadowGeo.rotateX(-Math.PI / 2);
    geometries.push(shadowGeo);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    materials.push(shadowMat);
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.position.set(0, 0.025, 0);
    root.add(shadowMesh);
  }

  const baseRoughness = finish === 'matte' ? 0.72 : finish === 'pearlescent' ? 0.12 : 0.15;

  return {
    root,
    bodyPivot,
    paintMaterial,
    tailLightMaterial,
    reverseLightMaterial,
    headLightLeftMat,
    headLightRightMat,
    underglowMaterial,
    wheelMeshes,
    frontWheelPivots,
    nitroFlames,
    underglowMesh,
    updateVisualState: ({
      braking,
      reversing,
      nitroActive,
      damagePct,
      frontLeftBroken,
      frontRightBroken,
      timeSec,
    }) => {
      tailLightMaterial.emissiveIntensity = braking ? 4.4 : 2.1;
      reverseLightMaterial.emissiveIntensity = reversing ? 3.5 : 0;

      const flicker = Math.sin(timeSec * 38) > 0.2 ? 0.6 : 0.08;
      headLightLeftMat.emissiveIntensity = frontLeftBroken ? flicker : 3.6;
      headLightRightMat.emissiveIntensity = frontRightBroken ? flicker : 3.6;

      // Visible paint wear & subtle panel tilt under severe damage
      const wear = Math.min(1, damagePct / 100);
      paintMaterial.roughness = Math.min(0.88, baseRoughness + wear * 0.35);
      bodyMesh.rotation.z = wear > 0.35 ? (wear - 0.35) * 0.03 : 0;

      for (const f of nitroFlames) {
        f.visible = nitroActive;
        if (nitroActive) {
          f.scale.set(1, 1, 0.8 + Math.random() * 0.55);
        }
      }
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

export function buildPoliceVehicle(
  tier: PoliceUnitState['tier'],
  contactShadowTex?: THREE.Texture,
  isSoftwareGl = false,
  carPbr?: CarPbrTextures,
): PoliceVehicleRig {
  const isRhino = tier === 'rhino';
  const baseSpec: CarSpec = {
    id: `police-${tier}`,
    name: `NCPD ${tier}`,
    manufacturer: 'NCPD Tactical',
    category: isRhino ? 'OFFROAD' : 'RACING',
    tier: isRhino ? 'SUPER' : 'SPORT',
    archetype: isRhino ? 'offroad' : tier === 'interceptor' ? 'gt' : 'muscle',
    description: '',
    priceCoins: 0,
    priceDiamonds: 0,
    defaultColor: '#0f172a',
    accentColor: '#38bdf8',
    massKg: isRhino ? 2400 : 1550,
    drivetrain: 'AWD',
    baseStats: { topSpeedKmh: 280, acceleration: 34, handling: 8, braking: 8, nitroPower: 8, offroadGrip: 0.8 },
  };

  const rig = buildSportsCar(baseSpec, '#0f172a', contactShadowTex, isSoftwareGl, carPbr, {
    paintFinish: 'metallic',
    underglowHex: 'none',
    spoiler: isRhino ? 'stock' : 'lip',
  });

  const extraGeos: THREE.BufferGeometry[] = [];
  const extraMats: THREE.Material[] = [];

  // White police door wrap
  const doorGeo = new THREE.BoxGeometry(isRhino ? 2.18 : 2.08, 0.34, 1.55);
  const bullbarGeo = new THREE.BoxGeometry(1.72, 0.32, 0.18);
  const barBaseGeo = new THREE.BoxGeometry(1.22, 0.08, 0.22);
  const lensGeo = new THREE.BoxGeometry(0.56, 0.1, 0.24);
  extraGeos.push(doorGeo, bullbarGeo, barBaseGeo, lensGeo);

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.35 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.85 });
  const redLedMat = new THREE.MeshStandardMaterial({ color: 0xff1e42, emissive: 0xff0033, emissiveIntensity: 3.5 });
  const blueLedMat = new THREE.MeshStandardMaterial({ color: 0x00d9ff, emissive: 0x00b7ff, emissiveIntensity: 3.5 });
  extraMats.push(whiteMat, steelMat, redLedMat, blueLedMat);

  const doorWrap = new THREE.Mesh(doorGeo, whiteMat);
  doorWrap.position.set(0, isRhino ? 0.62 : 0.48, 0.05);
  rig.bodyPivot.add(doorWrap);

  const pushBar = new THREE.Mesh(bullbarGeo, steelMat);
  pushBar.position.set(0, isRhino ? 0.44 : 0.32, 2.38);
  rig.bodyPivot.add(pushBar);

  const roofY = isRhino ? 1.38 : 1.16;
  const barBase = new THREE.Mesh(barBaseGeo, steelMat);
  barBase.position.set(0, roofY, -0.05);
  rig.bodyPivot.add(barBase);

  const redLens = new THREE.Mesh(lensGeo, redLedMat);
  redLens.position.set(-0.31, roofY + 0.02, -0.05);
  const blueLens = new THREE.Mesh(lensGeo, blueLedMat);
  blueLens.position.set(0.31, roofY + 0.02, -0.05);
  rig.bodyPivot.add(redLens, blueLens);

  return {
    root: rig.root,
    wheelMeshes: rig.wheelMeshes,
    updateSiren: (phase) => {
      const alt = Math.sin(phase * 14) > 0;
      redLedMat.emissiveIntensity = alt ? 4.8 : 0.4;
      blueLedMat.emissiveIntensity = alt ? 0.4 : 4.8;
    },
    dispose: () => {
      rig.dispose();
      extraGeos.forEach((g) => g.dispose());
      extraMats.forEach((m) => m.dispose());
    },
  };
}

export function buildPoliceHelicopter(): PoliceHelicopterRig {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const hullMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.72 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.15, metalness: 0.5, transparent: true, opacity: 0.65 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5, metalness: 0.6 });
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.14, depthWrite: false });
  mats.push(hullMat, glassMat, bladeMat, beamMat);

  const fuselageGeo = new THREE.SphereGeometry(1.1, 14, 10);
  fuselageGeo.scale(0.95, 0.85, 2.2);
  const canopyGeo = new THREE.SphereGeometry(0.92, 12, 10);
  canopyGeo.scale(0.88, 0.75, 1.3);
  const boomGeo = new THREE.BoxGeometry(0.28, 0.32, 3.6);
  const bladeGeo = new THREE.BoxGeometry(0.24, 0.03, 7.6);
  const tailBladeGeo = new THREE.BoxGeometry(0.03, 1.3, 0.14);
  const coneGeo = new THREE.ConeGeometry(8.5, 26, 16, 1, true);
  geos.push(fuselageGeo, canopyGeo, boomGeo, bladeGeo, tailBladeGeo, coneGeo);

  const fuselage = new THREE.Mesh(fuselageGeo, hullMat);
  const canopy = new THREE.Mesh(canopyGeo, glassMat);
  canopy.position.set(0, 0.15, 0.75);
  const boom = new THREE.Mesh(boomGeo, hullMat);
  boom.position.set(0, 0.15, -2.8);
  root.add(fuselage, canopy, boom);

  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 1.05, 0);
  const b1 = new THREE.Mesh(bladeGeo, bladeMat);
  const b2 = new THREE.Mesh(bladeGeo, bladeMat);
  b2.rotation.y = Math.PI / 2;
  mainRotor.add(b1, b2);
  root.add(mainRotor);

  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.2, 0.2, -4.5);
  tailRotor.add(new THREE.Mesh(tailBladeGeo, bladeMat));
  root.add(tailRotor);

  const spotlightBeam = new THREE.Mesh(coneGeo, beamMat);
  spotlightBeam.position.set(0, -13.5, 1.2);
  root.add(spotlightBeam);

  return {
    root,
    mainRotor,
    tailRotor,
    update: (dt, x, z, heading) => {
      root.position.set(x, 26, z);
      root.rotation.y = heading;
      root.rotation.x = 0.16;
      mainRotor.rotation.y += dt * 24;
      tailRotor.rotation.x += dt * 32;
    },
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

export function buildTrafficVehicle(
  kind: TrafficVehicleKind,
  colorHex: string,
  contactShadowTex?: THREE.Texture,
): TrafficVehicleRig {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const isMoto = kind === 'motorcycle';
  const w = kind === 'bus' ? 2.48 : kind === 'truck' ? 2.45 : kind === 'ambulance' ? 2.22 : kind === 'van' ? 2.08 : isMoto ? 0.76 : 1.88;
  const l = kind === 'bus' ? 8.8 : kind === 'truck' ? 7.6 : kind === 'ambulance' ? 5.3 : kind === 'van' ? 4.85 : isMoto ? 2.15 : 4.42;

  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(colorHex),
    roughness: 0.24,
    metalness: 0.65,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
  });
  const cabinMat = new THREE.MeshPhysicalMaterial({
    color: 0x070c16,
    roughness: 0.08,
    metalness: 0.2,
    clearcoat: 1.0,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.75 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f1115, roughness: 0.85 });
  const alloyMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.88, roughness: 0.2 });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfde047,
    emissiveIntensity: 1.8,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.5,
  });
  const leftTurnMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 0,
  });
  const rightTurnMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 0,
  });
  mats.push(bodyMat, cabinMat, trimMat, tireMat, alloyMat, headMat, tailMat, leftTurnMat, rightTurnMat);

  let ambRedMat: THREE.MeshStandardMaterial | null = null;
  let ambBlueMat: THREE.MeshStandardMaterial | null = null;

  if (isMoto) {
    const frameGeo = new THREE.BoxGeometry(0.42, 0.56, 1.5);
    const fairingGeo = new THREE.BoxGeometry(0.54, 0.42, 0.72);
    const riderGeo = new THREE.CapsuleGeometry(0.22, 0.55, 6, 10);
    const wheelGeo = createRoundedTireGeometry(0.30, 0.085);
    geos.push(frameGeo, fairingGeo, riderGeo, wheelGeo);

    const frame = new THREE.Mesh(frameGeo, bodyMat);
    frame.position.set(0, 0.55, 0);
    const fairing = new THREE.Mesh(fairingGeo, bodyMat);
    fairing.position.set(0, 0.72, 0.45);
    fairing.rotation.x = -0.35;
    const rider = new THREE.Mesh(riderGeo, trimMat);
    rider.position.set(0, 1.05, -0.05);
    rider.rotation.x = 0.48;
    group.add(frame, fairing, rider);

    for (const wz of [0.72, -0.72]) {
      const wheel = new THREE.Mesh(wheelGeo, tireMat);
      wheel.position.set(0, 0.30, wz);
      group.add(wheel);
    }

    const headGeo = new THREE.BoxGeometry(0.24, 0.12, 0.08);
    const tailGeo = new THREE.BoxGeometry(0.22, 0.08, 0.06);
    geos.push(headGeo, tailGeo);
    const fl = new THREE.Mesh(headGeo, headMat);
    fl.position.set(0, 0.76, 0.85);
    const rl = new THREE.Mesh(tailGeo, tailMat);
    rl.position.set(0, 0.65, -0.85);
    group.add(fl, rl);
  } else {
    const shape = new THREE.Shape();
    const hl = l * 0.5;
    if (kind === 'bus') {
      shape.moveTo(-hl, 0.28);
      shape.lineTo(hl, 0.28);
      shape.lineTo(hl, 2.55);
      shape.lineTo(hl - 0.3, 2.75);
      shape.lineTo(-hl + 0.2, 2.75);
      shape.lineTo(-hl, 2.55);
      shape.closePath();
    } else if (kind === 'truck') {
      shape.moveTo(-hl, 0.35);
      shape.lineTo(hl, 0.35);
      shape.lineTo(hl, 1.35);
      shape.lineTo(hl - 0.25, 2.45);
      shape.lineTo(hl - 1.75, 2.45);
      shape.lineTo(hl - 1.85, 2.85);
      shape.lineTo(-hl, 2.85);
      shape.closePath();
    } else if (kind === 'ambulance' || kind === 'van') {
      shape.moveTo(-hl, 0.24);
      shape.lineTo(hl, 0.24);
      shape.lineTo(hl, 0.85);
      shape.lineTo(hl - 0.38, 1.25);
      shape.lineTo(hl - 0.9, 1.95);
      shape.lineTo(-hl + 0.12, 1.95);
      shape.lineTo(-hl, 1.65);
      shape.closePath();
    } else if (kind === 'coupe') {
      shape.moveTo(-hl, 0.22);
      shape.lineTo(hl, 0.22);
      shape.lineTo(hl - 0.08, 0.56);
      shape.lineTo(hl * 0.42, 0.76);
      shape.lineTo(hl * 0.06, 1.16);
      shape.lineTo(-hl * 0.52, 1.14);
      shape.lineTo(-hl, 0.78);
      shape.closePath();
    } else {
      shape.moveTo(-hl, 0.24);
      shape.lineTo(hl, 0.24);
      shape.lineTo(hl - 0.06, 0.62);
      shape.lineTo(hl * 0.46, 0.78);
      shape.lineTo(hl * 0.14, 1.26);
      shape.lineTo(-hl * 0.44, 1.24);
      shape.lineTo(-hl * 0.74, 0.84);
      shape.lineTo(-hl, 0.78);
      shape.closePath();
    }

    const bodyGeo = new THREE.ExtrudeGeometry(shape, {
      depth: w - 0.12,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 2,
    });
    bodyGeo.translate(0, 0, -(w - 0.12) * 0.5);
    bodyGeo.rotateY(-Math.PI / 2);
    geos.push(bodyGeo);
    group.add(new THREE.Mesh(bodyGeo, bodyMat));

    if (kind === 'ambulance') {
      const stripeGeo = new THREE.BoxGeometry(w + 0.04, 0.22, l * 0.72);
      const barGeo = new THREE.BoxGeometry(0.65, 0.14, 0.24);
      geos.push(stripeGeo, barGeo);
      ambRedMat = new THREE.MeshStandardMaterial({ color: 0xff1e42, emissive: 0xff1e42, emissiveIntensity: 3.0 });
      ambBlueMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 3.0 });
      mats.push(ambRedMat, ambBlueMat);
      const stripe = new THREE.Mesh(stripeGeo, ambRedMat);
      stripe.position.set(0, 1.15, -0.35);
      const lb1 = new THREE.Mesh(barGeo, ambRedMat);
      lb1.position.set(-0.36, 2.08, 0.85);
      const lb2 = new THREE.Mesh(barGeo, ambBlueMat);
      lb2.position.set(0.36, 2.08, 0.85);
      group.add(stripe, lb1, lb2);
    }

    const glassW = w * 0.86;
    const glassH = kind === 'bus' ? 0.82 : kind === 'van' || kind === 'ambulance' ? 0.52 : 0.36;
    const glassL = kind === 'bus' ? l * 0.82 : kind === 'truck' ? 1.35 : kind === 'van' || kind === 'ambulance' ? l * 0.65 : l * 0.48;
    const glassGeo = new THREE.BoxGeometry(glassW, glassH, glassL);
    geos.push(glassGeo);
    const glass = new THREE.Mesh(glassGeo, cabinMat);
    glass.position.set(
      0,
      kind === 'bus' ? 1.88 : kind === 'truck' ? 1.95 : kind === 'van' || kind === 'ambulance' ? 1.48 : 0.98,
      kind === 'truck' ? hl - 1.05 : kind === 'van' || kind === 'ambulance' ? 0.14 : -0.14,
    );
    group.add(glass);

    const bumperGeo = new THREE.BoxGeometry(w * 0.94, 0.18, 0.14);
    const lightGeo = new THREE.BoxGeometry(w * 0.28, 0.09, 0.08);
    const turnGeo = new THREE.BoxGeometry(0.14, 0.09, 0.12);
    geos.push(bumperGeo, lightGeo, turnGeo);

    const fBumper = new THREE.Mesh(bumperGeo, trimMat);
    fBumper.position.set(0, 0.30, hl + 0.02);
    const rBumper = new THREE.Mesh(bumperGeo, trimMat);
    rBumper.position.set(0, 0.30, -hl - 0.02);
    group.add(fBumper, rBumper);

    for (const side of [-1, 1]) {
      const fLamp = new THREE.Mesh(lightGeo, headMat);
      fLamp.position.set(side * w * 0.30, 0.56, hl + 0.02);
      const rLamp = new THREE.Mesh(lightGeo, tailMat);
      rLamp.position.set(side * w * 0.30, 0.66, -hl - 0.02);
      const turnLamp = new THREE.Mesh(turnGeo, side === -1 ? leftTurnMat : rightTurnMat);
      turnLamp.position.set(side * w * 0.46, 0.66, -hl - 0.02);
      group.add(fLamp, rLamp, turnLamp);
    }

    const wheelR = kind === 'bus' || kind === 'truck' ? 0.42 : 0.32;
    const tireGeo = createRoundedTireGeometry(wheelR, 0.13);
    const rimGeo = new THREE.CylinderGeometry(wheelR * 0.62, wheelR * 0.62, 0.27, 14);
    rimGeo.rotateZ(Math.PI / 2);
    geos.push(tireGeo, rimGeo);

    for (const [wx, wz] of [
      [-w * 0.44, l * 0.31],
      [w * 0.44, l * 0.31],
      [-w * 0.44, -l * 0.31],
      [w * 0.44, -l * 0.31],
    ]) {
      const wheel = new THREE.Mesh(tireGeo, tireMat);
      wheel.position.set(wx, wheelR, wz);
      wheel.add(new THREE.Mesh(rimGeo, alloyMat));
      group.add(wheel);
    }
  }

  if (contactShadowTex) {
    const sg = new THREE.PlaneGeometry(w * 1.4, l * 1.2);
    sg.rotateX(-Math.PI / 2);
    geos.push(sg);
    const sm = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });
    mats.push(sm);
    const sMesh = new THREE.Mesh(sg, sm);
    sMesh.position.y = 0.025;
    group.add(sMesh);
  }

  return {
    group,
    updateLights: (braking, turnSignal, blinkOn, timeSec) => {
      tailMat.emissiveIntensity = braking ? 4.2 : 1.4;
      leftTurnMat.emissiveIntensity = turnSignal === 'left' && blinkOn ? 3.5 : 0;
      rightTurnMat.emissiveIntensity = turnSignal === 'right' && blinkOn ? 3.5 : 0;
      if (ambRedMat && ambBlueMat) {
        const alt = Math.sin(timeSec * 12) > 0;
        ambRedMat.emissiveIntensity = alt ? 4.5 : 0.5;
        ambBlueMat.emissiveIntensity = alt ? 0.5 : 4.5;
      }
    },
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
