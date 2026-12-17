import {
  ACHIEVEMENTS_CATALOG,
  BODY_KIT_OPTIONS,
  BOSSES_CATALOG,
  CARS_CATALOG,
  DAILY_REWARDS_CATALOG,
  DIFFICULTY_CONFIG,
  GAME_MODES_CATALOG,
  INITIAL_LEADERBOARD,
  MISSIONS_CATALOG,
  SHOP_BUNDLES,
  SPONSORS_CATALOG,
  TRACKS_CATALOG,
} from '../data/catalog';
import {
  AchievementDef,
  BodyKitStyle,
  CarCustomization,
  CarSpec,
  CarUpgrades,
  ComputedCarStats,
  DifficultyLevel,
  GameModeId,
  MissionDef,
  PlayerProgress,
  RaceResultSummary,
  RaceStanding,
  TrackDefinition,
  UpgradeKey,
} from '../types/game';

export const STORAGE_KEY = 'neon_circuit_city_rivals_v2';
export const MAX_UPGRADE_LEVEL = 5;

export function createDefaultUpgrades(): CarUpgrades {
  return {
    engine: 0,
    turbo: 0,
    transmission: 0,
    suspension: 0,
    brakes: 0,
    tires: 0,
    nitro: 0,
    aero: 0,
  };
}

export function createDefaultCustomization(car: CarSpec): CarCustomization {
  return {
    paintHex: car.defaultColor,
    paintFinish: 'metallic',
    bodyKit: 'stock',
    spoiler: car.category === 'RACING' || car.category === 'HYPER' ? 'gt_wing' : 'stock',
    rimStyle: 'split_y',
    tireCompound: car.category === 'OFFROAD' ? 'allterrain' : car.category === 'RACING' ? 'slick' : 'street',
    underglowHex: car.accentColor,
    windowTint: 0.45,
    decal: car.category === 'RACING' ? 'racing_stripe' : 'none',
    exhaustStyle: car.tier === 'HYPER' ? 'titanium' : 'dual',
    interiorColor: '#b47b4e',
  };
}

export function createInitialProgress(): PlayerProgress {
  const defaultCar = CARS_CATALOG[0];
  return {
    driverName: 'ACE_RACER',
    level: 1,
    xp: 0,
    coins: 3600,
    diamonds: 24,
    selectedCarId: defaultCar.id,
    ownedCarIds: [defaultCar.id],
    carColors: { [defaultCar.id]: defaultCar.defaultColor },
    carUpgrades: { [defaultCar.id]: createDefaultUpgrades() },
    carCustomizations: { [defaultCar.id]: createDefaultCustomization(defaultCar) },
    ownedBodyKits: { [defaultCar.id]: ['stock'] },
    carDamage: { [defaultCar.id]: 0 },
    activeSponsorId: SPONSORS_CATALOG[0].id,
    claimedDailyDays: [],
    lastDailyClaimDate: null,
    claimedAchievements: [],
    claimedMissions: [],
    missionStats: {
      races: 0,
      wins: 0,
      nearMisses: 0,
      driftScore: 0,
      policeEscapes: 0,
      overtakes: 0,
    },
    defeatedBossIds: [],
    careerStage: 1,
    championshipRound: 1,
    championshipPoints: 0,
    stats: {
      racesCompleted: 0,
      wins: 0,
      totalUpgrades: 0,
      bestTopSpeedKmh: 0,
      totalNearMisses: 0,
      totalScore: 0,
      bestDriftScore: 0,
      policeEscapes: 0,
      overtakes: 0,
    },
    bestTimesByTrack: {},
    leaderboard: [...INITIAL_LEADERBOARD],
    settings: {
      sfxEnabled: true,
      engineAudioEnabled: true,
      cameraMode: 'chase',
      touchControlsMode: 'auto',
      touchLayout: 'split',
      steerSensitivity: 1.0,
      graphicsQuality: 'high',
      transmission: 'auto',
      absEnabled: true,
      tcEnabled: true,
      weather: 'clear',
      timeOfDay: 'night',
      difficulty: 'NORMAL',
    },
  };
}

export function loadProgress(): PlayerProgress {
  if (typeof window === 'undefined') return createInitialProgress();
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem('neon_circuit_city_rivals_v1');
    if (!raw) return createInitialProgress();
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    const defaults = createInitialProgress();

    const normalizedUpgrades: Record<string, CarUpgrades> = {};
    if (parsed.carUpgrades) {
      for (const [k, u] of Object.entries(parsed.carUpgrades)) {
        normalizedUpgrades[k] = { ...createDefaultUpgrades(), ...(u ?? {}) };
      }
    }

    const normalizedCustomizations: Record<string, CarCustomization> = {
      ...defaults.carCustomizations,
    };
    if (parsed.carCustomizations) {
      for (const [k, c] of Object.entries(parsed.carCustomizations)) {
        const spec = getCarSpec(k);
        normalizedCustomizations[k] = { ...createDefaultCustomization(spec), ...(c ?? {}) };
      }
    }

    return {
      ...defaults,
      ...parsed,
      stats: { ...defaults.stats, ...(parsed.stats ?? {}) },
      missionStats: { ...defaults.missionStats, ...(parsed.missionStats ?? {}) },
      settings: { ...defaults.settings, ...(parsed.settings ?? {}) },
      carColors: { ...defaults.carColors, ...(parsed.carColors ?? {}) },
      carUpgrades: Object.keys(normalizedUpgrades).length > 0 ? normalizedUpgrades : defaults.carUpgrades,
      carCustomizations: normalizedCustomizations,
      ownedBodyKits: { ...defaults.ownedBodyKits, ...(parsed.ownedBodyKits ?? {}) },
      carDamage: { ...defaults.carDamage, ...(parsed.carDamage ?? {}) },
      ownedCarIds:
        Array.isArray(parsed.ownedCarIds) && parsed.ownedCarIds.length > 0
          ? parsed.ownedCarIds
          : defaults.ownedCarIds,
      defeatedBossIds: Array.isArray(parsed.defeatedBossIds) ? parsed.defeatedBossIds : [],
      claimedMissions: Array.isArray(parsed.claimedMissions) ? parsed.claimedMissions : [],
      leaderboard:
        Array.isArray(parsed.leaderboard) && parsed.leaderboard.length > 0
          ? parsed.leaderboard
          : defaults.leaderboard,
    };
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(progress: PlayerProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota issues
  }
}

export function getCarSpec(carId: string): CarSpec {
  return CARS_CATALOG.find((c) => c.id === carId) ?? CARS_CATALOG[0];
}

export function getCarUpgrades(progress: PlayerProgress, carId: string): CarUpgrades {
  return { ...createDefaultUpgrades(), ...(progress.carUpgrades[carId] ?? {}) };
}

export function getCarColor(progress: PlayerProgress, carId: string): string {
  return progress.carCustomizations?.[carId]?.paintHex ?? progress.carColors[carId] ?? getCarSpec(carId).defaultColor;
}

export function getCarCustomization(progress: PlayerProgress, carId: string): CarCustomization {
  const spec = getCarSpec(carId);
  const base = createDefaultCustomization(spec);
  const saved = progress.carCustomizations?.[carId];
  const color = progress.carColors[carId] ?? saved?.paintHex ?? spec.defaultColor;
  return { ...base, ...(saved ?? {}), paintHex: color };
}

export function getCarDamagePct(progress: PlayerProgress, carId: string): number {
  return Math.max(0, Math.min(100, progress.carDamage?.[carId] ?? 0));
}

export function computeCarStats(
  car: CarSpec,
  upgradesInput: Partial<CarUpgrades>,
  customization?: Partial<CarCustomization>,
  damagePct = 0,
): ComputedCarStats {
  const upgrades = { ...createDefaultUpgrades(), ...upgradesInput };

  // Compound tire & spoiler modifiers
  const tireGripMult =
    customization?.tireCompound === 'slick'
      ? 1.14
      : customization?.tireCompound === 'sport'
        ? 1.07
        : customization?.tireCompound === 'allterrain'
          ? 1.02
          : 1.0;

  const spoilerGripBonus =
    customization?.spoiler === 'gt_wing' ? 0.14 : customization?.spoiler === 'lip' ? 0.06 : 0;

  // Damage mechanical degradation (up to -16% speed/accel/grip when wrecked)
  const clampedDmg = Math.max(0, Math.min(100, damagePct));
  const healthFactor = 1 - (clampedDmg / 100) * 0.16;

  const topSpeedKmh = Math.round(
    (car.baseStats.topSpeedKmh + upgrades.engine * 6 + upgrades.turbo * 7 + upgrades.transmission * 4) *
      healthFactor,
  );
  const topSpeedMs = topSpeedKmh / 3.6;

  const awdLaunchBonus = car.drivetrain === 'AWD' ? 1.06 : 1.0;
  const accelerationMs2 =
    (car.baseStats.acceleration + upgrades.engine * 2.1 + upgrades.turbo * 2.4 + upgrades.transmission * 1.2) *
    awdLaunchBonus *
    healthFactor;

  const handlingRating = Math.min(
    10,
    car.baseStats.handling + upgrades.suspension * 0.22 + upgrades.tires * 0.25 + upgrades.aero * 0.18,
  );

  const brakingPower = 42 + car.baseStats.braking * 2.4 + upgrades.brakes * 4.0 + upgrades.tires * 1.8;
  const nitroLevel = car.baseStats.nitroPower + upgrades.nitro * 0.6;
  const nitroMultiplier = 1.28 + nitroLevel * 0.024;
  const nitroCapacity = 100 + upgrades.nitro * 15;
  const nitroRechargeRate = 8.5 + upgrades.nitro * 1.35;

  const steerRate = 1.84 + handlingRating * 0.12;
  const lateralGrip =
    (6.4 + handlingRating * 0.72) * tireGripMult * (1 + spoilerGripBonus) * healthFactor;

  const downforceFactor = 0.0024 + upgrades.aero * 0.0006 + spoilerGripBonus * 0.0045;
  const driftControl = car.category === 'DRIFT' ? 1.24 : 1.0 + upgrades.suspension * 0.04;
  const gearShiftSpeed = 1 + upgrades.transmission * 0.08;
  const suspensionStiffness = 1 + upgrades.suspension * 0.12;

  return {
    topSpeedKmh,
    topSpeedMs,
    accelerationMs2,
    handlingRating,
    brakingPower,
    nitroMultiplier,
    nitroCapacity,
    nitroRechargeRate,
    steerRate,
    lateralGrip,
    downforceFactor,
    driftControl,
    gearShiftSpeed,
    suspensionStiffness,
    massKg: car.massKg,
    damagePct: clampedDmg,
  };
}

export function getUpgradeCost(car: CarSpec, key: UpgradeKey, currentLevel: number): number {
  if (currentLevel >= MAX_UPGRADE_LEVEL) return 0;
  const tierMult =
    car.tier === 'STREET' ? 1 : car.tier === 'SPORT' ? 1.45 : car.tier === 'SUPER' ? 1.9 : 2.5;
  const keyMult = key === 'engine' || key === 'turbo' ? 1.15 : key === 'transmission' ? 1.08 : 1.0;
  return Math.round((420 + currentLevel * 520) * tierMult * keyMult);
}

export function getRepairCost(car: CarSpec, damagePct: number): number {
  if (damagePct <= 0) return 0;
  const tierMult =
    car.tier === 'STREET' ? 1 : car.tier === 'SPORT' ? 1.35 : car.tier === 'SUPER' ? 1.7 : 2.2;
  return Math.max(80, Math.round(damagePct * 6.5 * tierMult));
}

export function repairCar(progress: PlayerProgress, carId: string): PlayerProgress | null {
  const dmg = getCarDamagePct(progress, carId);
  if (dmg <= 0) return null;
  const car = getCarSpec(carId);
  const cost = getRepairCost(car, dmg);
  if (progress.coins < cost) return null;
  return {
    ...progress,
    coins: progress.coins - cost,
    carDamage: { ...progress.carDamage, [carId]: 0 },
  };
}

export function isTrackUnlocked(progress: PlayerProgress, track: TrackDefinition): boolean {
  if (!track.unlockRequirementRaces) return true;
  return progress.stats.racesCompleted >= track.unlockRequirementRaces;
}

export function xpRequiredForLevel(level: number): number {
  return 250 + (level - 1) * 180;
}

export function addXpAndComputeLevel(
  currentLevel: number,
  currentXp: number,
  xpGain: number,
): { level: number; xp: number; leveledUp: boolean } {
  let level = currentLevel;
  let xp = currentXp + xpGain;
  let leveledUp = false;
  while (xp >= xpRequiredForLevel(level)) {
    xp -= xpRequiredForLevel(level);
    level += 1;
    leveledUp = true;
  }
  return { level, xp, leveledUp };
}

export function purchaseCar(progress: PlayerProgress, carId: string): PlayerProgress | null {
  if (progress.ownedCarIds.includes(carId)) return null;
  const car = getCarSpec(carId);
  if (progress.coins < car.priceCoins || progress.diamonds < car.priceDiamonds) {
    return null;
  }
  return {
    ...progress,
    coins: progress.coins - car.priceCoins,
    diamonds: progress.diamonds - car.priceDiamonds,
    ownedCarIds: [...progress.ownedCarIds, carId],
    selectedCarId: carId,
    carColors: { ...progress.carColors, [carId]: car.defaultColor },
    carUpgrades: { ...progress.carUpgrades, [carId]: createDefaultUpgrades() },
    carCustomizations: { ...progress.carCustomizations, [carId]: createDefaultCustomization(car) },
    ownedBodyKits: { ...progress.ownedBodyKits, [carId]: ['stock'] },
    carDamage: { ...progress.carDamage, [carId]: 0 },
  };
}

export function purchaseUpgrade(
  progress: PlayerProgress,
  carId: string,
  key: UpgradeKey,
): PlayerProgress | null {
  if (!progress.ownedCarIds.includes(carId)) return null;
  const car = getCarSpec(carId);
  const upgrades = getCarUpgrades(progress, carId);
  const level = upgrades[key];
  if (level >= MAX_UPGRADE_LEVEL) return null;
  const cost = getUpgradeCost(car, key, level);
  if (progress.coins < cost) return null;

  return {
    ...progress,
    coins: progress.coins - cost,
    carUpgrades: {
      ...progress.carUpgrades,
      [carId]: { ...upgrades, [key]: level + 1 },
    },
    stats: {
      ...progress.stats,
      totalUpgrades: progress.stats.totalUpgrades + 1,
    },
  };
}

export function updateCarCustomization(
  progress: PlayerProgress,
  carId: string,
  patch: Partial<CarCustomization>,
): PlayerProgress {
  const prev = getCarCustomization(progress, carId);
  const next = { ...prev, ...patch };
  return {
    ...progress,
    carColors: patch.paintHex ? { ...progress.carColors, [carId]: patch.paintHex } : progress.carColors,
    carCustomizations: {
      ...progress.carCustomizations,
      [carId]: next,
    },
  };
}

export function purchaseBodyKit(
  progress: PlayerProgress,
  carId: string,
  bodyKit: BodyKitStyle,
): PlayerProgress | null {
  if (!progress.ownedCarIds.includes(carId)) return null;
  const opt = BODY_KIT_OPTIONS.find((b) => b.id === bodyKit);
  if (!opt) return null;
  const prev = getCarCustomization(progress, carId);
  if (prev.bodyKit === bodyKit) return null;

  const unlockedList = progress.ownedBodyKits?.[carId] ?? ['stock'];
  const alreadyUnlocked = unlockedList.includes(bodyKit) || opt.costCoins === 0;
  const cost = alreadyUnlocked ? 0 : opt.costCoins;
  if (progress.coins < cost) return null;

  return {
    ...progress,
    coins: progress.coins - cost,
    ownedBodyKits: {
      ...progress.ownedBodyKits,
      [carId]: alreadyUnlocked ? unlockedList : [...unlockedList, bodyKit],
    },
    carCustomizations: {
      ...progress.carCustomizations,
      [carId]: { ...prev, bodyKit },
    },
  };
}

export function purchaseShopBundle(progress: PlayerProgress, bundleId: string): PlayerProgress | null {
  const bundle = SHOP_BUNDLES.find((b) => b.id === bundleId);
  if (!bundle) return null;
  if (bundle.costType === 'diamonds' && progress.diamonds < bundle.cost) return null;
  if (bundle.costType === 'coins' && progress.coins < bundle.cost) return null;

  return {
    ...progress,
    coins:
      progress.coins - (bundle.costType === 'coins' ? bundle.cost : 0) + bundle.grantCoins,
    diamonds:
      progress.diamonds - (bundle.costType === 'diamonds' ? bundle.cost : 0) + bundle.grantDiamonds,
  };
}

export function getNextClaimableDailyDay(progress: PlayerProgress, todayIso: string): number | null {
  if (progress.lastDailyClaimDate === todayIso) return null;
  const nextDay = progress.claimedDailyDays.length + 1;
  if (nextDay > DAILY_REWARDS_CATALOG.length) return 1;
  return nextDay;
}

export function claimDailyReward(progress: PlayerProgress, todayIso: string): PlayerProgress | null {
  const day = getNextClaimableDailyDay(progress, todayIso);
  if (day === null) return null;
  const def = DAILY_REWARDS_CATALOG.find((d) => d.day === day);
  if (!def) return null;
  const nextClaimed =
    progress.claimedDailyDays.length >= DAILY_REWARDS_CATALOG.length
      ? [day]
      : [...progress.claimedDailyDays, day];

  return {
    ...progress,
    coins: progress.coins + def.coins,
    diamonds: progress.diamonds + def.diamonds,
    claimedDailyDays: nextClaimed,
    lastDailyClaimDate: todayIso,
  };
}

export function getAchievementCurrentValue(progress: PlayerProgress, def: AchievementDef): number {
  switch (def.metric) {
    case 'races':
      return progress.stats.racesCompleted;
    case 'wins':
      return progress.stats.wins;
    case 'carsOwned':
      return progress.ownedCarIds.length;
    case 'upgrades':
      return progress.stats.totalUpgrades;
    case 'topSpeed':
      return Math.round(progress.stats.bestTopSpeedKmh);
    case 'nearMisses':
      return progress.stats.totalNearMisses;
    case 'bossesDefeated':
      return progress.defeatedBossIds.length;
    case 'policeEscapes':
      return progress.stats.policeEscapes;
    case 'driftScore':
      return progress.stats.bestDriftScore;
  }
}

export function claimAchievement(progress: PlayerProgress, achievementId: string): PlayerProgress | null {
  if (progress.claimedAchievements.includes(achievementId)) return null;
  const def = ACHIEVEMENTS_CATALOG.find((a) => a.id === achievementId);
  if (!def) return null;
  if (getAchievementCurrentValue(progress, def) < def.target) return null;
  return {
    ...progress,
    coins: progress.coins + def.rewardCoins,
    diamonds: progress.diamonds + def.rewardDiamonds,
    claimedAchievements: [...progress.claimedAchievements, achievementId],
  };
}

export function getMissionCurrentValue(progress: PlayerProgress, def: MissionDef): number {
  switch (def.metric) {
    case 'races':
      return progress.missionStats.races;
    case 'wins':
      return progress.missionStats.wins;
    case 'nearMisses':
      return progress.missionStats.nearMisses;
    case 'driftScore':
      return progress.missionStats.driftScore;
    case 'policeEscapes':
      return progress.missionStats.policeEscapes;
    case 'overtakes':
      return progress.missionStats.overtakes;
  }
}

export function claimMission(progress: PlayerProgress, missionId: string): PlayerProgress | null {
  if (progress.claimedMissions.includes(missionId)) return null;
  const def = MISSIONS_CATALOG.find((m) => m.id === missionId);
  if (!def) return null;
  if (getMissionCurrentValue(progress, def) < def.target) return null;
  return {
    ...progress,
    coins: progress.coins + def.rewardCoins,
    diamonds: progress.diamonds + def.rewardDiamonds,
    claimedMissions: [...progress.claimedMissions, missionId],
  };
}

export function applyRaceResult(
  progress: PlayerProgress,
  params: {
    trackId: string;
    mode?: GameModeId;
    difficulty?: DifficultyLevel;
    won?: boolean;
    busted?: boolean;
    eliminated?: boolean;
    position: number;
    totalTimeSec: number;
    bestLapSec: number;
    topSpeedKmh: number;
    nearMisses: number;
    overtakes?: number;
    driftScore?: number;
    wantedEscaped?: number;
    damagePct?: number;
    bossId?: string;
    standings: RaceStanding[];
  },
): { nextProgress: PlayerProgress; summary: RaceResultSummary } {
  const modeId: GameModeId = params.mode ?? 'street';
  const modeDef = GAME_MODES_CATALOG.find((m) => m.id === modeId) ?? GAME_MODES_CATALOG[1];
  const diffMult = DIFFICULTY_CONFIG[params.difficulty ?? progress.settings.difficulty]?.rewardMult ?? 1.0;
  const track = TRACKS_CATALOG.find((t) => t.id === params.trackId) ?? TRACKS_CATALOG[0];
  const car = getCarSpec(progress.selectedCarId);

  const busted = Boolean(params.busted);
  const eliminated = Boolean(params.eliminated);
  const won = params.won !== undefined ? params.won : params.position === 1 && !busted && !eliminated;
  const damagePct = Math.round(Math.max(0, Math.min(100, params.damagePct ?? 0)));
  const cleanRaceBonus = !busted && damagePct < 15;

  const overtakes = params.overtakes ?? 0;
  const driftScore = Math.round(params.driftScore ?? 0);
  const wantedEscaped = params.wantedEscaped ?? 0;

  const posMultipliers = [1.0, 0.72, 0.52, 0.36];
  const posMult = busted
    ? 0.15
    : eliminated
      ? 0.3
      : posMultipliers[Math.max(0, Math.min(3, params.position - 1))];

  const cleanBonusCoins = cleanRaceBonus ? 300 : 0;
  const stuntCoins = params.nearMisses * 35 + overtakes * 60 + Math.round(driftScore * 0.08) + wantedEscaped * 220;

  let coinsEarned = Math.round(
    (track.rewardCoins * posMult * modeDef.rewardMult * diffMult) + stuntCoins + cleanBonusCoins,
  );
  let diamondsEarned = busted
    ? 0
    : Math.max(1, Math.round(track.rewardDiamonds * posMult * modeDef.rewardMult));
  const xpEarned = Math.round(track.rewardXp * posMult * modeDef.rewardMult + params.nearMisses * 10 + overtakes * 15);

  let bossDefeatedName: string | undefined;
  let unlockedCarName: string | undefined;
  let nextDefeatedBossIds = [...progress.defeatedBossIds];
  let nextOwnedCars = [...progress.ownedCarIds];
  const nextCarColors = { ...progress.carColors };
  const nextCarUpgrades = { ...progress.carUpgrades };
  const nextCarCustomizations = { ...progress.carCustomizations };
  const nextOwnedBodyKits = { ...progress.ownedBodyKits };
  const nextCarDamage = { ...progress.carDamage };

  if (modeId === 'boss' && params.bossId && won) {
    const boss = BOSSES_CATALOG.find((b) => b.id === params.bossId);
    if (boss) {
      bossDefeatedName = `${boss.name} (${boss.alias})`;
      if (!nextDefeatedBossIds.includes(boss.id)) {
        nextDefeatedBossIds.push(boss.id);
        coinsEarned += boss.rewardCoins;
        diamondsEarned += boss.rewardDiamonds;
      }
      if (boss.unlockCarId && !nextOwnedCars.includes(boss.unlockCarId)) {
        const rewardCar = getCarSpec(boss.unlockCarId);
        nextOwnedCars.push(rewardCar.id);
        nextCarColors[rewardCar.id] = rewardCar.defaultColor;
        nextCarUpgrades[rewardCar.id] = createDefaultUpgrades();
        nextCarCustomizations[rewardCar.id] = createDefaultCustomization(rewardCar);
        nextOwnedBodyKits[rewardCar.id] = ['stock'];
        nextCarDamage[rewardCar.id] = 0;
        unlockedCarName = rewardCar.name;
      }
    }
  }

  const sponsor = SPONSORS_CATALOG.find((s) => s.id === progress.activeSponsorId) ?? null;
  const sponsorCompleted = !busted && !eliminated && sponsor ? params.position <= sponsor.minPosition : false;
  const sponsorBonusCoins = sponsor && sponsorCompleted ? sponsor.bonusCoinsPerRace : 0;
  const sponsorBonusDiamonds = sponsor && !busted && params.position === 1 ? sponsor.bonusDiamondsOnWin : 0;

  const score = Math.round(
    (won ? 2400 : 0) +
      (5 - Math.min(4, params.position)) * 1600 +
      params.topSpeedKmh * 8 +
      params.nearMisses * 150 +
      overtakes * 220 +
      driftScore * 0.4 +
      wantedEscaped * 500 +
      (cleanRaceBonus ? 650 : 0) +
      Math.max(0, 180 - params.totalTimeSec) * 14,
  );

  const levelResult = addXpAndComputeLevel(progress.level, progress.xp, xpEarned);

  const prevBest = progress.bestTimesByTrack[track.id];
  const isNewRecord = !busted && !eliminated && modeId !== 'freeroam' && (!prevBest || params.totalTimeSec < prevBest);
  const nextBestTimes =
    !busted && !eliminated && modeId !== 'freeroam'
      ? {
          ...progress.bestTimesByTrack,
          [track.id]: prevBest ? Math.min(prevBest, params.totalTimeSec) : params.totalTimeSec,
        }
      : progress.bestTimesByTrack;

  const updatedLeaderboard = [
    ...progress.leaderboard.filter((e) => !(e.isPlayer && e.trackId === track.id)),
    {
      id: `player-${track.id}`,
      driverName: progress.driverName,
      carName: car.name,
      trackId: track.id,
      bestTimeSec: nextBestTimes[track.id] ?? params.totalTimeSec,
      score: Math.max(
        score,
        progress.leaderboard.find((e) => e.isPlayer && e.trackId === track.id)?.score ?? 0,
      ),
      isPlayer: true,
    },
  ].sort((a, b) => b.score - a.score);

  const prevDmg = progress.carDamage[progress.selectedCarId] ?? 0;
  // Persist 40% of race wear onto car health so Repair Bay stays meaningful without overly punishing casual runs
  const persistedDamage = Math.min(95, Math.max(prevDmg, Math.round(damagePct * 0.45)));

  const nextCareerStage =
    modeId === 'career' && !busted && params.position <= 3
      ? progress.careerStage + 1
      : progress.careerStage;
  const nextChampPoints =
    modeId === 'championship' && !busted
      ? progress.championshipPoints + Math.max(2, (5 - params.position) * 6)
      : progress.championshipPoints;
  const nextChampRound =
    modeId === 'championship' && !busted
      ? (progress.championshipRound % TRACKS_CATALOG.length) + 1
      : progress.championshipRound;

  const nextProgress: PlayerProgress = {
    ...progress,
    level: levelResult.level,
    xp: levelResult.xp,
    coins: progress.coins + coinsEarned + sponsorBonusCoins,
    diamonds: progress.diamonds + diamondsEarned + sponsorBonusDiamonds,
    ownedCarIds: nextOwnedCars,
    carColors: nextCarColors,
    carUpgrades: nextCarUpgrades,
    carCustomizations: nextCarCustomizations,
    ownedBodyKits: nextOwnedBodyKits,
    carDamage: {
      ...nextCarDamage,
      [progress.selectedCarId]: persistedDamage,
    },
    defeatedBossIds: nextDefeatedBossIds,
    careerStage: nextCareerStage,
    championshipRound: nextChampRound,
    championshipPoints: nextChampPoints,
    missionStats: {
      races: progress.missionStats.races + 1,
      wins: progress.missionStats.wins + (won ? 1 : 0),
      nearMisses: progress.missionStats.nearMisses + params.nearMisses,
      driftScore: Math.max(progress.missionStats.driftScore, driftScore),
      policeEscapes: progress.missionStats.policeEscapes + wantedEscaped,
      overtakes: progress.missionStats.overtakes + overtakes,
    },
    stats: {
      racesCompleted: progress.stats.racesCompleted + 1,
      wins: progress.stats.wins + (won ? 1 : 0),
      totalUpgrades: progress.stats.totalUpgrades,
      bestTopSpeedKmh: Math.max(progress.stats.bestTopSpeedKmh, Math.round(params.topSpeedKmh)),
      totalNearMisses: progress.stats.totalNearMisses + params.nearMisses,
      totalScore: progress.stats.totalScore + score,
      bestDriftScore: Math.max(progress.stats.bestDriftScore, driftScore),
      policeEscapes: progress.stats.policeEscapes + wantedEscaped,
      overtakes: progress.stats.overtakes + overtakes,
    },
    bestTimesByTrack: nextBestTimes,
    leaderboard: updatedLeaderboard.slice(0, 14),
  };

  const summary: RaceResultSummary = {
    mode: modeId,
    modeName: modeDef.name,
    trackId: track.id,
    trackName: track.name,
    won,
    busted,
    eliminated,
    position: params.position,
    totalTimeSec: params.totalTimeSec,
    bestLapSec: params.bestLapSec,
    topSpeedKmh: Math.round(params.topSpeedKmh),
    nearMisses: params.nearMisses,
    overtakes,
    driftScore,
    wantedEscaped,
    cleanRaceBonus,
    damagePct,
    score,
    isNewRecord,
    coinsEarned,
    diamondsEarned,
    xpEarned,
    sponsorBonusCoins,
    sponsorBonusDiamonds,
    sponsorCompleted,
    bossDefeatedName,
    unlockedCarName,
    leveledUp: levelResult.leveledUp,
    newLevel: levelResult.level,
    standings: params.standings,
  };

  return { nextProgress, summary };
}
