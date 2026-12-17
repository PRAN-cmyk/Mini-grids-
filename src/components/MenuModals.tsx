import React from 'react';
import { Check, Flame, Globe, Lock, Shield, TrafficCone, Users, X } from 'lucide-react';
import {
  ACHIEVEMENTS_CATALOG,
  BOSSES_CATALOG,
  DAILY_REWARDS_CATALOG,
  DIFFICULTY_CONFIG,
  GAME_MODES_CATALOG,
  MISSIONS_CATALOG,
  MULTIPLAYER_MODULES,
  SHOP_BUNDLES,
  SPONSORS_CATALOG,
  TRACKS_CATALOG,
} from '../data/catalog';
import {
  getAchievementCurrentValue,
  getCarSpec,
  getMissionCurrentValue,
  getNextClaimableDailyDay,
  isTrackUnlocked,
} from '../game/progression';
import {
  DifficultyLevel,
  GameModeId,
  GameSettings,
  GraphicsQuality,
  PlayerProgress,
  TimeOfDay,
  WeatherType,
} from '../types/game';
import { CoinIcon, DiamondIcon } from './GameLogo';
import { ActiveMenuModal } from './MainMenu';

interface MenuModalsProps {
  modal: ActiveMenuModal;
  progress: PlayerProgress;
  selectedTrackId: string;
  selectedMode: GameModeId;
  selectedBossId?: string;
  onClose: () => void;
  onSelectTrack: (trackId: string) => void;
  onLaunchTrack: (trackId: string) => void;
  onSelectMode: (mode: GameModeId) => void;
  onLaunchMode: (mode: GameModeId) => void;
  onChallengeBoss: (bossId: string, trackId: string) => void;
  onClaimDaily: () => void;
  onClaimAchievement: (id: string) => void;
  onClaimMission: (id: string) => void;
  onBuyBundle: (bundleId: string) => void;
  onSelectSponsor: (sponsorId: string) => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onUpdateDriverName: (name: string) => void;
  onResetProgress: () => void;
}

const DIFFICULTIES: DifficultyLevel[] = ['EASY', 'NORMAL', 'HARD', 'EXTREME', 'LEGENDARY'];
const WEATHERS: WeatherType[] = ['clear', 'rain', 'heavy_rain', 'fog', 'storm'];
const TIMES_OF_DAY: TimeOfDay[] = ['night', 'sunrise', 'sunset', 'day'];
const QUALITIES: GraphicsQuality[] = ['low', 'medium', 'high'];

export const MenuModals: React.FC<MenuModalsProps> = ({
  modal,
  progress,
  selectedTrackId,
  selectedMode,
  selectedBossId,
  onClose,
  onSelectTrack,
  onLaunchTrack,
  onSelectMode,
  onLaunchMode,
  onChallengeBoss,
  onClaimDaily,
  onClaimAchievement,
  onClaimMission,
  onBuyBundle,
  onSelectSponsor,
  onUpdateSettings,
  onUpdateDriverName,
  onResetProgress,
}) => {
  if (!modal) return null;

  const todayIso = new Date().toISOString().slice(0, 10);
  const nextDaily = getNextClaimableDailyDay(progress, todayIso);

  return (
    <div className="fixed inset-0 z-40 bg-[#040711]/88 flex items-center justify-center p-4">
      <div className="w-full max-w-3xl max-h-[88vh] bg-[#080e1d] border border-cyan-400/50 rounded-lg shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800 bg-[#0b1328]">
          <h2 className="text-lg font-black italic tracking-wider text-white uppercase">
            {modal === 'tracks' && 'SELECT CITY CIRCUIT (5 DISTRICTS)'}
            {modal === 'modes' && 'SELECT GAME MODE (14 MODES)'}
            {modal === 'bosses' && 'CITY RIVALS SYNDICATE BOSSES (10)'}
            {modal === 'missions' && 'DAILY & WEEKLY MISSIONS'}
            {modal === 'multiplayer' && 'MULTIPLAYER ARCHITECTURE (COMING SOON)'}
            {modal === 'daily' && 'DAILY LOGIN REWARDS'}
            {modal === 'leaderboard' && 'CITY RIVALS LEADERBOARD'}
            {modal === 'achievements' && 'CAREER ACHIEVEMENTS'}
            {modal === 'shop' && 'TUNER ECONOMY SHOP'}
            {modal === 'sponsor' && 'SPONSORSHIP CONTRACTS'}
            {modal === 'settings' && 'RACE & GRAPHICS SETTINGS'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Modal"
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 overflow-y-auto space-y-3">
          {modal === 'tracks' && (
            <div className="space-y-3">
              {TRACKS_CATALOG.map((track) => {
                const active = track.id === selectedTrackId;
                const unlocked = isTrackUnlocked(progress, track);
                const best = progress.bestTimesByTrack[track.id];
                return (
                  <div
                    key={track.id}
                    className={`p-4 rounded-md border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      !unlocked
                        ? 'bg-slate-950 border-slate-800 opacity-75'
                        : active
                          ? 'bg-cyan-500/15 border-cyan-400'
                          : 'bg-slate-900 border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-xs"
                          style={{ backgroundColor: track.neonPrimary }}
                        />
                        <span className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                          {track.district} · {track.difficulty} · {track.lengthKm} KM · {track.laps} LAPS
                        </span>
                      </div>
                      <h3 className="text-lg font-black text-white mt-0.5 flex items-center gap-2">
                        {!unlocked && <Lock className="w-4 h-4 text-amber-400" />}
                        <span>{track.name}</span>
                      </h3>
                      <p className="text-xs text-slate-300 mt-0.5">{track.description}</p>
                      <div className="mt-2 flex items-center gap-4 text-xs font-bold">
                        <span className="text-amber-300">+{track.rewardCoins} Coins</span>
                        <span className="text-sky-300">+{track.rewardDiamonds} Diamonds</span>
                        {best && <span className="text-emerald-300 tabular-nums">Best: {best.toFixed(1)}s</span>}
                        {!unlocked && track.unlockRequirementRaces && (
                          <span className="text-rose-300">
                            Unlock: Complete {track.unlockRequirementRaces} races ({progress.stats.racesCompleted}/{track.unlockRequirementRaces})
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex sm:flex-col gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onSelectTrack(track.id)}
                        className={`px-3 py-1.5 rounded text-xs font-bold ${
                          unlocked
                            ? 'bg-slate-800 hover:bg-slate-700 text-slate-100'
                            : 'bg-slate-900 text-slate-600 cursor-not-allowed'
                        }`}
                      >
                        SELECT
                      </button>
                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => onLaunchTrack(track.id)}
                        className={`px-4 py-1.5 rounded text-xs font-black uppercase ${
                          unlocked
                            ? 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {unlocked ? 'RACE NOW' : 'LOCKED'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {modal === 'modes' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {GAME_MODES_CATALOG.map((m) => {
                const active = m.id === selectedMode;
                return (
                  <div
                    key={m.id}
                    className={`p-3.5 rounded-md border flex flex-col justify-between gap-2.5 ${
                      active ? 'bg-amber-500/15 border-amber-400' : 'bg-slate-900 border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-[10px] font-bold text-cyan-300 uppercase">
                        <span>{m.subtitle}</span>
                        <span className="text-amber-300">{m.rewardMult.toFixed(2)}x REWARD</span>
                      </div>
                      <h3 className="text-base font-black text-white mt-0.5">{m.name}</h3>
                      <p className="text-xs text-slate-300 mt-1">{m.description}</p>
                      <div className="mt-2 flex items-center gap-2 text-[10px] font-bold uppercase text-slate-400">
                        {m.hasOpponents && (
                          <span className="flex items-center gap-1 text-cyan-300">
                            <Users className="w-3 h-3" /> Rivals
                          </span>
                        )}
                        {m.hasTraffic && (
                          <span className="flex items-center gap-1 text-amber-300">
                            <TrafficCone className="w-3 h-3" /> Traffic
                          </span>
                        )}
                        {m.hasPolice && (
                          <span className="flex items-center gap-1 text-rose-400">
                            <Shield className="w-3 h-3" /> Police
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectMode(m.id)}
                        className="flex-1 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
                      >
                        SELECT
                      </button>
                      <button
                        type="button"
                        onClick={() => onLaunchMode(m.id)}
                        className="flex-1 py-1.5 rounded bg-amber-400 hover:bg-amber-300 text-xs font-black text-slate-950 uppercase"
                      >
                        PLAY
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {modal === 'bosses' && (
            <div className="space-y-3">
              {BOSSES_CATALOG.map((boss) => {
                const defeated = progress.defeatedBossIds.includes(boss.id);
                const bossCar = getCarSpec(boss.carId);
                const bossTrack = TRACKS_CATALOG.find((t) => t.id === boss.trackId);
                const isActive = selectedMode === 'boss' && selectedBossId === boss.id;
                return (
                  <div
                    key={boss.id}
                    className={`p-4 rounded-md border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isActive
                        ? 'bg-rose-500/15 border-rose-400'
                        : defeated
                          ? 'bg-emerald-950/20 border-emerald-700/50'
                          : 'bg-slate-900 border-slate-800'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-[10px] font-black tracking-widest uppercase">
                        <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300">
                          RANK #{boss.rank}
                        </span>
                        <span className="text-amber-300">{boss.alias}</span>
                        <span className="text-slate-400">· {boss.difficulty}</span>
                        {defeated && <span className="text-emerald-400">· DEFEATED</span>}
                      </div>
                      <h3 className="text-base font-black text-white flex items-center gap-2">
                        <Flame className="w-4 h-4" style={{ color: boss.color }} />
                        <span>{boss.name}</span>
                        <span className="text-xs font-bold text-slate-400">({bossCar.name})</span>
                      </h3>
                      <p className="text-xs italic text-cyan-200">{boss.introQuote}</p>
                      <p className="text-[11px] text-slate-300">
                        <span className="font-bold text-white">Style:</span> {boss.drivingStyle} ·{' '}
                        <span className="font-bold text-white">Tip:</span> {boss.strategy}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold pt-0.5">
                        <span className="text-slate-400">Track: {bossTrack?.name}</span>
                        <span className="text-cyan-300">Rec. {boss.recommendedTopSpeedKmh}+ KM/H</span>
                        <span className="text-amber-300">+{boss.rewardCoins}C / +{boss.rewardDiamonds}D</span>
                        {boss.unlockCarId && (
                          <span className="text-emerald-300">
                            Unlocks {getCarSpec(boss.unlockCarId).name}!
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onChallengeBoss(boss.id, boss.trackId)}
                      className="px-4 py-2.5 rounded bg-rose-500 hover:bg-rose-400 text-white font-black text-xs uppercase tracking-wider shrink-0"
                    >
                      {defeated ? 'REMATCH 1v1' : 'CHALLENGE 1v1'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {modal === 'missions' && (
            <div className="space-y-3">
              {MISSIONS_CATALOG.map((m) => {
                const val = getMissionCurrentValue(progress, m);
                const done = val >= m.target;
                const claimed = progress.claimedMissions.includes(m.id);
                const pct = Math.min(100, Math.round((val / m.target) * 100));
                return (
                  <div
                    key={m.id}
                    className="p-3.5 rounded-md bg-slate-900 border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10px] font-black uppercase px-1.5 py-0.5 rounded ${
                            m.cadence === 'daily'
                              ? 'bg-cyan-500/20 text-cyan-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {m.cadence}
                        </span>
                        <span className="font-black text-sm text-white">{m.title}</span>
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">{m.description}</div>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-400" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-[11px] font-bold text-slate-300 tabular-nums">
                          {Math.min(val, m.target).toLocaleString()}/{m.target.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!done || claimed}
                      onClick={() => onClaimMission(m.id)}
                      className={`px-3 py-2 rounded text-xs font-black uppercase shrink-0 ${
                        claimed
                          ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-700/50'
                          : done
                            ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {claimed ? 'CLAIMED' : `+${m.rewardCoins}C / +${m.rewardDiamonds}D`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {modal === 'multiplayer' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-md bg-indigo-950/40 border border-indigo-500/40 text-xs text-slate-200">
                Online competitive infrastructure is designed and staged for a future backend release. All single-player Career, Street, Boss, Police, Drift, and Leaderboard progression is live locally right now.
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {MULTIPLAYER_MODULES.map((mod) => (
                  <div
                    key={mod.name}
                    className="p-4 rounded-md bg-slate-900 border border-slate-800 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <Globe className="w-4 h-4 text-indigo-400" />
                      <span className="text-[10px] font-black px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 uppercase">
                        {mod.status}
                      </span>
                    </div>
                    <h3 className="text-sm font-black text-white">{mod.name}</h3>
                    <p className="text-xs text-slate-400">{mod.protocol}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {modal === 'daily' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {DAILY_REWARDS_CATALOG.map((d) => {
                  const claimed = progress.claimedDailyDays.includes(d.day);
                  const isNext = nextDaily === d.day;
                  return (
                    <div
                      key={d.day}
                      className={`p-3 rounded-md border text-center space-y-1.5 ${
                        isNext
                          ? 'bg-amber-500/15 border-amber-400'
                          : claimed
                            ? 'bg-emerald-950/30 border-emerald-700/50'
                            : 'bg-slate-900 border-slate-800'
                      }`}
                    >
                      <div className="text-[11px] font-extrabold uppercase text-slate-400">
                        DAY {d.day}
                      </div>
                      <div className="text-sm font-black text-amber-300 tabular-nums">
                        +{d.coins} C
                      </div>
                      <div className="text-xs font-bold text-sky-300 tabular-nums">
                        +{d.diamonds} D
                      </div>
                      <div className="pt-1 text-[10px] font-bold uppercase">
                        {claimed ? (
                          <span className="text-emerald-400 flex items-center justify-center gap-1">
                            <Check className="w-3 h-3" /> CLAIMED
                          </span>
                        ) : isNext ? (
                          <span className="text-amber-300">READY</span>
                        ) : (
                          <span className="text-slate-500 flex items-center justify-center gap-1">
                            <Lock className="w-3 h-3" /> LOCKED
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={nextDaily === null}
                onClick={onClaimDaily}
                className={`w-full py-3 rounded-md font-black uppercase tracking-wider text-sm ${
                  nextDaily !== null
                    ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                {nextDaily !== null ? `CLAIM DAY ${nextDaily} REWARD` : 'TODAY’S REWARD CLAIMED'}
              </button>
            </div>
          )}

          {modal === 'leaderboard' && (
            <div className="divide-y divide-slate-800 border border-slate-800 rounded-md overflow-hidden">
              {progress.leaderboard.map((entry, idx) => (
                <div
                  key={entry.id}
                  className={`flex items-center justify-between px-4 py-2.5 text-sm ${
                    entry.isPlayer ? 'bg-cyan-500/15 text-white font-bold' : 'bg-slate-900/70 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 font-black text-cyan-300 tabular-nums">#{idx + 1}</span>
                    <div>
                      <div className="font-bold">{entry.driverName}</div>
                      <div className="text-[11px] text-slate-400">
                        {entry.carName} · {TRACKS_CATALOG.find((t) => t.id === entry.trackId)?.name ?? entry.trackId}
                      </div>
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="font-black text-amber-300">{entry.score.toLocaleString()} PTS</div>
                    <div className="text-[11px] text-slate-400">{entry.bestTimeSec.toFixed(1)}s</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {modal === 'achievements' && (
            <div className="space-y-2.5">
              {ACHIEVEMENTS_CATALOG.map((ach) => {
                const val = getAchievementCurrentValue(progress, ach);
                const done = val >= ach.target;
                const claimed = progress.claimedAchievements.includes(ach.id);
                const pct = Math.min(100, Math.round((val / ach.target) * 100));

                return (
                  <div
                    key={ach.id}
                    className="p-3.5 rounded-md bg-slate-900 border border-slate-800 flex items-center justify-between gap-3"
                  >
                    <div className="flex-1">
                      <div className="font-black text-sm text-white">{ach.title}</div>
                      <div className="text-xs text-slate-400">{ach.description}</div>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div className="h-full bg-pink-500" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-[11px] font-bold text-slate-300 tabular-nums">
                          {Math.min(val, ach.target)}/{ach.target}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!done || claimed}
                      onClick={() => onClaimAchievement(ach.id)}
                      className={`px-3 py-2 rounded text-xs font-black uppercase shrink-0 ${
                        claimed
                          ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-700/50'
                          : done
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {claimed ? 'CLAIMED' : `+${ach.rewardCoins}C / +${ach.rewardDiamonds}D`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {modal === 'shop' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded p-3 text-xs font-bold">
                <span className="text-slate-400 uppercase">YOUR BALANCE</span>
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1.5 text-amber-300 tabular-nums">
                    <CoinIcon className="w-4 h-4" /> {progress.coins.toLocaleString()}
                  </span>
                  <span className="flex items-center gap-1.5 text-sky-300 tabular-nums">
                    <DiamondIcon className="w-4 h-4" /> {progress.diamonds.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SHOP_BUNDLES.map((b) => {
                  const canAfford =
                    b.costType === 'diamonds'
                      ? progress.diamonds >= b.cost
                      : progress.coins >= b.cost;
                  return (
                    <div
                      key={b.id}
                      className="p-4 rounded-md bg-slate-900 border border-slate-800 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <span className="text-[10px] font-black tracking-widest px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300">
                          {b.tag}
                        </span>
                        <h3 className="text-base font-black text-white mt-1.5">{b.name}</h3>
                        <p className="text-xs text-slate-400 mt-1">{b.description}</p>
                      </div>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyBundle(b.id)}
                        className={`w-full py-2 rounded font-black text-xs uppercase tracking-wider ${
                          canAfford
                            ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {b.cost === 0
                          ? 'CLAIM FREE PACK'
                          : `${b.cost.toLocaleString()} ${b.costType.toUpperCase()}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {modal === 'sponsor' && (
            <div className="space-y-3">
              {SPONSORS_CATALOG.map((sp) => {
                const active = progress.activeSponsorId === sp.id;
                return (
                  <div
                    key={sp.id}
                    className={`p-4 rounded-md border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      active ? 'bg-pink-500/15 border-pink-400' : 'bg-slate-900 border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="text-[11px] font-bold uppercase" style={{ color: sp.accentColor }}>
                        {sp.tagline}
                      </div>
                      <h3 className="text-lg font-black text-white">{sp.name}</h3>
                      <p className="text-xs text-slate-300 mt-0.5">
                        Goal: <span className="font-bold text-white">{sp.objectiveLabel}</span>
                      </p>
                      <div className="mt-1.5 text-xs font-bold text-amber-300">
                        +{sp.bonusCoinsPerRace} Coins / race · +{sp.bonusDiamondsOnWin} Diamonds on Win
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectSponsor(sp.id)}
                      className={`px-4 py-2 rounded text-xs font-black uppercase tracking-wider shrink-0 ${
                        active
                          ? 'bg-emerald-500/20 border border-emerald-400 text-emerald-300'
                          : 'bg-pink-500 hover:bg-pink-400 text-white'
                      }`}
                    >
                      {active ? 'ACTIVE CONTRACT' : 'SIGN CONTRACT'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {modal === 'settings' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="driver-name-input" className="block text-xs font-bold text-slate-300 uppercase mb-1.5">
                  Driver Callsign
                </label>
                <input
                  id="driver-name-input"
                  type="text"
                  maxLength={14}
                  value={progress.driverName}
                  onChange={(e) => onUpdateDriverName(e.target.value.toUpperCase())}
                  onBlur={() => {
                    if (!progress.driverName.trim()) {
                      onUpdateDriverName('ACE_RACER');
                    }
                  }}
                  className="w-full px-3 py-2 rounded bg-slate-900 border border-slate-700 text-white font-bold text-sm focus:outline-none focus:border-cyan-400"
                />
              </div>

              {/* Difficulty / Weather / Time */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    const next = DIFFICULTIES[(DIFFICULTIES.indexOf(progress.settings.difficulty) + 1) % DIFFICULTIES.length];
                    onUpdateSettings({ difficulty: next });
                  }}
                  className="p-3 rounded bg-slate-900 border border-slate-700 flex items-center justify-between text-xs font-bold"
                >
                  <span>DIFFICULTY</span>
                  <span className="text-amber-300">
                    {DIFFICULTY_CONFIG[progress.settings.difficulty].label}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const next = WEATHERS[(WEATHERS.indexOf(progress.settings.weather) + 1) % WEATHERS.length];
                    onUpdateSettings({ weather: next });
                  }}
                  className="p-3 rounded bg-slate-900 border border-slate-700 flex items-center justify-between text-xs font-bold"
                >
                  <span>WEATHER</span>
                  <span className="text-cyan-300 uppercase">{progress.settings.weather.replace('_', ' ')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const next = TIMES_OF_DAY[(TIMES_OF_DAY.indexOf(progress.settings.timeOfDay) + 1) % TIMES_OF_DAY.length];
                    onUpdateSettings({ timeOfDay: next });
                  }}
                  className="p-3 rounded bg-slate-900 border border-slate-700 flex items-center justify-between text-xs font-bold"
                >
                  <span>TIME OF DAY</span>
                  <span className="text-pink-300 uppercase">{progress.settings.timeOfDay}</span>
                </button>
              </div>

              {/* Physics & Assists + Graphics */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      transmission: progress.settings.transmission === 'auto' ? 'manual' : 'auto',
                    })
                  }
                  className="p-3 rounded bg-slate-900 border border-slate-700 flex items-center justify-between text-xs font-bold"
                >
                  <span>TRANSMISSION (Q/E SHIFT)</span>
                  <span className="text-cyan-300 uppercase">{progress.settings.transmission}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const next = QUALITIES[(QUALITIES.indexOf(progress.settings.graphicsQuality) + 1) % QUALITIES.length];
                    onUpdateSettings({ graphicsQuality: next });
                  }}
                  className="p-3 rounded bg-slate-900 border border-slate-700 flex items-center justify-between text-xs font-bold"
                >
                  <span>GRAPHICS QUALITY</span>
                  <span className="text-emerald-300 uppercase">{progress.settings.graphicsQuality}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onUpdateSettings({ absEnabled: !progress.settings.absEnabled })}
                  className="p-3 rounded bg-slate-900 border border-slate-700 flex items-center justify-between text-xs font-bold"
                >
                  <span>ABS BRAKING ASSIST</span>
                  <span className={progress.settings.absEnabled ? 'text-emerald-400' : 'text-rose-400'}>
                    {progress.settings.absEnabled ? 'ON' : 'OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onUpdateSettings({ tcEnabled: !progress.settings.tcEnabled })}
                  className="p-3 rounded bg-slate-900 border border-slate-700 flex items-center justify-between text-xs font-bold"
                >
                  <span>TRACTION CONTROL (TC)</span>
                  <span className={progress.settings.tcEnabled ? 'text-emerald-400' : 'text-rose-400'}>
                    {progress.settings.tcEnabled ? 'ON' : 'OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onUpdateSettings({ sfxEnabled: !progress.settings.sfxEnabled })}
                  className="p-3 rounded bg-slate-900 border border-slate-700 flex items-center justify-between text-xs font-bold"
                >
                  <span>SOUND EFFECTS</span>
                  <span className={progress.settings.sfxEnabled ? 'text-emerald-400' : 'text-rose-400'}>
                    {progress.settings.sfxEnabled ? 'ON' : 'OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ engineAudioEnabled: !progress.settings.engineAudioEnabled })
                  }
                  className="p-3 rounded bg-slate-900 border border-slate-700 flex items-center justify-between text-xs font-bold"
                >
                  <span>ENGINE SYNTH AUDIO</span>
                  <span className={progress.settings.engineAudioEnabled ? 'text-emerald-400' : 'text-rose-400'}>
                    {progress.settings.engineAudioEnabled ? 'ON' : 'OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const modes: Array<GameSettings['cameraMode']> = ['chase', 'far', 'hood', 'cinematic'];
                    const next = modes[(modes.indexOf(progress.settings.cameraMode) + 1) % modes.length];
                    onUpdateSettings({ cameraMode: next });
                  }}
                  className="p-3 rounded bg-slate-900 border border-slate-700 flex items-center justify-between text-xs font-bold"
                >
                  <span>CAMERA ANGLE</span>
                  <span className="text-cyan-300 uppercase">{progress.settings.cameraMode}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const sens = [0.7, 1.0, 1.3];
                    const idx = sens.findIndex((s) => Math.abs(s - progress.settings.steerSensitivity) < 0.15);
                    onUpdateSettings({ steerSensitivity: sens[(idx + 1) % sens.length] });
                  }}
                  className="p-3 rounded bg-slate-900 border border-slate-700 flex items-center justify-between text-xs font-bold"
                >
                  <span>STEER SENSITIVITY</span>
                  <span className="text-cyan-300 tabular-nums">{progress.settings.steerSensitivity.toFixed(1)}x</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const modes: Array<GameSettings['touchControlsMode']> = ['auto', 'always', 'off'];
                    const next =
                      modes[(modes.indexOf(progress.settings.touchControlsMode) + 1) % modes.length];
                    onUpdateSettings({ touchControlsMode: next });
                  }}
                  className="p-3 rounded bg-slate-900 border border-slate-700 flex items-center justify-between text-xs font-bold"
                >
                  <span>MOBILE TOUCH HUD</span>
                  <span className="text-cyan-300 uppercase">{progress.settings.touchControlsMode}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      touchLayout: progress.settings.touchLayout === 'split' ? 'compact' : 'split',
                    })
                  }
                  className="p-3 rounded bg-slate-900 border border-slate-700 flex items-center justify-between text-xs font-bold"
                >
                  <span>TOUCH BUTTON LAYOUT</span>
                  <span className="text-cyan-300 uppercase">{progress.settings.touchLayout}</span>
                </button>
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                <span className="text-xs text-slate-400">Progress is automatically saved to LocalStorage.</span>
                <button
                  type="button"
                  onClick={onResetProgress}
                  className="px-3 py-1.5 rounded bg-rose-950 hover:bg-rose-900 border border-rose-700 text-rose-200 text-xs font-bold uppercase"
                >
                  RESET SAVE
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
