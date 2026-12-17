import { DIFFICULTY_CONFIG } from '../data/catalog';
import { ComputedCarStats, DifficultyLevel, WeatherType } from '../types/game';
import { getSampleAtDistance, projectOntoTrack, TrackSplineData } from './trackMath';

export interface CarInputState {
  accelerate: boolean;
  brake: boolean;
  steerLeft: boolean;
  steerRight: boolean;
  nitro: boolean;
  handbrake?: boolean;
  shiftUp?: boolean;
  shiftDown?: boolean;
}

export interface RacerState {
  id: string;
  name: string;
  carName: string;
  color: string;
  isPlayer: boolean;
  isBoss?: boolean;
  x: number;
  z: number;
  vx: number;
  vz: number;
  heading: number; // radians, forward = (sin(heading), cos(heading))
  steerAngle: number;
  bodyRoll: number;
  bodyPitch: number;
  wheelSpin: number;
  wheelLoads: [number, number, number, number]; // FL, FR, RL, RR
  gear: number; // 0=R, 1..6
  rpm: number;
  rpmNorm: number;
  absActive: boolean;
  tcActive: boolean;
  handbrakeActive: boolean;
  nitro: number; // 0..maxNitro
  maxNitro: number;
  nitroActive: boolean;
  lap: number; // 1..totalLaps
  lastAlongDist: number;
  totalProgressDist: number;
  sampleIndex: number;
  finished: boolean;
  eliminated: boolean;
  finishTimeSec: number;
  currentLapStartSec: number;
  bestLapSec: number;
  damagePct: number; // 0..100
  frontLeftBroken: boolean;
  frontRightBroken: boolean;
  spikeSlowTimer: number;
  driftAngleDeg: number;
  driftScore: number;
  currentDriftPoints: number;
  driftMultiplier: number;
  driftGraceTimer: number;
  overtakesCount: number;
  stats: ComputedCarStats;
  // AI fields
  aiTargetLane: number;
  aiSkill: number;
  aiAggression: number;
  aiLaneTimer: number;
  aiMistakeTimer: number;
  aiMistakeBias: number;
  // Boost pad cooldown
  padBoostTimer: number;
}

export type TrafficVehicleKind = 'sedan' | 'van' | 'coupe' | 'bus' | 'truck' | 'motorcycle' | 'ambulance';

export interface TrafficVehicleState {
  id: string;
  kind: TrafficVehicleKind;
  color: string;
  alongDist: number;
  laneOffset: number;
  targetLaneOffset: number;
  baseSpeedMs: number;
  speedMs: number;
  direction: 1 | -1;
  x: number;
  z: number;
  heading: number;
  braking: boolean;
  turnSignal: 'none' | 'left' | 'right';
  nearMissedCooldown: number;
  hitRadius: number;
}

export interface TrafficSignalState {
  id: string;
  alongDist: number;
  x: number;
  z: number;
  heading: number;
  phase: 'green' | 'yellow' | 'red';
  timer: number;
}

export interface BoostPad {
  id: string;
  alongDist: number;
  laneOffset: number;
  x: number;
  z: number;
  heading: number;
}

export interface RoadHazard {
  id: string;
  kind: 'construction' | 'roadblock';
  alongDist: number;
  laneOffset: number;
  x: number;
  z: number;
  heading: number;
  width: number;
}

export interface SpikeStripState {
  id: string;
  alongDist: number;
  laneOffset: number;
  x: number;
  z: number;
  heading: number;
  width: number;
  triggered: boolean;
}

export interface RepairZone {
  id: string;
  alongDist: number;
  laneOffset: number;
  x: number;
  z: number;
  heading: number;
}

export interface PoliceUnitState {
  id: string;
  tier: 'patrol' | 'interceptor' | 'rhino';
  x: number;
  z: number;
  vx: number;
  vz: number;
  heading: number;
  speedMs: number;
  sampleIndex: number;
  alongDist: number;
  targetLane: number;
  sirenPhase: number;
}

export interface PursuitState {
  wantedLevel: number; // 0..5
  heatPoints: number;
  escapeProgress: number; // 0..1
  bustedProgress: number; // 0..1
  pursuitTimeSec: number;
  escapedCount: number;
  helicopterActive: boolean;
  helicopterX: number;
  helicopterZ: number;
  calloutText: string | null;
  calloutTimer: number;
  roadblocksSpawned: number;
}

export interface PhysicsStepOptions {
  weather?: WeatherType;
  transmission?: 'auto' | 'manual';
  absEnabled?: boolean;
  tcEnabled?: boolean;
  steerSensitivity?: number;
  offroadGrip?: number;
  slipstreamActive?: boolean;
}

const GEAR_RATIOS = [3.4, 2.35, 1.68, 1.28, 1.02, 0.84];

export function getWeatherGripMultiplier(weather: WeatherType = 'clear', offroadGrip = 0.65): number {
  const terrainSave = (offroadGrip - 0.6) * 0.2;
  switch (weather) {
    case 'clear':
      return 1.0;
    case 'fog':
      return 0.94;
    case 'rain':
      return Math.min(0.95, 0.81 + terrainSave);
    case 'heavy_rain':
      return Math.min(0.9, 0.70 + terrainSave);
    case 'storm':
      return Math.min(0.88, 0.65 + terrainSave);
  }
}

export function createBoostPads(spline: TrackSplineData, count = 12): BoostPad[] {
  const pads: BoostPad[] = [];
  for (let i = 0; i < count; i++) {
    const alongDist = ((i + 0.5) / count) * spline.totalLength;
    const laneOffset = (i % 2 === 0 ? -1 : 1) * (spline.roadHalfWidth * 0.38);
    const s = getSampleAtDistance(spline, alongDist);
    pads.push({
      id: `pad-${i}`,
      alongDist,
      laneOffset,
      x: s.x + s.nx * laneOffset,
      z: s.z + s.nz * laneOffset,
      heading: Math.atan2(s.tx, s.tz),
    });
  }
  return pads;
}

export function createRoadHazards(spline: TrackSplineData, count = 8): RoadHazard[] {
  const hazards: RoadHazard[] = [];
  for (let i = 0; i < count; i++) {
    const frac = 0.12 + (i / count) * 0.82;
    const alongDist = frac * spline.totalLength;
    const lanePattern = [-0.54, 0.50, -0.20, 0.54, -0.46, 0.20];
    const laneOffset = spline.roadHalfWidth * lanePattern[i % lanePattern.length];
    const s = getSampleAtDistance(spline, alongDist);
    hazards.push({
      id: `hazard-${i}`,
      kind: i % 3 === 0 ? 'roadblock' : 'construction',
      alongDist,
      laneOffset,
      x: s.x + s.nx * laneOffset,
      z: s.z + s.nz * laneOffset,
      heading: Math.atan2(s.tx, s.tz),
      width: 3.4,
    });
  }
  return hazards;
}

export function createRepairZones(spline: TrackSplineData, count = 3): RepairZone[] {
  const zones: RepairZone[] = [];
  for (let i = 0; i < count; i++) {
    const frac = (i + 0.35) / count;
    const alongDist = (frac * spline.totalLength) % spline.totalLength;
    const laneOffset = (i % 2 === 0 ? 1 : -1) * (spline.roadHalfWidth * 0.72);
    const s = getSampleAtDistance(spline, alongDist);
    zones.push({
      id: `repair-${i}`,
      alongDist,
      laneOffset,
      x: s.x + s.nx * laneOffset,
      z: s.z + s.nz * laneOffset,
      heading: Math.atan2(s.tx, s.tz),
    });
  }
  return zones;
}

export function createTrafficSignals(spline: TrackSplineData, count = 4): TrafficSignalState[] {
  const signals: TrafficSignalState[] = [];
  for (let i = 0; i < count; i++) {
    const frac = 0.18 + (i / count) * 0.72;
    const alongDist = frac * spline.totalLength;
    const s = getSampleAtDistance(spline, alongDist);
    const phase = i % 2 === 0 ? 'green' : 'red';
    signals.push({
      id: `signal-${i}`,
      alongDist,
      x: s.x,
      z: s.z,
      heading: Math.atan2(s.tx, s.tz),
      phase,
      timer: phase === 'green' ? 9 : 6,
    });
  }
  return signals;
}

export function createInitialTraffic(spline: TrackSplineData, count = 24): TrafficVehicleState[] {
  const kinds: TrafficVehicleKind[] = ['sedan', 'coupe', 'bus', 'truck', 'motorcycle', 'ambulance', 'van'];
  const colors = ['#64748b', '#38bdf8', '#f59e0b', '#e2e8f0', '#8b5cf6', '#ef4444', '#334155'];
  const vehicles: TrafficVehicleState[] = [];

  for (let i = 0; i < count; i++) {
    const frac = 0.1 + (i / count) * 0.85;
    const alongDist = frac * spline.totalLength;
    const laneChoices = [-0.66, -0.24, 0.24, 0.66];
    const laneOffset = spline.roadHalfWidth * laneChoices[i % laneChoices.length];
    const direction: 1 | -1 = laneOffset < 0 ? -1 : 1;
    const kind = kinds[i % kinds.length];
    const baseSpeedMs =
      kind === 'motorcycle'
        ? 23
        : kind === 'ambulance'
          ? 24
          : kind === 'bus' || kind === 'truck'
            ? 14.5
            : 17 + (i % 4) * 2.2;
    const hitRadius = kind === 'bus' || kind === 'truck' ? 3.55 : kind === 'motorcycle' ? 2.4 : 3.05;
    const s = getSampleAtDistance(spline, alongDist);
    const baseHeading = Math.atan2(s.tx, s.tz);
    vehicles.push({
      id: `traffic-${i}`,
      kind,
      color: kind === 'ambulance' ? '#f8fafc' : kind === 'bus' ? '#eab308' : colors[i % colors.length],
      alongDist,
      laneOffset,
      targetLaneOffset: laneOffset,
      baseSpeedMs,
      speedMs: baseSpeedMs,
      direction,
      x: s.x + s.nx * laneOffset,
      z: s.z + s.nz * laneOffset,
      heading: direction === 1 ? baseHeading : baseHeading + Math.PI,
      braking: false,
      turnSignal: 'none',
      nearMissedCooldown: 0,
      hitRadius,
    });
  }
  return vehicles;
}

export function spawnRacerAtGrid(
  params: {
    id: string;
    name: string;
    carName: string;
    color: string;
    isPlayer: boolean;
    isBoss?: boolean;
    gridSlot: number;
    stats: ComputedCarStats;
    aiSkill?: number;
    aiAggression?: number;
    initialDamagePct?: number;
  },
  spline: TrackSplineData,
): RacerState {
  const row = Math.floor(params.gridSlot / 2);
  const col = params.gridSlot % 2 === 0 ? -1 : 1;
  const alongDist = (spline.totalLength - 16 - row * 10) % spline.totalLength;
  const laneOffset = col * 3.4;
  const s = getSampleAtDistance(spline, alongDist);
  const heading = Math.atan2(s.tx, s.tz);
  const x = s.x + s.nx * laneOffset;
  const z = s.z + s.nz * laneOffset;
  const proj = projectOntoTrack(spline, x, z);

  const signedDist = alongDist > spline.totalLength * 0.5 ? alongDist - spline.totalLength : alongDist;

  return {
    id: params.id,
    name: params.name,
    carName: params.carName,
    color: params.color,
    isPlayer: params.isPlayer,
    isBoss: params.isBoss,
    x,
    z,
    vx: 0,
    vz: 0,
    heading,
    steerAngle: 0,
    bodyRoll: 0,
    bodyPitch: 0,
    wheelSpin: 0,
    wheelLoads: [0.25, 0.25, 0.25, 0.25],
    gear: 1,
    rpm: 1100,
    rpmNorm: 0.1,
    absActive: false,
    tcActive: false,
    handbrakeActive: false,
    nitro: params.stats.nitroCapacity,
    maxNitro: params.stats.nitroCapacity,
    nitroActive: false,
    lap: 1,
    lastAlongDist: alongDist,
    totalProgressDist: signedDist,
    sampleIndex: proj.sampleIndex,
    finished: false,
    eliminated: false,
    finishTimeSec: 0,
    currentLapStartSec: 0,
    bestLapSec: Infinity,
    damagePct: params.initialDamagePct ?? 0,
    frontLeftBroken: (params.initialDamagePct ?? 0) > 65,
    frontRightBroken: (params.initialDamagePct ?? 0) > 48,
    spikeSlowTimer: 0,
    driftAngleDeg: 0,
    driftScore: 0,
    currentDriftPoints: 0,
    driftMultiplier: 1,
    driftGraceTimer: 0,
    overtakesCount: 0,
    stats: params.stats,
    aiTargetLane: laneOffset,
    aiSkill: params.aiSkill ?? 0.94,
    aiAggression: params.aiAggression ?? 0.72,
    aiLaneTimer: 1.0 + params.gridSlot * 0.45,
    aiMistakeTimer: 4 + params.gridSlot * 2.2,
    aiMistakeBias: 0,
    padBoostTimer: 0,
  };
}

export function resetRacerToTrack(racer: RacerState, spline: TrackSplineData): void {
  const s = getSampleAtDistance(spline, racer.lastAlongDist);
  racer.x = s.x;
  racer.z = s.z;
  racer.vx = s.tx * 8;
  racer.vz = s.tz * 8;
  racer.heading = Math.atan2(s.tx, s.tz);
  racer.currentDriftPoints = 0;
  racer.driftMultiplier = 1;
}

function wrapAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function stepRacerPhysics(
  racer: RacerState,
  input: CarInputState,
  spline: TrackSplineData,
  dt: number,
  raceTimeSec: number,
  totalLaps: number,
  slipstreamOrOpts: boolean | PhysicsStepOptions = false,
): { lapCompleted: number | null; finishedNow: boolean; wallHitIntensity: number; bankedDrift: number } {
  const opts: PhysicsStepOptions =
    typeof slipstreamOrOpts === 'boolean' ? { slipstreamActive: slipstreamOrOpts } : slipstreamOrOpts;
  const slipstreamActive = Boolean(opts.slipstreamActive);
  const absEnabled = opts.absEnabled !== false;
  const tcEnabled = opts.tcEnabled !== false;
  const manualTransmission = opts.transmission === 'manual';
  const steerSens = opts.steerSensitivity ?? 1.0;

  const { stats } = racer;
  const fx = Math.sin(racer.heading);
  const fz = Math.cos(racer.heading);
  const rx = -fz;
  const rz = fx;

  let forwardSpeed = racer.vx * fx + racer.vz * fz;
  let lateralSpeed = racer.vx * rx + racer.vz * rz;
  const totalSpeed = Math.hypot(racer.vx, racer.vz);

  if (racer.spikeSlowTimer > 0) {
    racer.spikeSlowTimer = Math.max(0, racer.spikeSlowTimer - dt);
  }
  if (racer.padBoostTimer > 0) {
    racer.padBoostTimer = Math.max(0, racer.padBoostTimer - dt);
  }

  // Damage mechanical slowdown (live race damage + persistent damage)
  const raceHealthPenalty = 1 - (racer.damagePct / 100) * 0.18;
  const spikePenalty = racer.spikeSlowTimer > 0 ? 0.56 : 1.0;

  const canUseNitro = input.nitro && racer.nitro > 2 && forwardSpeed > 8;
  racer.nitroActive = canUseNitro;

  const boostMult = canUseNitro
    ? stats.nitroMultiplier
    : racer.padBoostTimer > 0
      ? 1.38
      : slipstreamActive
        ? 1.14
        : 1.0;

  if (canUseNitro) {
    racer.nitro = Math.max(0, racer.nitro - 25 * dt);
  } else {
    const draftBonus = slipstreamActive ? 7.5 : 0;
    racer.nitro = Math.min(racer.maxNitro, racer.nitro + (stats.nitroRechargeRate + draftBonus) * dt);
  }

  const effectiveTopSpeed = stats.topSpeedMs * boostMult * raceHealthPenalty * spikePenalty;

  // Gearbox & RPM simulation (6 gears + Reverse)
  if (forwardSpeed < -0.8 && input.brake) {
    racer.gear = 0; // Reverse
  } else if (racer.gear === 0 && forwardSpeed >= -0.4) {
    racer.gear = 1;
  }

  if (!manualTransmission && racer.gear > 0) {
    const idealGear = Math.min(6, Math.max(1, Math.floor((Math.max(0, forwardSpeed) / Math.max(18, stats.topSpeedMs)) * 6) + 1));
    racer.gear = idealGear;
  } else if (manualTransmission) {
    if (input.shiftUp && racer.gear < 6) racer.gear += 1;
    if (input.shiftDown && racer.gear > 1) racer.gear -= 1;
  }

  const gearWindow = Math.max(10, stats.topSpeedMs) / 6;
  const gearMinSpeed = Math.max(0, (racer.gear - 1) * gearWindow * 0.85);
  const gearProgress = racer.gear === 0
    ? Math.min(1, Math.abs(forwardSpeed) / 18)
    : Math.max(0, Math.min(1.05, (Math.max(0, forwardSpeed) - gearMinSpeed) / (gearWindow * 1.15)));
  const targetRpm = 1150 + gearProgress * 7200 + (canUseNitro ? 450 : 0);
  racer.rpm += (Math.min(8900, targetRpm) - racer.rpm) * Math.min(1, 14 * dt);
  racer.rpmNorm = Math.max(0, Math.min(1, (racer.rpm - 1000) / 7800));

  const weatherGrip = getWeatherGripMultiplier(opts.weather ?? 'clear', opts.offroadGrip ?? 0.65);

  let accel = 0;
  racer.absActive = false;
  racer.tcActive = false;

  if (input.accelerate) {
    const speedRatio = Math.max(0, forwardSpeed / Math.max(1, effectiveTopSpeed));
    const torqueCurve = 1.24 - 0.38 * speedRatio * speedRatio;
    const gearFactor = manualTransmission && racer.gear > 0
      ? Math.max(0.55, 1.15 - Math.abs(gearProgress - 0.65) * 0.45)
      : 1.0;

    // Traction Control intervenes if wet/slippery and accelerating hard
    let tcCut = 1.0;
    if (weatherGrip < 0.85 && Math.abs(lateralSpeed) > 3.5) {
      if (tcEnabled) {
        racer.tcActive = true;
        tcCut = 0.88;
      } else {
        // Without TC, rear snaps sideways slightly under wet throttle
        lateralSpeed += Math.sign(lateralSpeed || 1) * 4.5 * dt;
      }
    }

    accel =
      stats.accelerationMs2 *
      gearFactor *
      tcCut *
      raceHealthPenalty *
      (canUseNitro ? 1.78 : slipstreamActive ? 1.18 : 1.0) *
      Math.max(0.34, torqueCurve);
  } else if (input.brake) {
    if (forwardSpeed > 2) {
      const brakeStrength = (stats.brakingPower || 48) * weatherGrip;
      if (absEnabled && forwardSpeed > 12) {
        racer.absActive = true;
        accel = -brakeStrength;
      } else {
        accel = -brakeStrength * 0.86;
      }
    } else {
      accel = -16;
    }
  } else {
    accel = -forwardSpeed * 0.42;
  }

  // Handbrake scrubs forward speed slightly while initiating rear-end drift
  const handbrake = Boolean(input.handbrake) && totalSpeed > 10;
  racer.handbrakeActive = handbrake;
  if (handbrake) {
    accel -= 8.5;
  }

  const aeroDrag = -0.00105 * forwardSpeed * Math.abs(forwardSpeed);
  forwardSpeed += (accel + aeroDrag) * dt;
  forwardSpeed = Math.max(-20, Math.min(effectiveTopSpeed, forwardSpeed));

  let steerInput = 0;
  if (input.steerLeft) steerInput += 1;
  if (input.steerRight) steerInput -= 1;

  const speedFactor = Math.min(1, Math.abs(forwardSpeed) / 10);
  const highSpeedStability = 1 / (1 + Math.abs(forwardSpeed) * 0.0115);
  const reverseSign = forwardSpeed >= -0.5 ? 1 : -1;

  // Brake lockup reduces steering authority if ABS is off
  const brakeSteerPenalty = input.brake && !absEnabled && forwardSpeed > 15 ? 0.58 : 1.0;
  const handbrakeSteerMult = handbrake ? 1.32 : 1.0;

  racer.steerAngle += (steerInput * 0.42 - racer.steerAngle) * Math.min(1, 14 * dt);
  racer.heading = wrapAngle(
    racer.heading +
      steerInput *
        stats.steerRate *
        steerSens *
        speedFactor *
        highSpeedStability *
        reverseSign *
        brakeSteerPenalty *
        handbrakeSteerMult *
        dt,
  );

  // Cornering tire scrub
  const highSpeedTurnLoad = Math.abs(steerInput) * Math.max(0, forwardSpeed - 56);
  if (highSpeedTurnLoad > 0 && !handbrake) {
    forwardSpeed = Math.max(24, forwardSpeed - highSpeedTurnLoad * 0.075 * dt);
  }

  // Aero downforce increases grip at high speeds
  const downforceBonus = 1 + (stats.downforceFactor || 0.002) * forwardSpeed * forwardSpeed * 0.14;
  const baseGrip = stats.lateralGrip * weatherGrip * downforceBonus * (racer.spikeSlowTimer > 0 ? 0.48 : 1.0);
  const effectiveGrip = handbrake
    ? baseGrip * 0.34
    : canUseNitro
      ? baseGrip * 0.78
      : baseGrip * 0.92;
  lateralSpeed *= Math.exp(-effectiveGrip * dt);

  const nfx = Math.sin(racer.heading);
  const nfz = Math.cos(racer.heading);
  const nrx = -nfz;
  const nrz = nfx;

  racer.vx = nfx * forwardSpeed + nrx * lateralSpeed;
  racer.vz = nfz * forwardSpeed + nrz * lateralSpeed;

  racer.x += racer.vx * dt;
  racer.z += racer.vz * dt;

  // Drift angle & Drift Score calculation
  const velAngle = Math.atan2(racer.vx, racer.vz);
  const slipRad = totalSpeed > 10 ? wrapAngle(racer.heading - velAngle) : 0;
  racer.driftAngleDeg = (slipRad * 180) / Math.PI;
  let bankedDrift = 0;

  if (Math.abs(racer.driftAngleDeg) > 10 && totalSpeed > 17) {
    racer.driftGraceTimer = 0.85;
    const rate = (Math.abs(racer.driftAngleDeg) * totalSpeed * 0.28) * (stats.driftControl || 1);
    racer.currentDriftPoints += rate * dt;
    racer.driftMultiplier = Math.min(5, 1 + Math.floor(racer.currentDriftPoints / 450));
  } else if (racer.currentDriftPoints > 0) {
    racer.driftGraceTimer -= dt;
    if (racer.driftGraceTimer <= 0) {
      bankedDrift = Math.round(racer.currentDriftPoints * racer.driftMultiplier);
      racer.driftScore += bankedDrift;
      racer.currentDriftPoints = 0;
      racer.driftMultiplier = 1;
    }
  }

  // 4-wheel suspension load transfer + body roll/pitch
  const longTransfer = Math.max(-0.14, Math.min(0.14, accel * 0.003));
  const latTransfer = Math.max(-0.14, Math.min(0.14, steerInput * speedFactor * 0.12));
  racer.wheelLoads = [
    Math.max(0.05, 0.25 - longTransfer - latTransfer), // FL
    Math.max(0.05, 0.25 - longTransfer + latTransfer), // FR
    Math.max(0.05, 0.25 + longTransfer - latTransfer), // RL
    Math.max(0.05, 0.25 + longTransfer + latTransfer), // RR
  ];

  const suspInv = 1 / (stats.suspensionStiffness || 1);
  racer.bodyRoll += (-steerInput * speedFactor * 0.072 * suspInv - racer.bodyRoll) * Math.min(1, 10 * dt);
  const targetPitch = input.accelerate ? -0.03 * suspInv : input.brake ? 0.05 * suspInv : 0;
  racer.bodyPitch += (targetPitch - racer.bodyPitch) * Math.min(1, 10 * dt);
  racer.wheelSpin += (forwardSpeed / 0.32) * dt;

  // Track projection & guardrail containment
  const proj = projectOntoTrack(spline, racer.x, racer.z, racer.sampleIndex);
  racer.sampleIndex = proj.sampleIndex;

  let wallHitIntensity = 0;
  const maxOffset = spline.roadHalfWidth - 1.35;
  if (Math.abs(proj.lateralOffset) > maxOffset) {
    const sign = Math.sign(proj.lateralOffset);
    const excess = Math.abs(proj.lateralOffset) - maxOffset;
    racer.x -= proj.sample.nx * sign * excess;
    racer.z -= proj.sample.nz * sign * excess;

    const outwardSpeed = racer.vx * proj.sample.nx * sign + racer.vz * proj.sample.nz * sign;
    if (outwardSpeed > 0) {
      wallHitIntensity = Math.min(1, outwardSpeed / 22);
      racer.vx -= proj.sample.nx * sign * outwardSpeed * 1.25;
      racer.vz -= proj.sample.nz * sign * outwardSpeed * 1.25;
      const scrub = 0.86 - wallHitIntensity * 0.12;
      racer.vx *= scrub;
      racer.vz *= scrub;

      if (wallHitIntensity > 0.25 && racer.isPlayer) {
        racer.damagePct = Math.min(100, racer.damagePct + wallHitIntensity * 8.5);
        if (racer.damagePct > 45 && sign < 0) racer.frontLeftBroken = true;
        if (racer.damagePct > 45 && sign > 0) racer.frontRightBroken = true;
        // Drop unbanked drift chain on hard wall crash
        if (wallHitIntensity > 0.45) {
          racer.currentDriftPoints = 0;
          racer.driftMultiplier = 1;
        }
      }
    }

    const tangentHeading = Math.atan2(proj.sample.tx, proj.sample.tz);
    const diff = wrapAngle(tangentHeading - racer.heading);
    racer.heading = wrapAngle(racer.heading + diff * Math.min(1, 6.5 * dt));
  }

  // Lap & progress update
  let lapCompleted: number | null = null;
  let finishedNow = false;
  const prevDist = racer.lastAlongDist;
  const currDist = proj.alongDist;

  if (!racer.finished && !racer.eliminated) {
    if (prevDist > spline.totalLength * 0.78 && currDist < spline.totalLength * 0.22) {
      if (racer.totalProgressDist > spline.totalLength * 0.5) {
        const lapDur = raceTimeSec - racer.currentLapStartSec;
        if (lapDur > 4) {
          racer.bestLapSec = Math.min(racer.bestLapSec, lapDur);
        }
        racer.currentLapStartSec = raceTimeSec;
        lapCompleted = racer.lap;
        if (racer.lap >= totalLaps) {
          racer.finished = true;
          racer.finishTimeSec = raceTimeSec;
          finishedNow = true;
        } else {
          racer.lap += 1;
        }
      }
    } else if (prevDist < spline.totalLength * 0.22 && currDist > spline.totalLength * 0.78) {
      if (racer.lap > 1) {
        racer.lap -= 1;
      }
    }

    const lapBase = (racer.lap - 1) * spline.totalLength;
    if (racer.lap === 1 && currDist > spline.totalLength * 0.78 && racer.totalProgressDist < spline.totalLength * 0.3) {
      racer.totalProgressDist = currDist - spline.totalLength;
    } else {
      racer.totalProgressDist = lapBase + currDist;
    }
  }

  racer.lastAlongDist = currDist;

  return { lapCompleted, finishedNow, wallHitIntensity, bankedDrift };
}

function forwardTrackGap(fromDist: number, toDist: number, totalLength: number): number {
  let d = toDist - fromDist;
  if (d < 0) d += totalLength;
  return d;
}

export function computeAiInput(
  ai: RacerState,
  player: RacerState,
  spline: TrackSplineData,
  dt: number,
  traffic: TrafficVehicleState[] = [],
  hazards: RoadHazard[] = [],
  difficulty: DifficultyLevel = 'NORMAL',
  spikeStrips: SpikeStripState[] = [],
): CarInputState {
  const diffCfg = DIFFICULTY_CONFIG[difficulty] ?? DIFFICULTY_CONFIG.NORMAL;
  ai.aiLaneTimer -= dt;
  ai.aiMistakeTimer -= dt;
  const maxSafeLane = spline.roadHalfWidth * 0.72;

  // Occasional human-like steering error on lower difficulties
  if (ai.aiMistakeTimer <= 0) {
    ai.aiMistakeTimer = 3.5 + Math.random() * 5.0;
    ai.aiMistakeBias =
      Math.random() < diffCfg.mistakeChance ? (Math.random() - 0.5) * 0.22 : 0;
  }

  // Scan ahead for traffic, roadblocks, or spike strips
  let blockedAhead = false;
  let blockedLane = ai.aiTargetLane;
  for (const tv of traffic) {
    const gap = forwardTrackGap(ai.lastAlongDist, tv.alongDist, spline.totalLength);
    if (gap > 2 && gap < 50 && Math.abs(tv.laneOffset - ai.aiTargetLane) < 3.8) {
      blockedAhead = true;
      blockedLane = tv.laneOffset;
      break;
    }
  }
  if (!blockedAhead) {
    for (const hz of hazards) {
      const gap = forwardTrackGap(ai.lastAlongDist, hz.alongDist, spline.totalLength);
      if (gap > 2 && gap < 54 && Math.abs(hz.laneOffset - ai.aiTargetLane) < hz.width + 1.2) {
        blockedAhead = true;
        blockedLane = hz.laneOffset;
        break;
      }
    }
  }
  if (!blockedAhead) {
    for (const sp of spikeStrips) {
      const gap = forwardTrackGap(ai.lastAlongDist, sp.alongDist, spline.totalLength);
      if (gap > 2 && gap < 45 && Math.abs(sp.laneOffset - ai.aiTargetLane) < sp.width + 1.2) {
        blockedAhead = true;
        blockedLane = sp.laneOffset;
        break;
      }
    }
  }

  // Defensive blocking / overtaking against player when nearby
  const playerGap = player.totalProgressDist - ai.totalProgressDist;
  const playerProj = projectOntoTrack(spline, player.x, player.z, player.sampleIndex);

  if (blockedAhead) {
    ai.aiTargetLane = blockedLane >= 0 ? -maxSafeLane * 0.68 : maxSafeLane * 0.68;
    ai.aiLaneTimer = 1.0;
  } else if (playerGap > -24 && playerGap < -2 && Math.random() < ai.aiAggression * diffCfg.aggro * 0.15) {
    // Defend line ahead of approaching player
    ai.aiTargetLane = Math.max(-maxSafeLane * 0.75, Math.min(maxSafeLane * 0.75, playerProj.lateralOffset));
    ai.aiLaneTimer = 1.1;
  } else if (playerGap > 2 && playerGap < 26 && Math.abs(playerProj.lateralOffset - ai.aiTargetLane) < 3.4) {
    // Move out of player wake to overtake
    ai.aiTargetLane = playerProj.lateralOffset >= 0 ? -maxSafeLane * 0.6 : maxSafeLane * 0.6;
    ai.aiLaneTimer = 1.2;
  } else if (ai.aiLaneTimer <= 0) {
    ai.aiLaneTimer = 1.6 + Math.random() * 1.8;
    const aheadSample = getSampleAtDistance(spline, ai.lastAlongDist + 36);
    if (Math.abs(aheadSample.curvature) > 0.03) {
      ai.aiTargetLane = Math.sign(aheadSample.curvature) * maxSafeLane * 0.58;
    } else {
      ai.aiTargetLane = (Math.random() - 0.5) * (maxSafeLane * 1.25);
    }
  }

  const speed = Math.hypot(ai.vx, ai.vz);
  const lookAheadDist = 26 + speed * 0.48;
  const targetSample = getSampleAtDistance(spline, ai.lastAlongDist + lookAheadDist);
  const farSample = getSampleAtDistance(spline, ai.lastAlongDist + lookAheadDist * 1.7);
  const tx = targetSample.x + targetSample.nx * ai.aiTargetLane;
  const tz = targetSample.z + targetSample.nz * ai.aiTargetLane;

  const desiredHeading = Math.atan2(tx - ai.x, tz - ai.z);
  const headingDiff = wrapAngle(desiredHeading - ai.heading + ai.aiMistakeBias);

  const maxCurv = Math.max(Math.abs(targetSample.curvature), Math.abs(farSample.curvature));
  const cornerTargetSpeed = maxCurv > 0.09 ? 54 : maxCurv > 0.05 ? 76 : ai.stats.topSpeedMs * 1.18;

  const catchupNitro = playerGap > 34 && ai.nitro > 15 && difficulty !== 'EASY';
  const straightNitro =
    maxCurv < 0.024 &&
    Math.abs(headingDiff) < 0.08 &&
    ai.nitro > 34 &&
    ai.aiSkill > 0.88;

  return {
    accelerate: speed < cornerTargetSpeed,
    brake: speed > cornerTargetSpeed + 12,
    steerLeft: headingDiff > 0.045,
    steerRight: headingDiff < -0.045,
    nitro: catchupNitro || straightNitro,
  };
}

export function stepTrafficAndCollisions(
  racers: RacerState[],
  traffic: TrafficVehicleState[],
  boostPads: BoostPad[],
  spline: TrackSplineData,
  dt: number,
  hazards: RoadHazard[] = [],
  signals: TrafficSignalState[] = [],
  repairZones: RepairZone[] = [],
  spikeStrips: SpikeStripState[] = [],
): {
  playerCollisionIntensity: number;
  playerNearMisses: number;
  playerBoostPad: boolean;
  playerSlipstream: boolean;
  playerRepaired: boolean;
  playerHitSpikes: boolean;
  trafficHornTriggered: boolean;
} {
  let playerCollisionIntensity = 0;
  let playerNearMisses = 0;
  let playerBoostPad = false;
  let playerSlipstream = false;
  let playerRepaired = false;
  let playerHitSpikes = false;
  let trafficHornTriggered = false;

  // Update traffic signals (Green 9s -> Yellow 2.2s -> Red 6.5s)
  for (const sig of signals) {
    sig.timer -= dt;
    if (sig.timer <= 0) {
      if (sig.phase === 'green') {
        sig.phase = 'yellow';
        sig.timer = 2.2;
      } else if (sig.phase === 'yellow') {
        sig.phase = 'red';
        sig.timer = 6.5;
      } else {
        sig.phase = 'green';
        sig.timer = 9.0;
      }
    }
  }

  const player = racers.find((r) => r.isPlayer);

  // Intelligent traffic step (signal obey, safe following gap, obstacle lane change, turn indicators)
  for (let i = 0; i < traffic.length; i++) {
    const tv = traffic[i];
    let targetSpeed = tv.baseSpeedMs;
    tv.braking = false;

    // 1. Check upcoming red/yellow signal (unless emergency vehicle!)
    if (tv.kind !== 'ambulance') {
      for (const sig of signals) {
        if (sig.phase === 'red' || sig.phase === 'yellow') {
          const gap =
            tv.direction === 1
              ? forwardTrackGap(tv.alongDist, sig.alongDist, spline.totalLength)
              : forwardTrackGap(sig.alongDist, tv.alongDist, spline.totalLength);
          if (gap > 5 && gap < 34) {
            targetSpeed = 0;
            tv.braking = true;
            break;
          }
        }
      }
    }

    // 2. Check traffic ahead in same lane & direction
    for (let j = 0; j < traffic.length; j++) {
      if (i === j) continue;
      const other = traffic[j];
      if (other.direction !== tv.direction) continue;
      if (Math.abs(other.laneOffset - tv.laneOffset) > 2.8) continue;
      const gap =
        tv.direction === 1
          ? forwardTrackGap(tv.alongDist, other.alongDist, spline.totalLength)
          : forwardTrackGap(other.alongDist, tv.alongDist, spline.totalLength);
      if (gap > 2 && gap < 22) {
        if (gap > 11 && tv.kind !== 'bus' && tv.kind !== 'truck') {
          // Signal & switch lane cleanly
          const altLane =
            tv.laneOffset > 0
              ? spline.roadHalfWidth * (tv.laneOffset > 0.4 * spline.roadHalfWidth ? 0.24 : 0.66)
              : spline.roadHalfWidth * (tv.laneOffset < -0.4 * spline.roadHalfWidth ? -0.24 : -0.66);
          tv.targetLaneOffset = altLane;
        } else {
          targetSpeed = Math.min(targetSpeed, other.speedMs * 0.85);
          tv.braking = true;
        }
      }
    }

    // 3. Dodge road hazards
    for (const hz of hazards) {
      const gap =
        tv.direction === 1
          ? forwardTrackGap(tv.alongDist, hz.alongDist, spline.totalLength)
          : forwardTrackGap(hz.alongDist, tv.alongDist, spline.totalLength);
      if (gap > 2 && gap < 28 && Math.abs(hz.laneOffset - tv.laneOffset) < 4.2) {
        tv.targetLaneOffset = tv.direction === 1 ? spline.roadHalfWidth * 0.55 : -spline.roadHalfWidth * 0.55;
      }
    }

    // Smooth lane transition & turn signal indicator
    const laneDiff = tv.targetLaneOffset - tv.laneOffset;
    if (Math.abs(laneDiff) > 0.18) {
      const step = Math.sign(laneDiff) * Math.min(Math.abs(laneDiff), 3.6 * dt);
      tv.laneOffset += step;
      tv.turnSignal = laneDiff > 0 ? 'right' : 'left';
    } else {
      tv.turnSignal = 'none';
    }

    tv.speedMs += (targetSpeed - tv.speedMs) * Math.min(1, 3.8 * dt);
    tv.alongDist =
      ((tv.alongDist + tv.speedMs * tv.direction * dt) % spline.totalLength + spline.totalLength) %
      spline.totalLength;
    const s = getSampleAtDistance(spline, tv.alongDist);
    tv.x = s.x + s.nx * tv.laneOffset;
    tv.z = s.z + s.nz * tv.laneOffset;
    const baseH = Math.atan2(s.tx, s.tz);
    tv.heading = tv.direction === 1 ? baseH : baseH + Math.PI;
    if (tv.nearMissedCooldown > 0) {
      tv.nearMissedCooldown = Math.max(0, tv.nearMissedCooldown - dt);
    }
  }

  // Racer vs Racer circle collisions
  const carRadius = 1.65;
  for (let i = 0; i < racers.length; i++) {
    for (let j = i + 1; j < racers.length; j++) {
      const a = racers[i];
      const b = racers[j];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const dist = Math.hypot(dx, dz);
      const minDist = carRadius * 2;
      if (dist > 0.001 && dist < minDist) {
        const nx = dx / dist;
        const nz = dz / dist;
        const overlap = (minDist - dist) * 0.5;
        a.x -= nx * overlap;
        a.z -= nz * overlap;
        b.x += nx * overlap;
        b.z += nz * overlap;

        const rvx = b.vx - a.vx;
        const rvz = b.vz - a.vz;
        const relNormalVel = rvx * nx + rvz * nz;
        if (relNormalVel < 0) {
          const impulse = -relNormalVel * 0.78;
          a.vx -= nx * impulse;
          a.vz -= nz * impulse;
          b.vx += nx * impulse;
          b.vz += nz * impulse;
          if (a.isPlayer || b.isPlayer) {
            const intensity = Math.min(1, Math.abs(relNormalVel) / 26);
            playerCollisionIntensity = Math.max(playerCollisionIntensity, intensity);
            if (player && intensity > 0.2) {
              player.damagePct = Math.min(100, player.damagePct + intensity * 6);
            }
          }
        }
      }
    }
  }

  // Slipstream check
  if (player) {
    const pSpeed = Math.hypot(player.vx, player.vz);
    if (pSpeed > 34) {
      const pfx = Math.sin(player.heading);
      const pfz = Math.cos(player.heading);
      const prx = -pfz;
      const prz = pfx;
      for (const rival of racers) {
        if (rival.isPlayer) continue;
        const dx = rival.x - player.x;
        const dz = rival.z - player.z;
        const forwardGap = dx * pfx + dz * pfz;
        const sideGap = Math.abs(dx * prx + dz * prz);
        if (forwardGap > 5.5 && forwardGap < 25 && sideGap < 2.5) {
          playerSlipstream = true;
          break;
        }
      }
    }
  }

  // Racer vs Traffic, Hazards, Spikes, Repair Zones & Boost Pads
  for (const r of racers) {
    const rSpeed = Math.hypot(r.vx, r.vz);
    for (const tv of traffic) {
      const dx = r.x - tv.x;
      const dz = r.z - tv.z;
      const dist = Math.hypot(dx, dz);
      const hitDist = tv.hitRadius || 3.1;
      if (dist > 0.001 && dist < hitDist) {
        const nx = dx / dist;
        const nz = dz / dist;
        const push = hitDist - dist;
        r.x += nx * push;
        r.z += nz * push;
        r.vx = r.vx * 0.44 + nx * 7.5;
        r.vz = r.vz * 0.44 + nz * 7.5;
        if (r.isPlayer) {
          const intensity = Math.min(1, rSpeed / 24);
          playerCollisionIntensity = Math.max(playerCollisionIntensity, intensity);
          r.damagePct = Math.min(100, r.damagePct + 7 + intensity * 12);
          if (r.damagePct > 40) r.frontRightBroken = true;
          if (r.damagePct > 65) r.frontLeftBroken = true;
          r.currentDriftPoints = 0;
          r.driftMultiplier = 1;
        }
      } else if (
        r.isPlayer &&
        player &&
        dist >= hitDist &&
        dist < hitDist + 2.4 &&
        rSpeed > 32 &&
        tv.nearMissedCooldown <= 0
      ) {
        tv.nearMissedCooldown = 3.5;
        playerNearMisses += 1;
        r.nitro = Math.min(r.maxNitro, r.nitro + 14);
        if (rSpeed > 44) trafficHornTriggered = true;
      }
    }

    for (const hz of hazards) {
      const dx = r.x - hz.x;
      const dz = r.z - hz.z;
      const dist = Math.hypot(dx, dz);
      const hitDist = 2.6;
      if (dist > 0.001 && dist < hitDist) {
        const nx = dx / dist;
        const nz = dz / dist;
        r.x += nx * (hitDist - dist);
        r.z += nz * (hitDist - dist);
        r.vx = r.vx * 0.42 + nx * 9;
        r.vz = r.vz * 0.42 + nz * 9;
        if (r.isPlayer) {
          const intensity = Math.min(1, rSpeed / 22);
          playerCollisionIntensity = Math.max(playerCollisionIntensity, intensity);
          r.damagePct = Math.min(100, r.damagePct + 8 + intensity * 10);
        }
      }
    }

    if (r.isPlayer) {
      for (const sp of spikeStrips) {
        if (sp.triggered) continue;
        const dx = r.x - sp.x;
        const dz = r.z - sp.z;
        if (dx * dx + dz * dz < sp.width * sp.width * 0.65) {
          sp.triggered = true;
          r.spikeSlowTimer = 2.6;
          r.damagePct = Math.min(100, r.damagePct + 14);
          playerHitSpikes = true;
        }
      }

      for (const rz of repairZones) {
        const dx = r.x - rz.x;
        const dz = r.z - rz.z;
        if (dx * dx + dz * dz < 22 && (r.damagePct > 4 || r.nitro < r.maxNitro * 0.9)) {
          r.damagePct = 0;
          r.frontLeftBroken = false;
          r.frontRightBroken = false;
          r.spikeSlowTimer = 0;
          r.nitro = r.maxNitro;
          playerRepaired = true;
        }
      }
    }

    for (const pad of boostPads) {
      const dx = r.x - pad.x;
      const dz = r.z - pad.z;
      if (dx * dx + dz * dz < 10.5 && r.padBoostTimer <= 0.1) {
        r.padBoostTimer = 1.45;
        r.nitro = Math.min(r.maxNitro, r.nitro + 24);
        if (r.isPlayer) {
          playerBoostPad = true;
        }
      }
    }
  }

  return {
    playerCollisionIntensity,
    playerNearMisses,
    playerBoostPad,
    playerSlipstream,
    playerRepaired,
    playerHitSpikes,
    trafficHornTriggered,
  };
}

export function createInitialPursuitState(initialWanted = 0): PursuitState {
  return {
    wantedLevel: initialWanted,
    heatPoints: initialWanted * 100,
    escapeProgress: 0,
    bustedProgress: 0,
    pursuitTimeSec: 0,
    escapedCount: 0,
    helicopterActive: initialWanted >= 4,
    helicopterX: 0,
    helicopterZ: 0,
    calloutText: initialWanted > 0 ? `HEAT LEVEL ${initialWanted}: UNITS DISPATCHED` : null,
    calloutTimer: initialWanted > 0 ? 3.0 : 0,
    roadblocksSpawned: 0,
  };
}

export function stepPolicePursuit(
  pursuit: PursuitState,
  policeUnits: PoliceUnitState[],
  spikeStrips: SpikeStripState[],
  player: RacerState,
  spline: TrackSplineData,
  dt: number,
  options: {
    policeEnabled: boolean;
    pursuitMode: boolean;
    collisionIntensity: number;
    nearMissDelta: number;
  },
): {
  bustedNow: boolean;
  escapedNow: boolean;
  policeImpactIntensity: number;
  spawnedSpikeStrip: SpikeStripState | null;
} {
  let bustedNow = false;
  let escapedNow = false;
  let policeImpactIntensity = 0;
  let spawnedSpikeStrip: SpikeStripState | null = null;

  if (!options.policeEnabled) {
    return { bustedNow, escapedNow, policeImpactIntensity, spawnedSpikeStrip };
  }

  const playerSpeed = Math.hypot(player.vx, player.vz);
  if (pursuit.calloutTimer > 0) {
    pursuit.calloutTimer = Math.max(0, pursuit.calloutTimer - dt);
    if (pursuit.calloutTimer === 0) pursuit.calloutText = null;
  }

  // Trigger Wanted Level 1 in Open World/Street if player speeds > 210 km/h or wrecks traffic
  if (pursuit.wantedLevel === 0) {
    if (options.pursuitMode) {
      pursuit.wantedLevel = 1;
      pursuit.heatPoints = 100;
    } else if (playerSpeed > 58 || options.collisionIntensity > 0.35 || options.nearMissDelta > 0) {
      pursuit.heatPoints += (playerSpeed > 58 ? 22 * dt : 0) + options.collisionIntensity * 65 + options.nearMissDelta * 28;
      if (pursuit.heatPoints >= 80) {
        pursuit.wantedLevel = 1;
        pursuit.calloutText = 'DISPATCH: HIGH-SPEED SUSPECT — UNIT IN PURSUIT';
        pursuit.calloutTimer = 3.2;
      }
    }
  }

  if (pursuit.wantedLevel === 0) {
    return { bustedNow, escapedNow, policeImpactIntensity, spawnedSpikeStrip };
  }

  pursuit.pursuitTimeSec += dt;
  const maxWanted = options.pursuitMode ? 5 : 4;
  pursuit.heatPoints += (9 + options.nearMissDelta * 18 + options.collisionIntensity * 55) * dt;
  const targetWanted = Math.min(
    maxWanted,
    1 + Math.floor(pursuit.pursuitTimeSec / 14) + (pursuit.heatPoints > 450 ? 1 : 0),
  );

  if (targetWanted > pursuit.wantedLevel) {
    pursuit.wantedLevel = targetWanted;
    const msgs: Record<number, string> = {
      2: 'HEAT LEVEL 2: MULTIPLE INTERCEPTORS INBOUND',
      3: 'HEAT LEVEL 3: AGGRESSIVE PIT TACTICS & SPIKE STRIPS',
      4: 'HEAT LEVEL 4: POLICE CHOPPER & ROADBLOCKS ACTIVE',
      5: 'HEAT LEVEL 5: ELITE RHINO UNITS — MAXIMUM HEAT!',
    };
    pursuit.calloutText = msgs[pursuit.wantedLevel] ?? `HEAT LEVEL ${pursuit.wantedLevel}`;
    pursuit.calloutTimer = 3.6;
  }

  pursuit.helicopterActive = pursuit.wantedLevel >= 4;
  if (pursuit.helicopterActive) {
    const hoverTargetX = player.x + Math.sin(pursuit.pursuitTimeSec * 0.9) * 18;
    const hoverTargetZ = player.z + Math.cos(pursuit.pursuitTimeSec * 0.7) * 18;
    pursuit.helicopterX += (hoverTargetX - pursuit.helicopterX) * Math.min(1, 2.5 * dt);
    pursuit.helicopterZ += (hoverTargetZ - pursuit.helicopterZ) * Math.min(1, 2.5 * dt);
  }

  // Spawn desired number of police units cleanly behind/ahead of player on track
  const desiredCount = Math.min(5, pursuit.wantedLevel === 1 ? 1 : pursuit.wantedLevel === 2 ? 2 : pursuit.wantedLevel);
  while (policeUnits.length < desiredCount) {
    const idx = policeUnits.length;
    const spawnDist = ((player.lastAlongDist - 42 - idx * 18) % spline.totalLength + spline.totalLength) % spline.totalLength;
    const s = getSampleAtDistance(spline, spawnDist);
    const lane = (idx % 2 === 0 ? -1 : 1) * (spline.roadHalfWidth * 0.35);
    const tier: PoliceUnitState['tier'] =
      pursuit.wantedLevel >= 5 && idx === 0 ? 'rhino' : pursuit.wantedLevel >= 3 ? 'interceptor' : 'patrol';
    policeUnits.push({
      id: `cop-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      tier,
      x: s.x + s.nx * lane,
      z: s.z + s.nz * lane,
      vx: s.tx * playerSpeed * 0.9,
      vz: s.tz * playerSpeed * 0.9,
      heading: Math.atan2(s.tx, s.tz),
      speedMs: Math.max(30, playerSpeed * 0.95),
      sampleIndex: 0,
      alongDist: spawnDist,
      targetLane: lane,
      sirenPhase: idx * 1.4,
    });
  }

  // Spawn tactical Spike Strip ahead when Heat >= 3
  if (pursuit.wantedLevel >= 3 && spikeStrips.length < pursuit.wantedLevel - 1) {
    const aheadDist = (player.lastAlongDist + 185 + spikeStrips.length * 140) % spline.totalLength;
    const s = getSampleAtDistance(spline, aheadDist);
    const lane = (spikeStrips.length % 2 === 0 ? 1 : -1) * (spline.roadHalfWidth * 0.32);
    const sp: SpikeStripState = {
      id: `spike-${spikeStrips.length}-${Math.round(aheadDist)}`,
      alongDist: aheadDist,
      laneOffset: lane,
      x: s.x + s.nx * lane,
      z: s.z + s.nz * lane,
      heading: Math.atan2(s.tx, s.tz),
      width: 4.5,
      triggered: false,
    };
    spikeStrips.push(sp);
    spawnedSpikeStrip = sp;
  }

  // Update each police cruiser to follow track & intercept player
  let nearestCopDist = Infinity;
  for (let i = 0; i < policeUnits.length; i++) {
    const cop = policeUnits[i];
    cop.sirenPhase += dt * 7.5;

    const dxToP = player.x - cop.x;
    const dzToP = player.z - cop.z;
    const distToP = Math.hypot(dxToP, dzToP);
    if (distToP < nearestCopDist) nearestCopDist = distToP;

    // Respawn straggling cops far behind/ahead only if player hasn't filled Escape meter yet
    if (distToP > 210 && pursuit.escapeProgress < 0.72) {
      const respawnDist = ((player.lastAlongDist - 75 - i * 16) % spline.totalLength + spline.totalLength) % spline.totalLength;
      const rs = getSampleAtDistance(spline, respawnDist);
      cop.alongDist = respawnDist;
      cop.x = rs.x + rs.nx * cop.targetLane;
      cop.z = rs.z + rs.nz * cop.targetLane;
      cop.heading = Math.atan2(rs.tx, rs.tz);
      cop.speedMs = Math.max(40, playerSpeed * 0.96);
    }

    const tierBoost = cop.tier === 'interceptor' ? 1.08 : cop.tier === 'rhino' ? 1.05 : 1.0;
    const maxCopSpeed = Math.max(58, player.stats.topSpeedMs * tierBoost * (0.9 + pursuit.wantedLevel * 0.032));
    const targetSpeed = distToP > 36 ? maxCopSpeed : Math.min(maxCopSpeed, Math.max(44, playerSpeed * 1.06));
    cop.speedMs += (targetSpeed - cop.speedMs) * Math.min(1, 2.8 * dt);

    // Steer toward player if close (< 28m), otherwise follow spline intercept line
    let targetX: number;
    let targetZ: number;
    if (distToP < 28) {
      // Tactical PIT / block angle
      const flank = i % 2 === 0 ? 1.8 : -1.8;
      targetX = player.x + player.vx * 0.35 + Math.cos(player.heading) * flank;
      targetZ = player.z + player.vz * 0.35 - Math.sin(player.heading) * flank;
    } else {
      const look = getSampleAtDistance(spline, cop.alongDist + 24);
      targetX = look.x + look.nx * cop.targetLane;
      targetZ = look.z + look.nz * cop.targetLane;
    }

    const desiredHeading = Math.atan2(targetX - cop.x, targetZ - cop.z);
    const diff = wrapAngle(desiredHeading - cop.heading);
    cop.heading = wrapAngle(cop.heading + Math.max(-2.6 * dt, Math.min(2.6 * dt, diff * 4.5 * dt)));
    cop.vx = Math.sin(cop.heading) * cop.speedMs;
    cop.vz = Math.cos(cop.heading) * cop.speedMs;
    cop.x += cop.vx * dt;
    cop.z += cop.vz * dt;

    const proj = projectOntoTrack(spline, cop.x, cop.z, cop.sampleIndex);
    cop.sampleIndex = proj.sampleIndex;
    cop.alongDist = proj.alongDist;
    if (Math.abs(proj.lateralOffset) > spline.roadHalfWidth - 1.5) {
      const sign = Math.sign(proj.lateralOffset);
      const ex = Math.abs(proj.lateralOffset) - (spline.roadHalfWidth - 1.5);
      cop.x -= proj.sample.nx * sign * ex;
      cop.z -= proj.sample.nz * sign * ex;
    }

    // Cop vs Player collision
    const cDx = player.x - cop.x;
    const cDz = player.z - cop.z;
    const cDist = Math.hypot(cDx, cDz);
    const minDist = 3.25;
    if (cDist > 0.001 && cDist < minDist) {
      const nx = cDx / cDist;
      const nz = cDz / cDist;
      const ov = (minDist - cDist) * 0.5;
      player.x += nx * ov;
      player.z += nz * ov;
      cop.x -= nx * ov;
      cop.z -= nz * ov;
      const massWeight = cop.tier === 'rhino' ? 14 : 9;
      player.vx = player.vx * 0.72 + nx * massWeight;
      player.vz = player.vz * 0.72 + nz * massWeight;
      cop.speedMs *= 0.65;
      const hitInt = Math.min(1, Math.hypot(player.vx - cop.vx, player.vz - cop.vz) / 24);
      policeImpactIntensity = Math.max(policeImpactIntensity, hitInt);
      player.damagePct = Math.min(100, player.damagePct + 4 + hitInt * 7);
    }
  }

  // Escape & Busted timers
  const escapeRadius = pursuit.helicopterActive ? 135 : 95;
  if (nearestCopDist > escapeRadius && playerSpeed > 28) {
    pursuit.escapeProgress = Math.min(1, pursuit.escapeProgress + dt / 5.2);
    if (pursuit.escapeProgress >= 1) {
      escapedNow = true;
      pursuit.escapedCount += 1;
      pursuit.wantedLevel = 0;
      pursuit.heatPoints = 0;
      pursuit.escapeProgress = 0;
      pursuit.bustedProgress = 0;
      pursuit.pursuitTimeSec = 0;
      pursuit.helicopterActive = false;
      pursuit.calloutText = 'EVADED PURSUIT! CLEAN GETAWAY';
      pursuit.calloutTimer = 3.5;
      policeUnits.length = 0;
    }
  } else {
    pursuit.escapeProgress = Math.max(0, pursuit.escapeProgress - dt * 0.35);
  }

  if (nearestCopDist < 10.5 && playerSpeed < 6.5) {
    pursuit.bustedProgress = Math.min(1, pursuit.bustedProgress + dt / 3.6);
    if (pursuit.bustedProgress >= 1) {
      bustedNow = true;
    }
  } else {
    pursuit.bustedProgress = Math.max(0, pursuit.bustedProgress - dt * 0.5);
  }

  return { bustedNow, escapedNow, policeImpactIntensity, spawnedSpikeStrip };
}

export function getSortedStandings(racers: RacerState[]): RacerState[] {
  return [...racers].sort((a, b) => {
    if (a.eliminated && !b.eliminated) return 1;
    if (!a.eliminated && b.eliminated) return -1;
    if (a.finished && b.finished) return a.finishTimeSec - b.finishTimeSec;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.totalProgressDist - a.totalProgressDist;
  });
}
