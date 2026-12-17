import React from 'react';
import { Award, Home, RotateCcw, ShieldAlert, Trophy } from 'lucide-react';
import { RaceResultSummary } from '../types/game';
import { CoinIcon, DiamondIcon } from './GameLogo';

interface RaceResultModalProps {
  result: RaceResultSummary;
  onPlayAgain: () => void;
  onMainMenu: () => void;
}

const ORDINALS = ['1ST', '2ND', '3RD', '4TH'];

export const RaceResultModal: React.FC<RaceResultModalProps> = ({
  result,
  onPlayAgain,
  onMainMenu,
}) => {
  const headline = result.busted
    ? 'BUSTED BY POLICE'
    : result.eliminated
      ? 'ELIMINATED'
      : result.won
        ? 'VICTORY'
        : `${ORDINALS[result.position - 1] ?? `${result.position}TH`} PLACE`;

  return (
    <div className="fixed inset-0 z-30 bg-[#040711]/90 flex items-center justify-center p-4 overflow-y-auto">
      <div className="animate-result-card w-full max-w-2xl bg-[#090f1f] border-2 border-cyan-400/60 rounded-lg p-5 sm:p-6 shadow-2xl space-y-4">
        {/* Banner */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
          <div>
            <div className="text-xs font-extrabold tracking-widest text-pink-400 uppercase">
              {result.modeName} · {result.trackName}
            </div>
            <h2 className="text-3xl sm:text-4xl font-black italic text-white mt-0.5 flex items-center gap-3">
              {result.busted || result.eliminated ? (
                <ShieldAlert className="w-8 h-8 text-rose-500" />
              ) : (
                <Trophy className={`w-8 h-8 ${result.won ? 'text-amber-400' : 'text-cyan-400'}`} />
              )}
              <span>{headline}</span>
            </h2>
          </div>

          <div className="text-right">
            <div className="text-[11px] font-bold tracking-widest text-slate-400 uppercase flex items-center justify-end gap-1.5">
              {result.isNewRecord && (
                <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px]">
                  NEW RECORD
                </span>
              )}
              <span>TOTAL SCORE</span>
            </div>
            <div className="text-3xl font-black text-cyan-300 tabular-nums">
              {result.score.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Special Milestone Banners */}
        {(result.bossDefeatedName || result.unlockedCarName) && (
          <div className="bg-amber-500/15 border border-amber-400 rounded-md p-3 flex flex-wrap items-center justify-between gap-2 text-xs font-black">
            {result.bossDefeatedName && (
              <span className="text-amber-300 flex items-center gap-1.5">
                <Award className="w-4 h-4" />
                BOSS DEFEATED: {result.bossDefeatedName}
              </span>
            )}
            {result.unlockedCarName && (
              <span className="text-emerald-300 uppercase">
                UNLOCKED VEHICLE: {result.unlockedCarName}!
              </span>
            )}
          </div>
        )}

        {/* Performance Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="bg-slate-900 border border-slate-800 rounded p-2.5">
            <div className="text-[10px] font-bold text-slate-400 uppercase">TOTAL TIME</div>
            <div className="text-base font-black text-white tabular-nums">{result.totalTimeSec.toFixed(1)}s</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded p-2.5">
            <div className="text-[10px] font-bold text-slate-400 uppercase">BEST LAP</div>
            <div className="text-base font-black text-white tabular-nums">{result.bestLapSec.toFixed(1)}s</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded p-2.5">
            <div className="text-[10px] font-bold text-slate-400 uppercase">TOP SPEED</div>
            <div className="text-base font-black text-cyan-300 tabular-nums">{result.topSpeedKmh} km/h</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded p-2.5">
            <div className="text-[10px] font-bold text-slate-400 uppercase">DRIFT SCORE</div>
            <div className="text-base font-black text-amber-300 tabular-nums">{result.driftScore.toLocaleString()}</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded p-2.5">
            <div className="text-[10px] font-bold text-slate-400 uppercase">NEAR MISSES</div>
            <div className="text-base font-black text-pink-400 tabular-nums">{result.nearMisses}</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded p-2.5">
            <div className="text-[10px] font-bold text-slate-400 uppercase">OVERTAKES</div>
            <div className="text-base font-black text-emerald-300 tabular-nums">{result.overtakes}</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded p-2.5">
            <div className="text-[10px] font-bold text-slate-400 uppercase">HEAT ESCAPED</div>
            <div className="text-base font-black text-sky-300 tabular-nums">{result.wantedEscaped}</div>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded p-2.5">
            <div className="text-[10px] font-bold text-slate-400 uppercase">WEAR / DAMAGE</div>
            <div className="text-base font-black text-rose-300 tabular-nums">{result.damagePct}%</div>
          </div>
        </div>

        {/* Rewards Earned */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-md p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="text-xs font-black tracking-widest text-slate-300 uppercase">
              REWARDS EARNED
            </span>
            <div className="flex items-center gap-2">
              {result.cleanRaceBonus && (
                <span className="px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-400 text-cyan-300 text-[10px] font-black">
                  CLEAN DRIVER +300C
                </span>
              )}
              {result.leveledUp && (
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400 text-emerald-300 text-[10px] font-black">
                  LEVEL UP! LVL {result.newLevel}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <div className="flex items-center gap-2">
              <CoinIcon className="w-6 h-6" />
              <span className="text-xl font-black text-amber-300 tabular-nums">
                +{(result.coinsEarned + result.sponsorBonusCoins).toLocaleString()}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <DiamondIcon className="w-6 h-6" />
              <span className="text-xl font-black text-sky-300 tabular-nums">
                +{(result.diamondsEarned + result.sponsorBonusDiamonds).toLocaleString()}
              </span>
            </div>
            <div className="text-sm font-black text-cyan-300 tabular-nums">
              +{result.xpEarned} XP
            </div>
            {result.sponsorCompleted && (
              <span className="text-xs font-bold text-emerald-400">
                (Sponsor Bonus +{result.sponsorBonusCoins}C)
              </span>
            )}
          </div>
        </div>

        {/* Race Standings */}
        <div className="space-y-1.5">
          <div className="text-xs font-black tracking-widest text-slate-400 uppercase">
            FINAL STANDINGS
          </div>
          <div className="divide-y divide-slate-800 bg-slate-900/70 border border-slate-800 rounded-md overflow-hidden">
            {result.standings.map((s) => (
              <div
                key={s.id}
                className={`flex items-center justify-between px-3.5 py-2 text-sm ${
                  s.isPlayer ? 'bg-cyan-500/15 font-bold text-white' : 'text-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 font-black tabular-nums text-cyan-300">#{s.position}</span>
                  <span
                    className="w-2.5 h-2.5 rounded-xs"
                    style={{ backgroundColor: s.color }}
                  />
                  <span>{s.name}</span>
                  <span className="text-xs text-slate-400 hidden sm:inline">· {s.carName}</span>
                </div>
                <span className="tabular-nums font-semibold">
                  {s.eliminated ? 'ELIMINATED' : `${s.finishTimeSec.toFixed(1)}s`}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={onMainMenu}
            className="py-3 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-extrabold text-sm uppercase tracking-wider flex items-center justify-center gap-2"
          >
            <Home className="w-4 h-4" />
            MAIN MENU
          </button>
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="py-3 rounded-md bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black italic text-sm uppercase tracking-wider flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            PLAY AGAIN
          </button>
        </div>
      </div>
    </div>
  );
};
