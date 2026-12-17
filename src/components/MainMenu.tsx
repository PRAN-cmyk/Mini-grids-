import React from 'react';
import {
  Award,
  Briefcase,
  CalendarCheck,
  Car,
  Flame,
  Gamepad2,
  Globe,
  Lock,
  Play,
  Settings,
  ShoppingBag,
  Target,
  Trophy,
} from 'lucide-react';
import {
  BOSSES_CATALOG,
  GAME_MODES_CATALOG,
  SPONSORS_CATALOG,
  TRACKS_CATALOG,
} from '../data/catalog';
import {
  getCarDamagePct,
  getCarSpec,
  getNextClaimableDailyDay,
  isTrackUnlocked,
  xpRequiredForLevel,
} from '../game/progression';
import { GameModeId, PlayerProgress } from '../types/game';
import { CoinIcon, DiamondIcon, GameLogo } from './GameLogo';

export type ActiveMenuModal =
  | null
  | 'tracks'
  | 'modes'
  | 'bosses'
  | 'missions'
  | 'multiplayer'
  | 'daily'
  | 'leaderboard'
  | 'achievements'
  | 'settings'
  | 'shop'
  | 'sponsor';

interface MainMenuProps {
  progress: PlayerProgress;
  selectedTrackId: string;
  selectedMode: GameModeId;
  selectedBossId?: string;
  onSelectTrack: (trackId: string) => void;
  onPlayNow: () => void;
  onOpenGarage: () => void;
  onOpenModal: (modal: ActiveMenuModal) => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  progress,
  selectedTrackId,
  selectedMode,
  selectedBossId,
  onSelectTrack,
  onPlayNow,
  onOpenGarage,
  onOpenModal,
}) => {
  const currentCar = getCarSpec(progress.selectedCarId);
  const currentDamage = getCarDamagePct(progress, progress.selectedCarId);
  const currentTrack = TRACKS_CATALOG.find((t) => t.id === selectedTrackId) ?? TRACKS_CATALOG[0];
  const currentMode = GAME_MODES_CATALOG.find((m) => m.id === selectedMode) ?? GAME_MODES_CATALOG[1];
  const currentBoss =
    selectedMode === 'boss' && selectedBossId
      ? BOSSES_CATALOG.find((b) => b.id === selectedBossId) ?? BOSSES_CATALOG[0]
      : null;
  const activeSponsor = SPONSORS_CATALOG.find((s) => s.id === progress.activeSponsorId);
  const xpNeeded = xpRequiredForLevel(progress.level);
  const xpPct = Math.min(100, Math.round((progress.xp / xpNeeded) * 100));

  const todayIso = new Date().toISOString().slice(0, 10);
  const dailyAvailable = getNextClaimableDailyDay(progress, todayIso) !== null;

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-7 pointer-events-none">
      {/* Top Status Bar: Profile/Level + Currencies + Utility Triggers */}
      <div className="flex flex-wrap items-center justify-between gap-3 pointer-events-auto">
        <div className="flex items-center gap-3 bg-[#070c18]/90 border border-slate-700/80 rounded-md px-3.5 py-2 shadow-lg">
          <div className="w-10 h-10 rounded bg-cyan-500/20 border border-cyan-400 flex items-center justify-center font-black italic text-cyan-300 text-lg tabular-nums">
            {progress.level}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-black tracking-wide text-sm text-white uppercase">
                {progress.driverName}
              </span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 uppercase">
                LVL {progress.level}
              </span>
            </div>
            <div className="mt-1 w-32 sm:w-40 h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-cyan-400" style={{ width: `${xpPct}%` }} />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <div className="flex items-center gap-2.5 bg-[#070c18]/90 border border-slate-700/80 rounded-md px-3 py-2">
            <div className="flex items-center gap-1.5">
              <CoinIcon className="w-4 h-4 sm:w-5 sm:h-5" />
              <span data-testid="menu-coins" className="font-black text-xs sm:text-sm text-amber-300 tabular-nums">
                {progress.coins.toLocaleString()}
              </span>
            </div>
            <div className="w-px h-4 bg-slate-700" />
            <div className="flex items-center gap-1.5">
              <DiamondIcon className="w-4 h-4 sm:w-5 sm:h-5" />
              <span data-testid="menu-diamonds" className="font-black text-xs sm:text-sm text-sky-300 tabular-nums">
                {progress.diamonds.toLocaleString()}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenModal('daily')}
            aria-label="Daily Rewards"
            className="relative px-2.5 py-2 rounded-md bg-[#070c18]/90 border border-slate-700 hover:border-amber-400 text-slate-100 text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <CalendarCheck className="w-4 h-4 text-amber-400" />
            <span className="hidden md:inline">DAILY</span>
            {dailyAvailable && (
              <span className="px-1 bg-amber-400 text-slate-950 text-[10px] font-black rounded-xs">
                !
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('missions')}
            aria-label="Missions"
            className="px-2.5 py-2 rounded-md bg-[#070c18]/90 border border-slate-700 hover:border-emerald-400 text-slate-100 text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <Target className="w-4 h-4 text-emerald-400" />
            <span className="hidden md:inline">MISSIONS</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('leaderboard')}
            aria-label="Leaderboard"
            className="px-2.5 py-2 rounded-md bg-[#070c18]/90 border border-slate-700 hover:border-cyan-400 text-slate-100 text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <Trophy className="w-4 h-4 text-cyan-400" />
            <span className="hidden md:inline">RANKS</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('achievements')}
            aria-label="Achievements"
            className="px-2.5 py-2 rounded-md bg-[#070c18]/90 border border-slate-700 hover:border-pink-400 text-slate-100 text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <Award className="w-4 h-4 text-pink-400" />
            <span className="hidden md:inline">MEDALS</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenModal('settings')}
            aria-label="Settings"
            className="p-2 rounded-md bg-[#070c18]/90 border border-slate-700 hover:border-slate-400 text-slate-200 transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Left-Third Asymmetric Title Lockup & Primary Actions */}
      <div className="my-auto max-w-md pointer-events-auto space-y-4">
        <GameLogo />

        {/* Selected Car + Mode + Circuit Card */}
        <div className="bg-[#070c18]/90 border border-slate-700/80 rounded-md p-3.5 space-y-2.5 shadow-xl">
          <div className="flex items-center justify-between text-xs">
            <div>
              <div className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                ACTIVE MACHINE · {currentCar.category}
              </div>
              <div className="text-base font-black text-white flex items-center gap-2">
                <span>{currentCar.name}</span>
                {currentDamage > 15 && (
                  <span className="text-[10px] font-black text-rose-400">({currentDamage}% DMG)</span>
                )}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">SPONSOR</div>
              <div className="text-xs font-bold text-cyan-300">
                {activeSponsor ? activeSponsor.name : 'None'}
              </div>
            </div>
          </div>

          {/* Mode + Atmosphere Bar */}
          <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
            <div>
              <div className="text-[10px] font-bold tracking-widest text-amber-400 uppercase">
                {currentMode.name} · {progress.settings.difficulty} · {progress.settings.weather.replace('_', ' ').toUpperCase()}
              </div>
              <div className="text-xs text-slate-300">
                {currentBoss
                  ? `1v1 vs #${currentBoss.rank} ${currentBoss.name} (${currentBoss.alias})`
                  : currentMode.objectiveSummary}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenModal('modes')}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-bold text-amber-300 shrink-0 flex items-center gap-1"
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              MODES (14)
            </button>
          </div>

          {/* Circuit Selector */}
          <div className="pt-2 border-t border-slate-800 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[10px] font-bold tracking-widest text-pink-400 uppercase">
                  CIRCUIT · {currentTrack.difficulty} · {currentTrack.lengthKm} KM
                </div>
                <div className="text-sm font-bold text-slate-100">{currentTrack.name}</div>
              </div>
              <button
                type="button"
                onClick={() => onOpenModal('tracks')}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-bold text-cyan-300 shrink-0"
              >
                TRACKS (5)
              </button>
            </div>

            <div className="flex gap-1">
              {TRACKS_CATALOG.map((t) => {
                const unlocked = isTrackUnlocked(progress, t);
                return (
                  <button
                    key={t.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onSelectTrack(t.id)}
                    className={`flex-1 py-1 px-1 rounded text-[10px] font-bold border transition-colors flex items-center justify-center gap-1 truncate ${
                      !unlocked
                        ? 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
                        : t.id === selectedTrackId
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {!unlocked && <Lock className="w-2.5 h-2.5 shrink-0" />}
                    <span className="truncate">{t.name.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Primary Play + Secondary Garage / Bosses / Shop / Sponsor / Multiplayer */}
        <div className="space-y-2">
          <button
            type="button"
            data-start="true"
            onClick={onPlayNow}
            className="w-full py-3.5 px-6 rounded-md bg-cyan-400 hover:bg-cyan-300 active:scale-[0.99] text-slate-950 font-black italic text-xl tracking-wider uppercase flex items-center justify-center gap-2.5 shadow-lg transition-transform"
          >
            <Play className="w-6 h-6 fill-slate-950" />
            {currentBoss ? `DUEL ${currentBoss.alias}` : `PLAY ${currentMode.name.split(' ')[0].toUpperCase()}`}
          </button>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onOpenGarage}
              className="py-2.5 px-2 rounded-md bg-[#0b1324]/92 border border-slate-700 hover:border-cyan-400 text-white font-extrabold text-xs tracking-wider uppercase flex items-center justify-center gap-1.5 transition-colors"
            >
              <Car className="w-4 h-4 text-cyan-400" />
              GARAGE
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('bosses')}
              className="py-2.5 px-2 rounded-md bg-[#0b1324]/92 border border-slate-700 hover:border-rose-400 text-white font-extrabold text-xs tracking-wider uppercase flex items-center justify-center gap-1.5 transition-colors"
            >
              <Flame className="w-4 h-4 text-rose-400" />
              BOSSES ({progress.defeatedBossIds.length}/10)
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('shop')}
              className="py-2.5 px-2 rounded-md bg-[#0b1324]/92 border border-slate-700 hover:border-amber-400 text-white font-extrabold text-xs tracking-wider uppercase flex items-center justify-center gap-1.5 transition-colors"
            >
              <ShoppingBag className="w-4 h-4 text-amber-400" />
              SHOP
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onOpenModal('sponsor')}
              className="py-2 px-3 rounded-md bg-[#0b1324]/92 border border-slate-700 hover:border-pink-400 text-white font-extrabold text-xs tracking-wider uppercase flex items-center justify-center gap-1.5 transition-colors"
            >
              <Briefcase className="w-4 h-4 text-pink-400" />
              SPONSOR
            </button>
            <button
              type="button"
              onClick={() => onOpenModal('multiplayer')}
              className="py-2 px-3 rounded-md bg-[#0b1324]/92 border border-slate-700 hover:border-indigo-400 text-slate-200 font-extrabold text-xs tracking-wider uppercase flex items-center justify-center gap-1.5 transition-colors"
            >
              <Globe className="w-4 h-4 text-indigo-400" />
              MULTIPLAYER · SOON
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Control Hint */}
      <div className="flex items-center justify-between text-xs text-slate-400 font-semibold tracking-wide">
        <span>WASD/Arrows Drive · Space Handbrake · Shift Nitro · R Reset · C Cam · Esc Pause</span>
        <span className="hidden sm:inline text-slate-500">20 Cars · 14 Modes · 10 Bosses · 5 Circuits</span>
      </div>
    </div>
  );
};
