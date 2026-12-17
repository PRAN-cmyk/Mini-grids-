import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyRaceResult,
  claimAchievement,
  claimDailyReward,
  claimMission,
  computeCarStats,
  createInitialProgress,
  getRepairCost,
  getUpgradeCost,
  isTrackUnlocked,
  purchaseBodyKit,
  purchaseCar,
  purchaseShopBundle,
  purchaseUpgrade,
  repairCar,
  updateCarCustomization,
} from './progression';
import { BOSSES_CATALOG, CARS_CATALOG, TRACKS_CATALOG } from '../data/catalog';

test('catalog includes 20 unique cars across 8 categories and 5 circuits', () => {
  assert.equal(CARS_CATALOG.length, 20);
  const categories = new Set(CARS_CATALOG.map((c) => c.category));
  assert.equal(categories.size, 8);
  assert.equal(TRACKS_CATALOG.length, 5);
  assert.equal(BOSSES_CATALOG.length, 10);
});

test('computeCarStats scales with 8 upgrades, tire compounds, spoilers, and damage', () => {
  const car = CARS_CATALOG[0];
  const base = computeCarStats(car, { engine: 0, turbo: 0, transmission: 0, suspension: 0, brakes: 0, tires: 0, nitro: 0, aero: 0 });
  const upgraded = computeCarStats(
    car,
    { engine: 5, turbo: 5, transmission: 5, suspension: 5, brakes: 5, tires: 5, nitro: 5, aero: 5 },
    { tireCompound: 'slick', spoiler: 'gt_wing' },
    0,
  );
  const damaged = computeCarStats(car, {}, { tireCompound: 'street', spoiler: 'stock' }, 80);

  assert.ok(upgraded.topSpeedKmh > base.topSpeedKmh);
  assert.ok(upgraded.accelerationMs2 > base.accelerationMs2);
  assert.ok(upgraded.nitroMultiplier > base.nitroMultiplier);
  assert.ok(upgraded.lateralGrip > base.lateralGrip);
  assert.ok(upgraded.brakingPower > base.brakingPower);
  assert.ok(damaged.topSpeedKmh < base.topSpeedKmh);
});

test('purchaseCar, purchaseUpgrade, customization, bodyKit, and repairCar persist state', () => {
  let state = createInitialProgress();
  state.coins = 50000;
  state.diamonds = 100;

  const targetCar = CARS_CATALOG[1];
  const afterBuy = purchaseCar(state, targetCar.id);
  assert.ok(afterBuy);
  assert.ok(afterBuy.ownedCarIds.includes(targetCar.id));
  assert.equal(afterBuy.selectedCarId, targetCar.id);

  const cost = getUpgradeCost(targetCar, 'turbo', 0);
  const afterUpgrade = purchaseUpgrade(afterBuy, targetCar.id, 'turbo');
  assert.ok(afterUpgrade);
  assert.equal(afterUpgrade.carUpgrades[targetCar.id].turbo, 1);
  assert.equal(afterUpgrade.coins, afterBuy.coins - cost);

  const custom = updateCarCustomization(afterUpgrade, targetCar.id, {
    paintFinish: 'pearlescent',
    spoiler: 'gt_wing',
    rimStyle: 'deep_5',
    decal: 'cyber_hex',
  });
  assert.equal(custom.carCustomizations[targetCar.id].paintFinish, 'pearlescent');
  assert.equal(custom.carCustomizations[targetCar.id].spoiler, 'gt_wing');

  const blockedKit = purchaseBodyKit(custom, CARS_CATALOG[10].id, 'widebody');
  assert.equal(blockedKit, null);

  const kitted = purchaseBodyKit(custom, targetCar.id, 'widebody');
  assert.ok(kitted);
  assert.equal(kitted.carCustomizations[targetCar.id].bodyKit, 'widebody');

  const stockAgain = updateCarCustomization(kitted, targetCar.id, { bodyKit: 'stock' });
  const reequipped = purchaseBodyKit(stockAgain, targetCar.id, 'widebody');
  assert.ok(reequipped);
  assert.equal(reequipped.coins, stockAgain.coins);
  assert.equal(reequipped.carCustomizations[targetCar.id].bodyKit, 'widebody');

  const damagedState = { ...kitted, carDamage: { ...kitted.carDamage, [targetCar.id]: 60 } };
  const repairCost = getRepairCost(targetCar, 60);
  const repaired = repairCar(damagedState, targetCar.id);
  assert.ok(repaired);
  assert.equal(repaired.carDamage[targetCar.id], 0);
  assert.equal(repaired.coins, damagedState.coins - repairCost);
});

test('claimDailyReward grants once per day and blocks duplicate claim on same day', () => {
  const state = createInitialProgress();
  const claimed = claimDailyReward(state, '2026-12-01');
  assert.ok(claimed);
  assert.ok(claimed.coins > state.coins);
  assert.ok(claimed.diamonds > state.diamonds);

  const duplicate = claimDailyReward(claimed, '2026-12-01');
  assert.equal(duplicate, null);
});

test('purchaseShopBundle exchanges currencies accurately', () => {
  const state = createInitialProgress();
  const after = purchaseShopBundle(state, 'credit-crate');
  assert.ok(after);
  assert.equal(after.diamonds, state.diamonds - 10);
  assert.equal(after.coins, state.coins + 2800);
});

test('applyRaceResult awards XP/rewards, updates missions, unlocks tracks & boss #10 car', () => {
  const state = createInitialProgress();
  const { nextProgress: firstRun, summary } = applyRaceResult(state, {
    trackId: TRACKS_CATALOG[0].id,
    mode: 'boss',
    bossId: BOSSES_CATALOG[9].id, // Kai Zero unlocks nova-valkyrie
    won: true,
    position: 1,
    totalTimeSec: 52.4,
    bestLapSec: 25.1,
    topSpeedKmh: 335,
    nearMisses: 5,
    overtakes: 3,
    driftScore: 3200,
    wantedEscaped: 1,
    damagePct: 8,
    standings: [],
  });

  assert.equal(summary.position, 1);
  assert.ok(summary.cleanRaceBonus);
  assert.ok(summary.bossDefeatedName?.includes('Kai Zero'));
  assert.ok(firstRun.ownedCarIds.includes('nova-valkyrie'));
  assert.ok(firstRun.defeatedBossIds.includes(BOSSES_CATALOG[9].id));
  assert.equal(firstRun.stats.wins, 1);

  const achClaimed = claimAchievement(firstRun, 'first-ignition');
  assert.ok(achClaimed);
  assert.ok(achClaimed.claimedAchievements.includes('first-ignition'));

  // Run a second event to complete daily-sprint (2 races) & unlock Track 4 (2 races)
  const { nextProgress: secondRun } = applyRaceResult(achClaimed, {
    trackId: TRACKS_CATALOG[0].id,
    position: 2,
    totalTimeSec: 54.0,
    bestLapSec: 26.0,
    topSpeedKmh: 290,
    nearMisses: 2,
    standings: [],
  });

  const missionClaimed = claimMission(secondRun, 'daily-sprint');
  assert.ok(missionClaimed);
  assert.ok(missionClaimed.claimedMissions.includes('daily-sprint'));

  const lockedTrack = TRACKS_CATALOG[3];
  assert.equal(isTrackUnlocked(state, lockedTrack), false);
  assert.equal(isTrackUnlocked(missionClaimed, lockedTrack), true);
});
