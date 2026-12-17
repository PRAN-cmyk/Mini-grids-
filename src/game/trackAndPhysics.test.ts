import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTrackSpline, normalizeToMinimap, projectOntoTrack } from './trackMath';
import {
  computeAiInput,
  createBoostPads,
  createInitialPursuitState,
  createInitialTraffic,
  createRepairZones,
  createRoadHazards,
  createTrafficSignals,
  getWeatherGripMultiplier,
  PoliceUnitState,
  resetRacerToTrack,
  spawnRacerAtGrid,
  SpikeStripState,
  stepPolicePursuit,
  stepRacerPhysics,
  stepTrafficAndCollisions,
} from './physics';
import { computeCarStats } from './progression';
import { CARS_CATALOG, TRACKS_CATALOG } from '../data/catalog';

test('buildTrackSpline produces valid closed loops with district zones and minimap coordinates', () => {
  for (const track of TRACKS_CATALOG) {
    const spline = buildTrackSpline(track);
    assert.ok(spline.totalLength > 1800, `Expected > 1800m circuit, got ${spline.totalLength}`);
    assert.equal(spline.samples.length, 720);
    assert.ok(spline.samples.every((s) => Boolean(s.zone)));
    for (const pt of spline.minimapPoints) {
      assert.ok(pt.x >= -0.01 && pt.x <= 1.01);
      assert.ok(pt.y >= -0.01 && pt.y <= 1.01);
    }
    const norm = normalizeToMinimap(spline, spline.samples[0].x, spline.samples[0].z);
    assert.ok(norm.x >= 0 && norm.x <= 1);
    assert.ok(norm.y >= 0 && norm.y <= 1);
  }
});

test('player car accelerates, shifts gears, drifts with handbrake, and handles weather grip', () => {
  const spline = buildTrackSpline(TRACKS_CATALOG[0]);
  const stats = computeCarStats(CARS_CATALOG[0], {});
  const player = spawnRacerAtGrid(
    {
      id: 'player',
      name: 'PLAYER',
      carName: CARS_CATALOG[0].name,
      color: '#00e5ff',
      isPlayer: true,
      gridSlot: 3,
      stats,
    },
    spline,
  );

  assert.ok(getWeatherGripMultiplier('storm') < getWeatherGripMultiplier('clear'));

  // Idle check: survives first 2 seconds with no input without drifting off-track
  for (let i = 0; i < 120; i++) {
    stepRacerPhysics(
      player,
      { accelerate: false, brake: false, steerLeft: false, steerRight: false, nitro: false },
      spline,
      1 / 60,
      i / 60,
      2,
    );
  }
  const idleProj = projectOntoTrack(spline, player.x, player.z, player.sampleIndex);
  assert.ok(Math.abs(idleProj.lateralOffset) < spline.roadHalfWidth);

  // Accelerate + nitro for 3 seconds
  for (let i = 0; i < 180; i++) {
    stepRacerPhysics(
      player,
      { accelerate: true, brake: false, steerLeft: false, steerRight: false, nitro: true },
      spline,
      1 / 60,
      2 + i / 60,
      2,
    );
  }
  const speedKmh = Math.hypot(player.vx, player.vz) * 3.6;
  assert.ok(speedKmh > 120, `Expected speed > 120 km/h, got ${speedKmh}`);
  assert.ok(player.gear >= 2, 'Automatic transmission should shift up under speed');
  assert.ok(player.nitro < player.maxNitro, 'Nitro should deplete while boosting');

  // Handbrake drift builds drift points
  for (let i = 0; i < 40; i++) {
    stepRacerPhysics(
      player,
      { accelerate: true, brake: false, steerLeft: true, steerRight: false, nitro: false, handbrake: true },
      spline,
      1 / 60,
      5 + i / 60,
      2,
    );
  }
  assert.ok(player.currentDriftPoints > 0 || player.driftScore > 0, 'Handbrake cornering should accumulate drift points');

  // Reset places car back on track centerline
  resetRacerToTrack(player, spline);
  const resetProj = projectOntoTrack(spline, player.x, player.z, player.sampleIndex);
  assert.ok(Math.abs(resetProj.lateralOffset) < 1.0);
});

test('AI rivals, 7-kind traffic, traffic signals, repair zones, and 5-star police pursuit run cleanly', () => {
  const spline = buildTrackSpline(TRACKS_CATALOG[0]);
  const stats = computeCarStats(CARS_CATALOG[4], { engine: 2, turbo: 2 });
  const player = spawnRacerAtGrid(
    { id: 'p', name: 'P', carName: 'C', color: '#00e5ff', isPlayer: true, gridSlot: 3, stats, initialDamagePct: 35 },
    spline,
  );
  const ai = spawnRacerAtGrid(
    { id: 'a', name: 'A', carName: 'C', color: '#ff2a85', isPlayer: false, gridSlot: 0, stats },
    spline,
  );
  const traffic = createInitialTraffic(spline, 21);
  const kinds = new Set(traffic.map((t) => t.kind));
  assert.equal(kinds.size, 7);

  const pads = createBoostPads(spline, 10);
  const hazards = createRoadHazards(spline, 8);
  const signals = createTrafficSignals(spline, 4);
  const repairZones = createRepairZones(spline, 3);
  const pursuit = createInitialPursuitState(2);
  const policeUnits: PoliceUnitState[] = [];
  const spikeStrips: SpikeStripState[] = [];

  assert.equal(signals.length, 4);
  assert.equal(repairZones.length, 3);

  for (let i = 0; i < 150; i++) {
    const aiInput = computeAiInput(ai, player, spline, 1 / 60, traffic, hazards, 'HARD', spikeStrips);
    stepRacerPhysics(ai, aiInput, spline, 1 / 60, i / 60, 2);
    stepRacerPhysics(
      player,
      { accelerate: true, brake: false, steerLeft: false, steerRight: false, nitro: false },
      spline,
      1 / 60,
      i / 60,
      2,
    );
    stepTrafficAndCollisions([player, ai], traffic, pads, spline, 1 / 60, hazards, signals, repairZones, spikeStrips);
    stepPolicePursuit(pursuit, policeUnits, spikeStrips, player, spline, 1 / 60, {
      policeEnabled: true,
      pursuitMode: true,
      collisionIntensity: 0,
      nearMissDelta: 0,
    });
  }

  assert.ok(Number.isFinite(ai.x) && Number.isFinite(ai.z));
  assert.ok(Math.hypot(ai.vx, ai.vz) > 10, 'AI car should be driving forward');
  assert.ok(policeUnits.length >= 2, 'Police pursuit should dispatch pursuit cruisers');
  assert.ok(policeUnits.every((c) => Number.isFinite(c.x) && Number.isFinite(c.z)));
});
