import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BOSSES_CATALOG,
  CARS_CATALOG,
  DIFFICULTY_CONFIG,
  GAME_MODES_CATALOG,
  RIVAL_PROFILES,
  TRACKS_CATALOG,
} from '../data/catalog';
import {
  BoostPad,
  CarInputState,
  computeAiInput,
  createBoostPads,
  createInitialPursuitState,
  createInitialTraffic,
  createRepairZones,
  createRoadHazards,
  createTrafficSignals,
  getSortedStandings,
  PoliceUnitState,
  PursuitState,
  RacerState,
  RepairZone,
  resetRacerToTrack,
  RoadHazard,
  spawnRacerAtGrid,
  SpikeStripState,
  stepPolicePursuit,
  stepRacerPhysics,
  stepTrafficAndCollisions,
  TrafficSignalState,
  TrafficVehicleState,
} from '../game/physics';
import { computeCarStats, createDefaultUpgrades, getCarSpec } from '../game/progression';
import { buildTrackSpline, getSampleAtDistance, normalizeToMinimap, TrackSplineData } from '../game/trackMath';
import {
  CarCustomization,
  CarUpgrades,
  DifficultyLevel,
  GameModeId,
  GameScreenState,
  GameSettings,
  RaceStanding,
  RaceTelemetry,
  TimeOfDay,
  WeatherType,
} from '../types/game';
import { raceAudio } from './audio';
import {
  buildPoliceHelicopter,
  buildPoliceVehicle,
  buildSportsCar,
  buildTrafficVehicle,
  CarMeshRig,
  PoliceHelicopterRig,
  PoliceVehicleRig,
  TrafficVehicleRig,
} from './carBuilder';
import { buildNeonCityAndTrack, buildSpikeStripMesh, CityEnvironmentHandle } from './cityBuilder';
import { createProceduralTextureSet, ProceduralTextureSet } from './textures';
import {
  createWeatherFogSystem,
  createWeatherRainSystem,
  getAtmospherePreset,
  WeatherFogSystem,
  WeatherRainSystem,
} from './weatherFx';

export interface RaceFinishPayload {
  trackId: string;
  mode: GameModeId;
  difficulty: DifficultyLevel;
  won: boolean;
  busted?: boolean;
  eliminated?: boolean;
  position: number;
  totalTimeSec: number;
  bestLapSec: number;
  topSpeedKmh: number;
  nearMisses: number;
  overtakes: number;
  driftScore: number;
  wantedEscaped: number;
  damagePct: number;
  bossId?: string;
  standings: RaceStanding[];
}

interface RaceCanvasProps {
  screenState: GameScreenState;
  trackId: string;
  mode: GameModeId;
  bossId?: string;
  selectedCarId: string;
  carColor: string;
  carUpgrades: CarUpgrades;
  carCustomization: CarCustomization;
  initialDamagePct: number;
  driverName: string;
  settings: GameSettings;
  raceNonce: number;
  hidden?: boolean;
  touchInputRef: React.MutableRefObject<CarInputState>;
  onTelemetry: (telemetry: RaceTelemetry) => void;
  onRaceFinish: (payload: RaceFinishPayload) => void;
}

const _camTargetPos = new THREE.Vector3();
const _camLookAtPos = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _baseSkyColor = new THREE.Color(0x050814);
const _baseFogColor = new THREE.Color(0x091024);
const _lightningFlashColor = new THREE.Color(0x94a3b8);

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

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  color: THREE.Color;
}

export const RaceCanvas: React.FC<RaceCanvasProps> = ({
  screenState,
  trackId,
  mode,
  bossId,
  selectedCarId,
  carColor,
  carUpgrades,
  carCustomization,
  initialDamagePct,
  driverName,
  settings,
  raceNonce,
  hidden = false,
  touchInputRef,
  onTelemetry,
  onRaceFinish,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const screenStateRef = useRef(screenState);
  screenStateRef.current = screenState;

  const hiddenRef = useRef(hidden);
  hiddenRef.current = hidden;

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const onTelemetryRef = useRef(onTelemetry);
  onTelemetryRef.current = onTelemetry;

  const onRaceFinishRef = useRef(onRaceFinish);
  onRaceFinishRef.current = onRaceFinish;

  const configRef = useRef({
    trackId,
    mode,
    bossId,
    selectedCarId,
    carColor,
    carUpgrades,
    carCustomization,
    initialDamagePct,
    driverName,
    raceNonce,
  });
  configRef.current = {
    trackId,
    mode,
    bossId,
    selectedCarId,
    carColor,
    carUpgrades,
    carCustomization,
    initialDamagePct,
    driverName,
    raceNonce,
  };

  const rebuildTriggerRef = useRef<(() => void) | null>(null);
  const atmosphereTriggerRef = useRef<(() => void) | null>(null);
  const customSig = JSON.stringify(carCustomization);
  const upgradesSig = JSON.stringify(carUpgrades);

  useEffect(() => {
    if (rebuildTriggerRef.current) {
      rebuildTriggerRef.current();
    }
  }, [trackId, mode, bossId, selectedCarId, carColor, upgradesSig, customSig, driverName, raceNonce, settings.graphicsQuality]);

  useEffect(() => {
    if (atmosphereTriggerRef.current) {
      atmosphereTriggerRef.current();
    }
  }, [settings.weather, settings.timeOfDay]);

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
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 0.75 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      64,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.5,
      950,
    );

    const hemiLight = new THREE.HemisphereLight(0x38bdf8, 0x050814, 0.55);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xdbeafe, 0.95);
    keyLight.position.set(80, 140, 60);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 10;
      keyLight.shadow.camera.far = 360;
      keyLight.shadow.camera.left = -120;
      keyLight.shadow.camera.right = 120;
      keyLight.shadow.camera.top = 120;
      keyLight.shadow.camera.bottom = -120;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xff2a85, 0.55);
    rimLight.position.set(-90, 60, -80);
    scene.add(rimLight);

    const playerGlowLight = new THREE.PointLight(0x00e5ff, 1.4, 14, 2);
    playerGlowLight.position.set(0, 1.2, 0);
    scene.add(playerGlowLight);

    // Pooled particle system (140 slots, zero GC)
    const PARTICLE_COUNT = 140;
    const particleGeo = new THREE.BoxGeometry(0.18, 0.18, 0.55);
    const particleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const particleMesh = new THREE.InstancedMesh(particleGeo, particleMat, PARTICLE_COUNT);
    particleMesh.frustumCulled = false;
    scene.add(particleMesh);

    const particles: ParticleSlot[] = Array.from({ length: PARTICLE_COUNT }, () => ({
      active: false,
      x: 0,
      y: -100,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 0.4,
      size: 1,
      color: new THREE.Color(0x00e5ff),
    }));
    let particleCursor = 0;

    function spawnParticle(
      x: number,
      y: number,
      z: number,
      vx: number,
      vy: number,
      vz: number,
      maxLife: number,
      size: number,
      hex: number,
    ) {
      const p = particles[particleCursor];
      particleCursor = (particleCursor + 1) % PARTICLE_COUNT;
      p.active = true;
      p.x = x;
      p.y = y;
      p.z = z;
      p.vx = vx;
      p.vy = vy;
      p.vz = vz;
      p.life = maxLife;
      p.maxLife = maxLife;
      p.size = size;
      p.color.setHex(hex);
    }

    // Weather rain & fog systems
    let rainSystem: WeatherRainSystem = createWeatherRainSystem(settingsRef.current.graphicsQuality);
    scene.add(rainSystem.mesh);
    let fogSystem: WeatherFogSystem = createWeatherFogSystem(settingsRef.current.graphicsQuality);
    scene.add(fogSystem.mesh);

    // Checkpoint holographic ring mesh
    const cpGeo = new THREE.TorusGeometry(6.5, 0.42, 10, 28);
    const cpMat = new THREE.MeshStandardMaterial({
      color: 0x00e5ff,
      emissive: 0x00e5ff,
      emissiveIntensity: 2.8,
      transparent: true,
      opacity: 0.85,
    });
    const checkpointMesh = new THREE.Mesh(cpGeo, cpMat);
    checkpointMesh.visible = false;
    scene.add(checkpointMesh);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    let textures: ProceduralTextureSet | null = null;
    let cityHandle: CityEnvironmentHandle | null = null;
    let spline: TrackSplineData = buildTrackSpline(TRACKS_CATALOG[0]);
    let boostPads: BoostPad[] = [];
    let hazards: RoadHazard[] = [];
    let signals: TrafficSignalState[] = [];
    let repairZones: RepairZone[] = [];
    let racers: RacerState[] = [];
    let racerRigs: CarMeshRig[] = [];
    let traffic: TrafficVehicleState[] = [];
    let trafficMeshes: TrafficVehicleRig[] = [];

    let pursuitState: PursuitState = createInitialPursuitState(0);
    let policeUnits: PoliceUnitState[] = [];
    const policeRigs = new Map<string, PoliceVehicleRig>();
    let helicopterRig: PoliceHelicopterRig | null = null;
    let spikeStrips: SpikeStripState[] = [];
    const spikeMeshes = new Map<string, { group: THREE.Group; dispose: () => void }>();

    let raceTimeSec = 0;
    let countdownTimer = 2.4;
    let lastCountdownInt = 4;
    let hitstopTimer = 0;
    let cameraTrauma = 0;
    let playerTopSpeedKmh = 0;
    let playerNearMisses = 0;
    let playerOvertakes = 0;
    let prevPlayerPos = 4;
    let slipstreamActive = false;
    let lapBannerTimer = 0;
    let lapBannerText: string | null = null;
    let finishDispatched = false;
    let currentTrackId = '';
    let currentQuality: string = settingsRef.current.graphicsQuality;
    let activeWeather: WeatherType = 'clear';
    let activeTimeOfDay: TimeOfDay = 'night';
    let baseKeyIntensity = 0.95;

    // Mode-specific state
    let modeTimer = 0; // Elimination interval, Checkpoint time left, Drift/Survival countdown
    let checkpointIdx = 0;
    const CHECKPOINT_COUNT = 12;
    let checkpointDists: number[] = [];

    // Manual shift & Reset triggers
    let pendingShiftUp = false;
    let pendingShiftDown = false;
    let pendingResetCar = false;
    let lastPlayerGear = 1;

    // FPS tracker & loop state (declared before buildWorld so no TDZ occurs)
    let fpsFrames = 0;
    let fpsAccum = 0;
    let currentFps = 60;
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let hudTimer = 0;
    let titleOrbitAngle = 0;

    function clearDynamicUnits() {
      racerRigs.forEach((rig) => {
        scene.remove(rig.root);
        rig.dispose();
      });
      racerRigs = [];
      trafficMeshes.forEach((tv) => {
        scene.remove(tv.group);
        tv.dispose();
      });
      trafficMeshes = [];
      policeRigs.forEach((pr) => {
        scene.remove(pr.root);
        pr.dispose();
      });
      policeRigs.clear();
      spikeMeshes.forEach((sm) => {
        scene.remove(sm.group);
        sm.dispose();
      });
      spikeMeshes.clear();
      if (helicopterRig) {
        scene.remove(helicopterRig.root);
        helicopterRig.dispose();
        helicopterRig = null;
      }
    }

    function cleanupWorld() {
      clearDynamicUnits();
      if (cityHandle) {
        scene.remove(cityHandle.group);
        cityHandle.dispose();
        cityHandle = null;
      }
      if (textures) {
        textures.dispose();
        textures = null;
      }
    }

    function placeCheckpoint(idx: number) {
      if (checkpointDists.length === 0) return;
      const d = checkpointDists[idx % checkpointDists.length];
      const s = getSampleAtDistance(spline, d);
      checkpointMesh.position.set(s.x, 4.2, s.z);
      checkpointMesh.rotation.y = Math.atan2(s.tx, s.tz);
      checkpointMesh.visible = true;
    }

    function buildWorld() {
      const cfg = configRef.current;
      const curSet = settingsRef.current;
      const modeDef = GAME_MODES_CATALOG.find((m) => m.id === cfg.mode) ?? GAME_MODES_CATALOG[1];
      const bossSpec = cfg.mode === 'boss' && cfg.bossId
        ? BOSSES_CATALOG.find((b) => b.id === cfg.bossId)
        : undefined;

      const effectiveTrackId = bossSpec ? bossSpec.trackId : cfg.trackId;
      const track = TRACKS_CATALOG.find((t) => t.id === effectiveTrackId) ?? TRACKS_CATALOG[0];

      // Mode overrides for weather / night
      activeWeather = curSet.weather;
      activeTimeOfDay = curSet.timeOfDay;

      const needsTrackRebuild =
        !cityHandle || currentTrackId !== track.id || currentQuality !== curSet.graphicsQuality;
      if (needsTrackRebuild) {
        cleanupWorld();
        currentTrackId = track.id;
        currentQuality = curSet.graphicsQuality;
        scene.remove(rainSystem.mesh);
        rainSystem.dispose();
        rainSystem = createWeatherRainSystem(curSet.graphicsQuality);
        scene.add(rainSystem.mesh);
        scene.remove(fogSystem.mesh);
        fogSystem.dispose();
        fogSystem = createWeatherFogSystem(curSet.graphicsQuality);
        scene.add(fogSystem.mesh);
        spline = buildTrackSpline(track);
        boostPads = createBoostPads(spline, 12);
        const hazardCount = track.difficulty === 'ELITE' ? 10 : track.difficulty === 'PRO' ? 8 : 6;
        hazards = createRoadHazards(spline, hazardCount);
        signals = createTrafficSignals(spline, 4);
        repairZones = createRepairZones(spline, 3);
        textures = createProceduralTextureSet(maxAniso, track.neonPrimary, track.neonSecondary);
        cityHandle = buildNeonCityAndTrack(
          spline,
          boostPads,
          textures,
          isSoftwareGl,
          hazards,
          signals,
          repairZones,
          curSet.graphicsQuality,
        );
        scene.add(cityHandle.group);
      } else {
        clearDynamicUnits();
      }

      function applyAtmosphere() {
        const s = settingsRef.current;
        activeWeather = s.weather;
        activeTimeOfDay = s.timeOfDay;
        const atmos = getAtmospherePreset(activeTimeOfDay, activeWeather);
        baseKeyIntensity = atmos.keyIntensity;
        _baseSkyColor.setHex(atmos.skyColor);
        _baseFogColor.setHex(atmos.fogColor);
        scene.background = new THREE.Color(atmos.skyColor);
        scene.fog = new THREE.FogExp2(atmos.fogColor, atmos.fogDensity);
        hemiLight.color.setHex(atmos.hemiSky);
        hemiLight.groundColor.setHex(atmos.hemiGround);
        hemiLight.intensity = atmos.hemiIntensity;
        keyLight.color.setHex(atmos.keyColor);
        keyLight.intensity = atmos.keyIntensity;
        rimLight.color.setHex(atmos.rimColor);
        rimLight.intensity = atmos.rimIntensity;
        renderer.toneMappingExposure = atmos.exposure;
        cityHandle?.updateAtmosphere(atmos.roadWetness, activeTimeOfDay === 'night');
        const p = racers.find((r) => r.isPlayer);
        rainSystem.update(
          0,
          p?.x ?? 0,
          p?.z ?? 0,
          p?.heading ?? 0,
          0,
          atmos.rainRate,
          false,
          keyLight,
          baseKeyIntensity,
        );
        fogSystem.update(0, p?.x ?? 0, p?.z ?? 0, p?.heading ?? 0, camera.rotation.y, atmos.fogRate);
      }

      atmosphereTriggerRef.current = applyAtmosphere;
      applyAtmosphere();

      // Player car + stats
      const playerCarSpec = getCarSpec(cfg.selectedCarId);
      const playerStats = computeCarStats(playerCarSpec, cfg.carUpgrades, cfg.carCustomization, cfg.initialDamagePct);
      const playerRacer = spawnRacerAtGrid(
        {
          id: 'player',
          name: cfg.driverName,
          carName: playerCarSpec.name,
          color: cfg.carColor,
          isPlayer: true,
          gridSlot: modeDef.hasOpponents ? (bossSpec || cfg.mode === 'drag' ? 1 : 3) : 0,
          stats: playerStats,
          initialDamagePct: cfg.initialDamagePct,
        },
        spline,
      );

      const diffLevel: DifficultyLevel = bossSpec ? bossSpec.difficulty : curSet.difficulty;
      const diffCfg = DIFFICULTY_CONFIG[diffLevel] ?? DIFFICULTY_CONFIG.NORMAL;

      const rivalRacers: RacerState[] = [];
      if (bossSpec) {
        const bCar = getCarSpec(bossSpec.carId);
        const bStats = computeCarStats(bCar, { engine: 3, turbo: 3, tires: 3, nitro: 3 });
        rivalRacers.push(
          spawnRacerAtGrid(
            {
              id: bossSpec.id,
              name: bossSpec.alias,
              carName: bCar.name,
              color: bossSpec.color,
              isPlayer: false,
              isBoss: true,
              gridSlot: 0,
              stats: {
                ...bStats,
                topSpeedMs: Math.max(bStats.topSpeedMs, bossSpec.recommendedTopSpeedKmh / 3.6) * 0.98,
              },
              aiSkill: diffCfg.speedMult,
              aiAggression: diffCfg.aggro,
            },
            spline,
          ),
        );
      } else if (modeDef.hasOpponents) {
        const opponentCount = cfg.mode === 'drag' ? 1 : 3;
        for (let idx = 0; idx < opponentCount; idx++) {
          const rp = RIVAL_PROFILES[idx];
          const carIdx = Math.min(
            CARS_CATALOG.length - 1,
            Math.max(0, CARS_CATALOG.findIndex((c) => c.id === cfg.selectedCarId) + (idx === 0 ? 1 : 0)),
          );
          const rivalCar = CARS_CATALOG[carIdx];
          const baseStats = computeCarStats(rivalCar, createDefaultUpgrades());
          const scaledStats = {
            ...baseStats,
            topSpeedMs: playerStats.topSpeedMs * (0.94 + idx * 0.03) * rp.skill * diffCfg.speedMult * track.aiDifficultyMult,
            accelerationMs2: playerStats.accelerationMs2 * (0.94 + idx * 0.03) * diffCfg.speedMult * track.aiDifficultyMult,
          };
          rivalRacers.push(
            spawnRacerAtGrid(
              {
                id: rp.id,
                name: rp.name,
                carName: rivalCar.name,
                color: rp.color,
                isPlayer: false,
                gridSlot: idx,
                stats: scaledStats,
                aiSkill: rp.skill * diffCfg.speedMult,
                aiAggression: diffCfg.aggro,
              },
              spline,
            ),
          );
        }
      }

      racers = [...rivalRacers, playerRacer];
      racerRigs = racers.map((r, idx) => {
        const spec = r.isPlayer
          ? playerCarSpec
          : bossSpec
            ? getCarSpec(bossSpec.carId)
            : CARS_CATALOG[(idx + 2) % CARS_CATALOG.length];
        const rig = buildSportsCar(
          spec,
          r.color,
          textures?.contactShadow,
          isSoftwareGl,
          textures?.carPbr,
          r.isPlayer ? cfg.carCustomization : undefined,
        );
        rig.root.position.set(r.x, 0, r.z);
        rig.root.rotation.y = r.heading;
        scene.add(rig.root);
        return rig;
      });

      const trafficCount = modeDef.hasTraffic
        ? track.difficulty === 'ELITE'
          ? 28
          : 22
        : 0;
      traffic = createInitialTraffic(spline, trafficCount);
      trafficMeshes = traffic.map((tv) => {
        const built = buildTrafficVehicle(tv.kind, tv.color, textures?.contactShadow);
        built.group.position.set(tv.x, 0, tv.z);
        built.group.rotation.y = tv.heading;
        scene.add(built.group);
        return built;
      });

      // Pursuit setup
      pursuitState = createInitialPursuitState(cfg.mode === 'police' ? 2 : 0);
      policeUnits = [];
      spikeStrips = [];

      // Mode timers & checkpoints
      checkpointIdx = 0;
      checkpointMesh.visible = false;
      checkpointDists = Array.from(
        { length: CHECKPOINT_COUNT },
        (_, i) => ((i + 1) / CHECKPOINT_COUNT) * spline.totalLength * 0.94,
      );

      if (cfg.mode === 'checkpoint') {
        modeTimer = 25;
        placeCheckpoint(0);
      } else if (cfg.mode === 'elimination') {
        modeTimer = 22;
      } else if (cfg.mode === 'drift') {
        modeTimer = 90;
      } else if (cfg.mode === 'survival') {
        modeTimer = 70;
      } else {
        modeTimer = 0;
      }

      raceTimeSec = 0;
      hudTimer = 0.1;
      countdownTimer = 2.4;
      lastCountdownInt = 4;
      hitstopTimer = 0;
      cameraTrauma = 0;
      playerTopSpeedKmh = 0;
      playerNearMisses = 0;
      playerOvertakes = 0;
      prevPlayerPos = racers.length;
      lastPlayerGear = 1;
      slipstreamActive = false;
      lapBannerText = bossSpec ? `VS ${bossSpec.alias}` : modeDef.name.toUpperCase();
      lapBannerTimer = 2.0;
      finishDispatched = false;

      const fx = Math.sin(playerRacer.heading);
      const fz = Math.cos(playerRacer.heading);
      camera.position.set(playerRacer.x - fx * 9.5, 4.2, playerRacer.z - fz * 9.5);
      camera.lookAt(playerRacer.x + fx * 12, 1.4, playerRacer.z + fz * 12);

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        particles[i].active = false;
        _dummy.position.set(0, -100, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        particleMesh.setMatrixAt(i, _dummy.matrix);
      }
      particleMesh.instanceMatrix.needsUpdate = true;

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
    }

    buildWorld();
    rebuildTriggerRef.current = buildWorld;

    const heldKeys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        if (screenStateRef.current === 'playing') {
          e.preventDefault();
        }
      }
      if (screenStateRef.current === 'playing') {
        if (e.code === 'KeyE' && !e.repeat) pendingShiftUp = true;
        if (e.code === 'KeyQ' && !e.repeat) pendingShiftDown = true;
        if (e.code === 'KeyR' && !e.repeat) pendingResetCar = true;
      }
      heldKeys.add(e.code);
      raceAudio.unlock();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      heldKeys.delete(e.code);
    };
    const clearInputs = () => {
      heldKeys.clear();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', clearInputs);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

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
          frameId = window.setTimeout(cb, 20);
        }
      };
      frameId = window.setTimeout(poll, 4);
    }

    function readPlayerInput(): CarInputState {
      const touch = touchInputRef.current;
      const shiftUp = pendingShiftUp || touch.shiftUp;
      const shiftDown = pendingShiftDown || touch.shiftDown;
      pendingShiftUp = false;
      pendingShiftDown = false;
      touch.shiftUp = false;
      touch.shiftDown = false;

      return {
        accelerate: heldKeys.has('KeyW') || heldKeys.has('ArrowUp') || touch.accelerate,
        brake: heldKeys.has('KeyS') || heldKeys.has('ArrowDown') || touch.brake,
        steerLeft: heldKeys.has('KeyA') || heldKeys.has('ArrowLeft') || touch.steerLeft,
        steerRight: heldKeys.has('KeyD') || heldKeys.has('ArrowRight') || touch.steerRight,
        nitro: heldKeys.has('ShiftLeft') || heldKeys.has('ShiftRight') || heldKeys.has('KeyN') || touch.nitro,
        handbrake: heldKeys.has('Space') || touch.handbrake,
        shiftUp,
        shiftDown,
      };
    }

    function dispatchFinish(opts: { won: boolean; busted?: boolean; eliminated?: boolean }) {
      if (finishDispatched) return;
      finishDispatched = true;
      const cfg = configRef.current;
      const player = racers.find((r) => r.isPlayer) ?? racers[0];
      const sorted = getSortedStandings(racers);
      const playerPos = sorted.findIndex((x) => x.isPlayer) + 1;
      const totalLaps = GAME_MODES_CATALOG.find((m) => m.id === cfg.mode)?.defaultLaps ?? spline.track.laps;

      if (opts.won) raceAudio.playFinishFanfare();
      else raceAudio.playCollision(0.8);

      const standings: RaceStanding[] = sorted.map((s, idx) => ({
        id: s.id,
        name: s.name,
        carName: s.carName,
        color: s.color,
        position: idx + 1,
        finishTimeSec: s.finished ? s.finishTimeSec : raceTimeSec + (idx + 1) * 1.4,
        isPlayer: s.isPlayer,
        eliminated: s.eliminated,
      }));

      onRaceFinishRef.current({
        trackId: spline.track.id,
        mode: cfg.mode,
        difficulty: settingsRef.current.difficulty,
        won: opts.won,
        busted: opts.busted,
        eliminated: opts.eliminated,
        position: playerPos,
        totalTimeSec: raceTimeSec,
        bestLapSec: Number.isFinite(player.bestLapSec) ? player.bestLapSec : raceTimeSec / Math.max(1, totalLaps),
        topSpeedKmh: playerTopSpeedKmh,
        nearMisses: playerNearMisses,
        overtakes: playerOvertakes,
        driftScore: Math.round(player.driftScore + player.currentDriftPoints),
        wantedEscaped: pursuitState.escapedCount,
        damagePct: player.damagePct,
        bossId: cfg.bossId,
        standings,
      });
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, isSoftwareGl ? 0.16 : 0.05);

      if (hiddenRef.current) {
        raceAudio.updateEngine(0, false, false);
        raceAudio.updateEnvironmentLoops({ active: false, driftingIntensity: 0, rainRate: 0, wantedLevel: 0, dt });
        if (isSoftwareGl) {
          frameId = window.setTimeout(tick, 120);
        } else {
          frameId = requestAnimationFrame(tick);
        }
        return;
      }

      fpsFrames += 1;
      fpsAccum += rawDt;
      if (fpsAccum >= 0.5) {
        currentFps = Math.max(1, Math.round(fpsFrames / fpsAccum));
        fpsFrames = 0;
        fpsAccum = 0;
      }

      const screenMode = screenStateRef.current;
      if (screenMode !== 'playing' && heldKeys.size > 0) {
        heldKeys.clear();
      }
      const curSettings = settingsRef.current;
      const cfg = configRef.current;
      const modeDef = GAME_MODES_CATALOG.find((m) => m.id === cfg.mode) ?? GAME_MODES_CATALOG[1];
      raceAudio.setSettings(curSettings.sfxEnabled, curSettings.engineAudioEnabled);

      const player = racers.find((r) => r.isPlayer) ?? racers[0];
      const totalLaps = modeDef.defaultLaps || spline.track.laps;
      const atmos = getAtmospherePreset(activeTimeOfDay, activeWeather);

      if (screenMode === 'title' || screenMode === 'gameover') {
        titleOrbitAngle += dt * 0.28;
        for (let i = 0; i < racers.length; i++) {
          const r = racers[i];
          const demoInput = computeAiInput(r, racers[0], spline, dt, traffic, hazards, curSettings.difficulty, spikeStrips);
          stepRacerPhysics(r, { ...demoInput, nitro: i === racers.length - 1 && Math.sin(titleOrbitAngle * 2) > 0.4 }, spline, dt, 0, totalLaps, {
            weather: activeWeather,
          });
        }
        stepTrafficAndCollisions(racers, traffic, boostPads, spline, dt, hazards, signals, repairZones, spikeStrips);

        if (player) {
          const dist = 11.5;
          _camTargetPos.set(
            player.x + Math.sin(titleOrbitAngle) * dist,
            4.4,
            player.z + Math.cos(titleOrbitAngle) * dist,
          );
          camera.position.lerp(_camTargetPos, 1 - Math.exp(-4 * dt));
          _camLookAtPos.set(player.x, 1.0, player.z);
          camera.lookAt(_camLookAtPos);
          camera.fov = THREE.MathUtils.damp(camera.fov, 60, 5, dt);
          camera.updateProjectionMatrix();
        }
        raceAudio.updateEngine(0, false, false);
        raceAudio.updateEnvironmentLoops({ active: false, driftingIntensity: 0, rainRate: 0, wantedLevel: 0, dt });
        if (player) {
          const pSpeed = Math.hypot(player.vx, player.vz);
          const flashNorm = rainSystem.update(
            dt,
            player.x,
            player.z,
            player.heading,
            pSpeed,
            atmos.rainRate,
            atmos.stormFlash,
            keyLight,
            baseKeyIntensity,
          );
          fogSystem.update(dt, player.x, player.z, player.heading, camera.rotation.y, atmos.fogRate);
          if (scene.fog instanceof THREE.FogExp2) {
            scene.fog.color.copy(_baseFogColor).lerp(_lightningFlashColor, flashNorm * 0.52);
          }
          if (scene.background instanceof THREE.Color) {
            scene.background.copy(_baseSkyColor).lerp(_lightningFlashColor, flashNorm * 0.42);
          }
        }
      } else if (screenMode === 'playing') {
        if (countdownTimer > 0) {
          countdownTimer -= Math.min(rawDt, isSoftwareGl ? 0.85 : 0.25);
          const cInt = Math.ceil(countdownTimer);
          if (cInt !== lastCountdownInt && cInt >= 1 && cInt <= 3) {
            lastCountdownInt = cInt;
            raceAudio.playCountdown(false);
          }
          if (countdownTimer <= 0) {
            raceAudio.playCountdown(true);
            lapBannerText = 'GO!';
            lapBannerTimer = 1.0;
          }
        } else {
          if (hitstopTimer > 0) {
            hitstopTimer = Math.max(0, hitstopTimer - dt);
          } else {
            raceTimeSec += dt;
            const playerInput = readPlayerInput();
            const playerCarSpec = getCarSpec(cfg.selectedCarId);

            if (pendingResetCar && player) {
              pendingResetCar = false;
              resetRacerToTrack(player, spline);
              lapBannerText = 'VEHICLE RESET';
              lapBannerTimer = 1.1;
            }

            const diffLevel: DifficultyLevel = cfg.mode === 'boss' && cfg.bossId
              ? (BOSSES_CATALOG.find((b) => b.id === cfg.bossId)?.difficulty ?? curSettings.difficulty)
              : curSettings.difficulty;

            for (let i = 0; i < racers.length; i++) {
              const r = racers[i];
              if (r.eliminated) continue;
              const input = r.isPlayer
                ? playerInput
                : computeAiInput(r, player, spline, dt, traffic, hazards, diffLevel, spikeStrips);
              const res = stepRacerPhysics(r, input, spline, dt, raceTimeSec, totalLaps, {
                weather: activeWeather,
                transmission: r.isPlayer ? curSettings.transmission : 'auto',
                absEnabled: curSettings.absEnabled,
                tcEnabled: curSettings.tcEnabled,
                steerSensitivity: curSettings.steerSensitivity,
                offroadGrip: r.isPlayer ? playerCarSpec.baseStats.offroadGrip : 0.65,
                slipstreamActive: r.isPlayer ? slipstreamActive : false,
              });

              if (r.isPlayer) {
                if (r.gear !== lastPlayerGear && r.gear > 0) {
                  lastPlayerGear = r.gear;
                  raceAudio.playGearShift();
                }
                if (res.wallHitIntensity > 0.22) {
                  cameraTrauma = Math.min(1, cameraTrauma + res.wallHitIntensity * 0.45);
                  raceAudio.playCollision(res.wallHitIntensity);
                  for (let k = 0; k < 10; k++) {
                    spawnParticle(r.x, 0.5, r.z, (Math.random() - 0.5) * 14, 2 + Math.random() * 6, (Math.random() - 0.5) * 14, 0.35, 0.7, 0xffb703);
                  }
                }
                if (res.bankedDrift >= 200) {
                  lapBannerText = `DRIFT +${res.bankedDrift}`;
                  lapBannerTimer = 1.2;
                }
                if (res.lapCompleted !== null && !res.finishedNow && cfg.mode !== 'freeroam') {
                  lapBannerText = `LAP ${r.lap} / ${totalLaps}`;
                  lapBannerTimer = 1.8;
                  raceAudio.playTone(720, 0.25, 'triangle', 0.06);
                }
                if (
                  res.finishedNow &&
                  !['elimination', 'checkpoint', 'drift', 'survival', 'police', 'freeroam'].includes(cfg.mode)
                ) {
                  const sorted = getSortedStandings(racers);
                  const pos = sorted.findIndex((x) => x.isPlayer) + 1;
                  const goldTarget = spline.track.lengthKm * 22;
                  const won = cfg.mode === 'timetrial' ? raceTimeSec <= goldTarget : pos === 1;
                  dispatchFinish({ won });
                }
              }
            }

            const prevSlipstream = slipstreamActive;
            const events = stepTrafficAndCollisions(
              racers,
              traffic,
              boostPads,
              spline,
              dt,
              hazards,
              signals,
              repairZones,
              spikeStrips,
            );
            slipstreamActive = events.playerSlipstream;
            if (events.trafficHornTriggered) raceAudio.playHorn();
            if (events.playerRepaired) {
              raceAudio.playRepair();
              lapBannerText = 'PIT REPAIRED + FULL NITRO';
              lapBannerTimer = 1.6;
            }
            if (events.playerHitSpikes) {
              cameraTrauma = Math.min(1, cameraTrauma + 0.65);
              raceAudio.playCollision(0.75);
              lapBannerText = 'SPIKE STRIP HIT! TIRE DAMAGE';
              lapBannerTimer = 1.6;
            }
            if (events.playerCollisionIntensity > 0.15) {
              hitstopTimer = 0.045;
              cameraTrauma = Math.min(1, cameraTrauma + events.playerCollisionIntensity * 0.75);
              raceAudio.playCollision(events.playerCollisionIntensity);
              for (let k = 0; k < 14; k++) {
                spawnParticle(player.x, 0.6, player.z, (Math.random() - 0.5) * 18, 3 + Math.random() * 7, (Math.random() - 0.5) * 18, 0.4, 0.9, 0xff2a85);
              }
            }
            if (events.playerNearMisses > 0) {
              playerNearMisses += events.playerNearMisses;
              lapBannerText = 'NEAR MISS! +NITRO';
              lapBannerTimer = 1.1;
              raceAudio.playTone(880, 0.14, 'sine', 0.05);
            }
            if (events.playerBoostPad) {
              lapBannerText = 'HYPER BOOST';
              lapBannerTimer = 0.9;
              raceAudio.playBoostPad();
            } else if (!prevSlipstream && slipstreamActive && !lapBannerText) {
              lapBannerText = 'SLIPSTREAM! +NITRO';
              lapBannerTimer = 1.0;
            }

            // Overtake detection
            const sortedNow = getSortedStandings(racers);
            const curPos = sortedNow.findIndex((x) => x.isPlayer) + 1;
            if (curPos < prevPlayerPos && raceTimeSec > 2.5) {
              playerOvertakes += prevPlayerPos - curPos;
              player.overtakesCount = playerOvertakes;
            }
            prevPlayerPos = curPos;

            // Police Pursuit Update
            const policeEvents = stepPolicePursuit(
              pursuitState,
              policeUnits,
              spikeStrips,
              player,
              spline,
              dt,
              {
                policeEnabled: modeDef.hasPolice,
                pursuitMode: cfg.mode === 'police',
                collisionIntensity: events.playerCollisionIntensity,
                nearMissDelta: events.playerNearMisses,
              },
            );
            if (policeEvents.policeImpactIntensity > 0.15) {
              cameraTrauma = Math.min(1, cameraTrauma + policeEvents.policeImpactIntensity * 0.6);
              raceAudio.playCollision(policeEvents.policeImpactIntensity);
            }
            if (policeEvents.bustedNow) {
              dispatchFinish({ won: false, busted: true });
            } else if (cfg.mode === 'police' && policeEvents.escapedNow) {
              dispatchFinish({ won: true });
            }

            // Mode-Specific Win/Loss Rules
            if (cfg.mode === 'drag' && player.totalProgressDist >= 1000) {
              dispatchFinish({ won: curPos === 1 });
            } else if (cfg.mode === 'elimination') {
              modeTimer -= dt;
              if (modeTimer <= 0) {
                modeTimer = 20;
                const alive = getSortedStandings(racers).filter((r) => !r.eliminated);
                if (alive.length > 1) {
                  const lastRacer = alive[alive.length - 1];
                  lastRacer.eliminated = true;
                  if (lastRacer.isPlayer) {
                    dispatchFinish({ won: false, eliminated: true });
                  } else {
                    lapBannerText = `${lastRacer.name} ELIMINATED!`;
                    lapBannerTimer = 1.6;
                    if (alive.length === 2) {
                      dispatchFinish({ won: true });
                    }
                  }
                }
              }
            } else if (cfg.mode === 'checkpoint') {
              modeTimer -= dt;
              const targetD = checkpointDists[checkpointIdx];
              const sCp = getSampleAtDistance(spline, targetD);
              const dCp = Math.hypot(player.x - sCp.x, player.z - sCp.z);
              if (dCp < spline.roadHalfWidth + 1.5) {
                checkpointIdx += 1;
                modeTimer = Math.min(45, modeTimer + 8.5);
                raceAudio.playTone(980, 0.18, 'triangle', 0.06);
                if (checkpointIdx >= CHECKPOINT_COUNT) {
                  dispatchFinish({ won: true });
                } else {
                  placeCheckpoint(checkpointIdx);
                  lapBannerText = `CHECKPOINT ${checkpointIdx}/${CHECKPOINT_COUNT} (+8.5s)`;
                  lapBannerTimer = 1.3;
                }
              } else if (modeTimer <= 0) {
                dispatchFinish({ won: false });
              }
            } else if (cfg.mode === 'drift') {
              modeTimer -= dt;
              if (modeTimer <= 0) {
                const totalDrift = player.driftScore + player.currentDriftPoints;
                dispatchFinish({ won: totalDrift >= 4500 });
              }
            } else if (cfg.mode === 'survival') {
              modeTimer -= dt;
              if (player.damagePct >= 100) {
                dispatchFinish({ won: false });
              } else if (modeTimer <= 0) {
                dispatchFinish({ won: true });
              }
            } else if (player.damagePct >= 100 && cfg.mode === 'police') {
              dispatchFinish({ won: false, busted: true });
            }
          }
        }

        // Player audio, smoke & dynamic camera
        if (player) {
          const speedMs = Math.hypot(player.vx, player.vz);
          const speedKmh = speedMs * 3.6;
          if (speedKmh > playerTopSpeedKmh) playerTopSpeedKmh = speedKmh;

          const speedRatio = speedMs / Math.max(1, player.stats.topSpeedMs);
          raceAudio.updateEngine(speedRatio, player.nitroActive, countdownTimer <= 0, player.rpmNorm);
          const driftInt =
            Math.abs(player.driftAngleDeg) > 10 && speedMs > 15
              ? Math.min(1, Math.abs(player.driftAngleDeg) / 38)
              : 0;
          raceAudio.updateEnvironmentLoops({
            active: countdownTimer <= 0,
            driftingIntensity: driftInt,
            rainRate: atmos.rainRate,
            wantedLevel: pursuitState.wantedLevel,
            dt,
          });

          if (player.nitroActive || player.padBoostTimer > 0) {
            const fx = Math.sin(player.heading);
            const fz = Math.cos(player.heading);
            spawnParticle(
              player.x - fx * 2.4 + (Math.random() - 0.5) * 0.5,
              0.32,
              player.z - fz * 2.4 + (Math.random() - 0.5) * 0.5,
              -fx * 12 + (Math.random() - 0.5) * 2,
              (Math.random() - 0.2) * 1.5,
              -fz * 12 + (Math.random() - 0.5) * 2,
              0.22,
              1.1,
              0x00e5ff,
            );
          }

          // Drift tire smoke, wet road spray & engine damage smoke
          if (driftInt > 0.35 && Math.random() < 0.65) {
            const fx = Math.sin(player.heading);
            const fz = Math.cos(player.heading);
            spawnParticle(player.x - fx * 1.6, 0.22, player.z - fz * 1.6, (Math.random() - 0.5) * 3, 1.2, (Math.random() - 0.5) * 3, 0.4, 1.3, 0xcbd5e1);
          }
          if (atmos.rainRate > 0.3 && speedMs > 18 && Math.random() < atmos.rainRate * 0.7) {
            const fx = Math.sin(player.heading);
            const fz = Math.cos(player.heading);
            const rx = -fz;
            const rz = fx;
            const side = Math.random() < 0.5 ? -0.82 : 0.82;
            spawnParticle(
              player.x - fx * 1.9 + rx * side,
              0.24,
              player.z - fz * 1.9 + rz * side,
              -fx * (speedMs * 0.16) + rx * side * 1.6,
              1.1 + Math.random() * 1.4,
              -fz * (speedMs * 0.16) + rz * side * 1.6,
              0.26,
              0.85,
              0x94a3b8,
            );
          }
          if (player.damagePct > 55 && Math.random() < 0.35) {
            const fx = Math.sin(player.heading);
            const fz = Math.cos(player.heading);
            spawnParticle(player.x + fx * 1.4, 0.72, player.z + fz * 1.4, (Math.random() - 0.5) * 2, 2.5, (Math.random() - 0.5) * 2, 0.5, 1.4, 0x334155);
          }

          const fx = Math.sin(player.heading);
          const fz = Math.cos(player.heading);
          const camMode = curSettings.cameraMode;
          const isPortrait = camera.aspect < 0.85;
          if (camMode === 'cinematic') {
            const orb = raceTimeSec * 0.55;
            _camTargetPos.set(player.x - fx * 7 + Math.sin(orb) * 4.5, 2.8, player.z - fz * 7 + Math.cos(orb) * 4.5);
          } else {
            const backDist = (camMode === 'far' ? 11.2 : camMode === 'hood' ? -0.4 : 7.8) + (isPortrait && camMode !== 'hood' ? 1.1 : 0);
            const camHeight = (camMode === 'far' ? 4.4 : camMode === 'hood' ? 1.48 : 3.2) + (isPortrait && camMode !== 'hood' ? 0.85 : 0);
            _camTargetPos.set(player.x - fx * backDist, camHeight, player.z - fz * backDist);
          }
          camera.position.lerp(_camTargetPos, 1 - Math.exp(-10 * dt));

          cameraTrauma = Math.max(0, cameraTrauma - 2.2 * dt);
          const shake = cameraTrauma * cameraTrauma;
          if (shake > 0.001) {
            camera.position.x += (Math.random() - 0.5) * shake * 0.8;
            camera.position.y += (Math.random() - 0.5) * shake * 0.5;
          }

          const lookAhead = camMode === 'hood' ? 24 : 11;
          const lookY = camMode === 'hood' ? 1.35 : isPortrait ? 0.55 : 1.25;
          _camLookAtPos.set(player.x + fx * lookAhead, lookY, player.z + fz * lookAhead);
          camera.lookAt(_camLookAtPos);

          const targetFov = 62 + Math.min(1.2, speedRatio) * 14 + (player.nitroActive ? 10 : 0);
          camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 7, dt);
          camera.updateProjectionMatrix();

          playerGlowLight.position.set(player.x, 1.3, player.z);
          keyLight.position.set(player.x + atmos.keyPos[0] * 0.7, atmos.keyPos[1], player.z + atmos.keyPos[2] * 0.7);
          keyLight.target.position.set(player.x, 0, player.z);
          keyLight.target.updateMatrixWorld();

          const flashNorm = rainSystem.update(
            dt,
            player.x,
            player.z,
            player.heading,
            speedMs,
            atmos.rainRate,
            atmos.stormFlash,
            keyLight,
            baseKeyIntensity,
          );
          fogSystem.update(dt, player.x, player.z, player.heading, camera.rotation.y, atmos.fogRate);
          if (scene.fog instanceof THREE.FogExp2) {
            scene.fog.color.copy(_baseFogColor).lerp(_lightningFlashColor, flashNorm * 0.55);
          }
          if (scene.background instanceof THREE.Color) {
            scene.background.copy(_baseSkyColor).lerp(_lightningFlashColor, flashNorm * 0.45);
          }
        }
      } else {
        raceAudio.updateEngine(0, false, false);
        raceAudio.updateEnvironmentLoops({ active: false, driftingIntensity: 0, rainRate: 0, wantedLevel: 0, dt });
      }

      // Sync environment animations
      cityHandle?.updateSignals(signals);
      cityHandle?.updatePedestrians(now * 0.001);
      if (checkpointMesh.visible) {
        checkpointMesh.rotation.z += dt * 1.5;
      }

      // Sync racers
      const pInputSnap = screenMode === 'playing' ? readPlayerInput() : null;
      for (let i = 0; i < racers.length; i++) {
        const r = racers[i];
        const rig = racerRigs[i];
        if (!rig) continue;
        rig.root.visible = !r.eliminated;
        rig.root.position.set(r.x, 0, r.z);
        rig.root.rotation.y = r.heading;
        rig.bodyPivot.rotation.z = r.bodyRoll;
        rig.bodyPivot.rotation.x = r.bodyPitch;
        for (const p of rig.frontWheelPivots) p.rotation.y = r.steerAngle;
        for (const w of rig.wheelMeshes) w.rotation.x = r.wheelSpin;

        const flamesOn = r.nitroActive || r.padBoostTimer > 0;
        const braking = r.isPlayer && Boolean(pInputSnap?.brake);
        const reversing = r.gear === 0;
        rig.updateVisualState({
          braking,
          reversing,
          nitroActive: flamesOn,
          damagePct: r.damagePct,
          frontLeftBroken: r.frontLeftBroken,
          frontRightBroken: r.frontRightBroken,
          timeSec: raceTimeSec,
        });
      }

      // Sync traffic & turn indicators
      const blinkOn = Math.sin(raceTimeSec * 9) > 0;
      for (let i = 0; i < traffic.length; i++) {
        const tv = traffic[i];
        const tm = trafficMeshes[i];
        if (!tm) continue;
        tm.group.position.set(tv.x, 0, tv.z);
        tm.group.rotation.y = tv.heading;
        tm.updateLights(tv.braking, tv.turnSignal, blinkOn, raceTimeSec);
      }

      // Sync police vehicles & helicopter & spike strips
      const activeCopIds = new Set(policeUnits.map((c) => c.id));
      for (const [id, pr] of policeRigs.entries()) {
        if (!activeCopIds.has(id)) {
          scene.remove(pr.root);
          pr.dispose();
          policeRigs.delete(id);
        }
      }
      for (const cop of policeUnits) {
        let pr = policeRigs.get(cop.id);
        if (!pr) {
          pr = buildPoliceVehicle(cop.tier, textures?.contactShadow, isSoftwareGl, textures?.carPbr);
          scene.add(pr.root);
          policeRigs.set(cop.id, pr);
        }
        pr.root.position.set(cop.x, 0, cop.z);
        pr.root.rotation.y = cop.heading;
        pr.updateSiren(cop.sirenPhase);
        for (const w of pr.wheelMeshes) {
          w.rotation.x += (cop.speedMs / 0.32) * dt;
        }
      }

      if (pursuitState.helicopterActive) {
        if (!helicopterRig) {
          helicopterRig = buildPoliceHelicopter();
          scene.add(helicopterRig.root);
        }
        const hHeading = player ? Math.atan2(player.x - pursuitState.helicopterX, player.z - pursuitState.helicopterZ) : 0;
        helicopterRig.update(dt, pursuitState.helicopterX, pursuitState.helicopterZ, hHeading);
      } else if (helicopterRig) {
        scene.remove(helicopterRig.root);
        helicopterRig.dispose();
        helicopterRig = null;
      }

      for (const sp of spikeStrips) {
        let sm = spikeMeshes.get(sp.id);
        if (!sm) {
          sm = buildSpikeStripMesh();
          sm.group.position.set(sp.x, 0, sp.z);
          sm.group.rotation.y = sp.heading;
          scene.add(sm.group);
          spikeMeshes.set(sp.id, sm);
        }
        sm.group.visible = !sp.triggered;
      }

      // Update pooled particles
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const p = particles[i];
        if (!p.active) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.active = false;
          _dummy.position.set(0, -100, 0);
          _dummy.scale.setScalar(0.001);
        } else {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          const s = (p.life / p.maxLife) * p.size;
          _dummy.position.set(p.x, p.y, p.z);
          _dummy.scale.setScalar(s);
          particleMesh.setColorAt(i, p.color);
        }
        _dummy.updateMatrix();
        particleMesh.setMatrixAt(i, _dummy.matrix);
      }
      particleMesh.instanceMatrix.needsUpdate = true;
      if (particleMesh.instanceColor) particleMesh.instanceColor.needsUpdate = true;

      if (lapBannerTimer > 0) {
        lapBannerTimer = Math.max(0, lapBannerTimer - dt);
        if (lapBannerTimer === 0) lapBannerText = null;
      }

      // Throttled HUD telemetry update (~15Hz)
      hudTimer += dt;
      if (screenMode === 'playing' && player && hudTimer >= 0.065) {
        hudTimer = 0;
        const speedKmh = Math.round(Math.hypot(player.vx, player.vz) * 3.6);
        const sorted = getSortedStandings(racers);
        const pos = sorted.findIndex((r) => r.isPlayer) + 1;

        const sAt = getSampleAtDistance(spline, player.lastAlongDist);
        const fx = Math.sin(player.heading);
        const fz = Math.cos(player.heading);
        const wrongWay = speedKmh > 18 && fx * sAt.tx + fz * sAt.tz < -0.35;
        const pNorm = normalizeToMinimap(spline, player.x, player.z);

        let objectiveLabel = modeDef.name.toUpperCase();
        let objectiveProgressText = modeDef.objectiveSummary;
        let modeTimerSec: number | undefined;
        if (cfg.mode === 'elimination') {
          objectiveLabel = `ELIMINATION IN ${Math.ceil(modeTimer)}S`;
          objectiveProgressText = `${racers.filter((r) => !r.eliminated).length}/${racers.length} ALIVE`;
          modeTimerSec = modeTimer;
        } else if (cfg.mode === 'checkpoint') {
          objectiveLabel = `CHECKPOINT ${checkpointIdx}/${CHECKPOINT_COUNT}`;
          objectiveProgressText = `${Math.max(0, modeTimer).toFixed(1)}S LEFT`;
          modeTimerSec = modeTimer;
        } else if (cfg.mode === 'drag') {
          const distM = Math.min(1000, Math.max(0, Math.round(player.totalProgressDist)));
          objectiveLabel = `DRAG STRIP ${distM}/1000M`;
          objectiveProgressText = `${Math.round((distM / 1000) * 100)}%`;
        } else if (cfg.mode === 'drift') {
          const totalDrift = Math.round(player.driftScore + player.currentDriftPoints);
          objectiveLabel = `DRIFT TARGET`;
          objectiveProgressText = `${totalDrift.toLocaleString()} / 4,500 PTS`;
          modeTimerSec = modeTimer;
        } else if (cfg.mode === 'survival') {
          objectiveLabel = `TRAFFIC SURVIVAL`;
          objectiveProgressText = `${Math.ceil(modeTimer)}S REMAINING`;
          modeTimerSec = modeTimer;
        } else if (cfg.mode === 'timetrial') {
          const gold = Math.round(spline.track.lengthKm * 22);
          objectiveLabel = `GOLD TARGET ${gold}S`;
          objectiveProgressText = `${raceTimeSec.toFixed(1)}S ELAPSED`;
        } else if (cfg.mode === 'police') {
          objectiveLabel = 'POLICE PURSUIT';
          objectiveProgressText = `HEAT ★${pursuitState.wantedLevel} · ${Math.round(pursuitState.escapeProgress * 100)}% ESC`;
        } else if (cfg.mode === 'freeroam') {
          objectiveLabel = `OPEN WORLD · ${sAt.zone.toUpperCase()}`;
          objectiveProgressText = 'FREE ROAM · PIT AT GAS STATIONS';
        }

        onTelemetryRef.current({
          mode: cfg.mode,
          difficulty: curSettings.difficulty,
          weather: activeWeather,
          timeOfDay: activeTimeOfDay,
          speedKmh,
          gear: player.gear,
          rpm: Math.round(player.rpm),
          rpmNorm: player.rpmNorm,
          nitro: Math.round((player.nitro / player.maxNitro) * 100),
          nitroActive: player.nitroActive || player.padBoostTimer > 0,
          absActive: player.absActive,
          tcActive: player.tcActive,
          handbrakeActive: player.handbrakeActive,
          damagePct: Math.round(player.damagePct),
          driftScore: Math.round(player.driftScore),
          currentDriftPoints: Math.round(player.currentDriftPoints),
          driftMultiplier: player.driftMultiplier,
          position: pos,
          totalRacers: racers.length,
          lap: player.lap,
          totalLaps,
          raceTimeSec,
          modeTimerSec,
          objectiveLabel,
          objectiveProgressText,
          bonusPopup: lapBannerText,
          countdownValue: countdownTimer > 0 ? Math.ceil(countdownTimer) : -1,
          wrongWay,
          nearMissCombo: playerNearMisses,
          overtakesCount: playerOvertakes,
          slipstreamActive,
          wantedLevel: pursuitState.wantedLevel,
          escapeProgress: pursuitState.escapeProgress,
          bustedProgress: pursuitState.bustedProgress,
          policeUnitsCount: policeUnits.length,
          helicopterActive: pursuitState.helicopterActive,
          policeCallout: pursuitState.calloutText,
          fps: currentFps,
          minimapPoints: spline.minimapPoints,
          playerNormPos: { x: pNorm.x, y: pNorm.y, heading: player.heading },
          rivalNormPositions: racers
            .filter((r) => !r.isPlayer && !r.eliminated)
            .map((r) => {
              const n = normalizeToMinimap(spline, r.x, r.z);
              return { x: n.x, y: n.y, color: r.color, isBoss: r.isBoss };
            }),
          policeNormPositions: policeUnits.map((c) => {
            const n = normalizeToMinimap(spline, c.x, c.z);
            return { x: n.x, y: n.y };
          }),
          repairNormPositions: repairZones.map((rz) => {
            const n = normalizeToMinimap(spline, rz.x, rz.z);
            return { x: n.x, y: n.y };
          }),
          lapBannerText,
        });
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      rebuildTriggerRef.current = null;
      atmosphereTriggerRef.current = null;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', clearInputs);
      window.removeEventListener('resize', handleResize);
      cleanupWorld();
      rainSystem.dispose();
      fogSystem.dispose();
      cpGeo.dispose();
      cpMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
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
      data-testid="race-canvas-container"
      className="fixed inset-0 z-0 overflow-hidden bg-[#05070e]"
    />
  );
};
