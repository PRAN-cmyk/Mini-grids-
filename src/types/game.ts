export type CarCategory =
  | 'SPORTS'
  | 'SUPER'
  | 'HYPER'
  | 'MUSCLE'
  | 'DRIFT'
  | 'LUXURY'
  | 'RACING'
  | 'OFFROAD';

export type CarArchetype =
  | 'wedge'
  | 'gt'
  | 'coupe'
  | 'muscle'
  | 'hyper'
  | 'proto'
  | 'track'
  | 'spider'
  | 'cyber'
  | 'valkyrie'
  | 'drift'
  | 'luxury'
  | 'offroad';

export type UpgradeKey =
  | 'engine'
  | 'turbo'
  | 'transmission'
  | 'suspension'
  | 'brakes'
  | 'tires'
  | 'nitro'
  | 'aero';

export interface CarUpgrades {
  engine: number; // 0..5
  turbo: number; // 0..5
  transmission: number; // 0..5
  suspension: number; // 0..5
  brakes: number; // 0..5
  tires: number; // 0..5
  nitro: number; // 0..5
  aero: number; // 0..5
}

export type PaintFinish = 'metallic' | 'matte' | 'pearlescent';
export type BodyKitStyle = 'stock' | 'street' | 'widebody';
export type SpoilerStyle = 'stock' | 'lip' | 'gt_wing';
export type RimStyle = 'split_y' | 'mesh' | 'deep_5';
export type TireCompound = 'street' | 'sport' | 'slick' | 'allterrain';
export type DecalStyle = 'none' | 'racing_stripe' | 'cyber_hex' | 'apex_side';
export type ExhaustStyle = 'dual' | 'quad' | 'titanium';

export interface CarCustomization {
  paintHex: string;
  paintFinish: PaintFinish;
  bodyKit: BodyKitStyle;
  spoiler: SpoilerStyle;
  rimStyle: RimStyle;
  tireCompound: TireCompound;
  underglowHex: string; // 'none' or hex
  windowTint: number; // 0.25 .. 0.85
  decal: DecalStyle;
  exhaustStyle: ExhaustStyle;
  interiorColor: string;
}

export interface CarSpec {
  id: string;
  name: string;
  manufacturer: string;
  category: CarCategory;
  tier: 'STREET' | 'SPORT' | 'SUPER' | 'HYPER';
  archetype: CarArchetype;
  description: string;
  priceCoins: number;
  priceDiamonds: number;
  defaultColor: string;
  accentColor: string;
  massKg: number;
  drivetrain: 'RWD' | 'AWD' | 'FWD';
  baseStats: {
    topSpeedKmh: number;
    acceleration: number; // m/s^2 base thrust
    handling: number; // 1 - 10 scale
    braking: number; // 1 - 10 scale
    nitroPower: number; // 1 - 10 scale
    offroadGrip: number; // 0.4 - 1.0
  };
}

export interface ComputedCarStats {
  topSpeedKmh: number;
  topSpeedMs: number;
  accelerationMs2: number;
  handlingRating: number;
  brakingPower: number;
  nitroMultiplier: number;
  nitroCapacity: number;
  nitroRechargeRate: number;
  steerRate: number;
  lateralGrip: number;
  downforceFactor: number;
  driftControl: number;
  gearShiftSpeed: number;
  suspensionStiffness: number;
  massKg: number;
  damagePct: number;
}

export interface TrackWaypoint {
  x: number;
  z: number;
  zone?: 'city' | 'coastal' | 'mountain' | 'tunnel' | 'bridge' | 'industrial' | 'residential';
}

export interface TrackDefinition {
  id: string;
  name: string;
  district: string;
  description: string;
  difficulty: 'ROOKIE' | 'PRO' | 'ELITE';
  laps: number;
  lengthKm: number;
  aiDifficultyMult: number;
  roadWidth: number;
  skyColor: string;
  fogColor: string;
  neonPrimary: string;
  neonSecondary: string;
  rewardCoins: number;
  rewardDiamonds: number;
  rewardXp: number;
  unlockRequirementRaces?: number;
  waypoints: TrackWaypoint[];
}

export type GameModeId =
  | 'career'
  | 'street'
  | 'circuit'
  | 'highway'
  | 'timetrial'
  | 'drift'
  | 'police'
  | 'survival'
  | 'elimination'
  | 'checkpoint'
  | 'drag'
  | 'boss'
  | 'championship'
  | 'freeroam';

export interface GameModeDef {
  id: GameModeId;
  name: string;
  subtitle: string;
  description: string;
  objectiveSummary: string;
  hasOpponents: boolean;
  hasTraffic: boolean;
  hasPolice: boolean;
  defaultLaps: number;
  rewardMult: number;
}

export type DifficultyLevel = 'EASY' | 'NORMAL' | 'HARD' | 'EXTREME' | 'LEGENDARY';
export type WeatherType = 'clear' | 'rain' | 'heavy_rain' | 'fog' | 'storm';
export type TimeOfDay = 'night' | 'sunrise' | 'sunset' | 'day';
export type GraphicsQuality = 'low' | 'medium' | 'high';

export interface BossProfile {
  id: string;
  rank: number;
  name: string;
  alias: string;
  personality: string;
  drivingStyle: string;
  strategy: string;
  introQuote: string;
  carId: string;
  color: string;
  trackId: string;
  difficulty: DifficultyLevel;
  recommendedTopSpeedKmh: number;
  rewardCoins: number;
  rewardDiamonds: number;
  unlockCarId?: string;
}

export interface SponsorContract {
  id: string;
  name: string;
  tagline: string;
  accentColor: string;
  bonusCoinsPerRace: number;
  bonusDiamondsOnWin: number;
  objectiveLabel: string;
  minPosition: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  rewardDiamonds: number;
  target: number;
  metric:
    | 'races'
    | 'wins'
    | 'carsOwned'
    | 'upgrades'
    | 'topSpeed'
    | 'nearMisses'
    | 'bossesDefeated'
    | 'policeEscapes'
    | 'driftScore';
}

export interface MissionDef {
  id: string;
  cadence: 'daily' | 'weekly';
  title: string;
  description: string;
  metric: 'races' | 'wins' | 'nearMisses' | 'driftScore' | 'policeEscapes' | 'overtakes';
  target: number;
  rewardCoins: number;
  rewardDiamonds: number;
}

export interface DailyRewardDef {
  day: number;
  label: string;
  coins: number;
  diamonds: number;
}

export interface ShopBundle {
  id: string;
  name: string;
  description: string;
  costType: 'diamonds' | 'coins';
  cost: number;
  grantCoins: number;
  grantDiamonds: number;
  tag: string;
}

export interface LeaderboardEntry {
  id: string;
  driverName: string;
  carName: string;
  trackId: string;
  bestTimeSec: number;
  score: number;
  isPlayer?: boolean;
}

export interface GameSettings {
  sfxEnabled: boolean;
  engineAudioEnabled: boolean;
  cameraMode: 'chase' | 'far' | 'hood' | 'cinematic';
  touchControlsMode: 'auto' | 'always' | 'off';
  touchLayout: 'split' | 'compact';
  steerSensitivity: number; // 0.6..1.5
  graphicsQuality: GraphicsQuality;
  transmission: 'auto' | 'manual';
  absEnabled: boolean;
  tcEnabled: boolean;
  weather: WeatherType;
  timeOfDay: TimeOfDay;
  difficulty: DifficultyLevel;
}

export interface PlayerProgress {
  driverName: string;
  level: number;
  xp: number;
  coins: number;
  diamonds: number;
  selectedCarId: string;
  ownedCarIds: string[];
  carColors: Record<string, string>;
  carUpgrades: Record<string, CarUpgrades>;
  carCustomizations: Record<string, CarCustomization>;
  ownedBodyKits?: Record<string, BodyKitStyle[]>;
  carDamage: Record<string, number>; // 0 (mint) .. 100 (wrecked)
  activeSponsorId: string | null;
  claimedDailyDays: number[];
  lastDailyClaimDate: string | null;
  claimedAchievements: string[];
  claimedMissions: string[];
  missionStats: {
    races: number;
    wins: number;
    nearMisses: number;
    driftScore: number;
    policeEscapes: number;
    overtakes: number;
  };
  defeatedBossIds: string[];
  careerStage: number;
  championshipRound: number;
  championshipPoints: number;
  stats: {
    racesCompleted: number;
    wins: number;
    totalUpgrades: number;
    bestTopSpeedKmh: number;
    totalNearMisses: number;
    totalScore: number;
    bestDriftScore: number;
    policeEscapes: number;
    overtakes: number;
  };
  bestTimesByTrack: Record<string, number>;
  leaderboard: LeaderboardEntry[];
  settings: GameSettings;
}

export type GameScreenState = 'title' | 'playing' | 'paused' | 'gameover' | 'garage';

export interface RaceTelemetry {
  mode: GameModeId;
  difficulty: DifficultyLevel;
  weather: WeatherType;
  timeOfDay: TimeOfDay;
  speedKmh: number;
  gear: number; // 0 = R, 1..6 = Gears
  rpm: number; // 1000..8800
  rpmNorm: number; // 0..1
  nitro: number; // 0..100
  nitroActive: boolean;
  absActive: boolean;
  tcActive: boolean;
  handbrakeActive: boolean;
  damagePct: number; // 0..100
  position: number; // 1..N
  totalRacers: number;
  lap: number;
  totalLaps: number;
  raceTimeSec: number;
  countdownValue: number; // 3, 2, 1, 0, -1
  wrongWay: boolean;
  nearMissCombo: number;
  overtakesCount: number;
  driftScore: number;
  currentDriftPoints: number;
  driftMultiplier: number;
  wantedLevel: number; // 0..5
  escapeProgress: number; // 0..1
  bustedProgress: number; // 0..1
  policeUnitsCount: number;
  helicopterActive: boolean;
  policeCallout: string | null;
  slipstreamActive?: boolean;
  objectiveLabel: string;
  objectiveProgressText: string;
  modeTimerSec?: number;
  bonusPopup: string | null;
  fps: number;
  minimapPoints: Array<{ x: number; y: number }>;
  playerNormPos: { x: number; y: number; heading: number };
  rivalNormPositions: Array<{ x: number; y: number; color: string; isBoss?: boolean }>;
  policeNormPositions: Array<{ x: number; y: number }>;
  repairNormPositions: Array<{ x: number; y: number }>;
  lapBannerText: string | null;
}

export interface RaceStanding {
  id: string;
  name: string;
  carName: string;
  color: string;
  position: number;
  finishTimeSec: number;
  isPlayer: boolean;
  eliminated?: boolean;
}

export interface RaceResultSummary {
  mode: GameModeId;
  modeName: string;
  trackId: string;
  trackName: string;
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
  cleanRaceBonus: boolean;
  damagePct: number;
  score: number;
  isNewRecord: boolean;
  coinsEarned: number;
  diamondsEarned: number;
  xpEarned: number;
  sponsorBonusCoins: number;
  sponsorBonusDiamonds: number;
  sponsorCompleted: boolean;
  bossDefeatedName?: string;
  unlockedCarName?: string;
  leveledUp: boolean;
  newLevel: number;
  standings: RaceStanding[];
}
