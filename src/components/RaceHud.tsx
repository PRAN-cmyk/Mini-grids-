import React, { useEffect, useState } from 'react';
import {
  Camera,
  CloudFog,
  CloudLightning,
  CloudRain,
  Flag,
  Pause,
  ShieldAlert,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CarInputState } from '../game/physics';
import { appendSpeedSample, SpeedSample } from '../game/telemetryChart';
import { GameSettings, RaceTelemetry, WeatherType } from '../types/game';
import { NitroIcon } from './GameLogo';
import { SpeedTelemetryChart } from './SpeedTelemetryChart';

interface RaceHudProps {
  telemetry: RaceTelemetry;
  settings: GameSettings;
  touchInputRef: React.MutableRefObject<CarInputState>;
  onToggleCamera: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onEndFreeroam?: () => void;
}

function formatRaceTime(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${mins}:${rem < 10 ? '0' : ''}${rem.toFixed(1)}`;
}

const WEATHER_LABELS: Record<WeatherType, string> = {
  clear: 'CLEAR',
  rain: 'RAIN',
  heavy_rain: 'HEAVY RAIN',
  fog: 'FOG',
  storm: 'STORM',
};

function renderWeatherIcon(weather: WeatherType) {
  if (weather === 'storm') return <CloudLightning className="w-3 h-3 text-sky-300" />;
  if (weather === 'rain' || weather === 'heavy_rain') {
    return <CloudRain className="w-3 h-3 text-cyan-300" />;
  }
  if (weather === 'fog') return <CloudFog className="w-3 h-3 text-slate-300" />;
  return <Sun className="w-3 h-3 text-amber-300" />;
}

export const RaceHud: React.FC<RaceHudProps> = ({
  telemetry,
  settings,
  touchInputRef,
  onToggleCamera,
  onToggleMute,
  onPause,
  onEndFreeroam,
}) => {
  const [speedHistory, setSpeedHistory] = useState<SpeedSample[]>([]);
  const [viewportWidth, setViewportWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280,
  );

  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (telemetry.countdownValue > 0) {
      if (telemetry.raceTimeSec <= 0.1) {
        setSpeedHistory([]);
      }
      return;
    }
    setSpeedHistory((prev) => appendSpeedSample(prev, telemetry.raceTimeSec, telemetry.speedKmh));
  }, [telemetry.raceTimeSec, telemetry.speedKmh, telemetry.countdownValue]);

  const showTouchControls =
    settings.touchControlsMode === 'always' ||
    (settings.touchControlsMode === 'auto' &&
      typeof window !== 'undefined' &&
      (viewportWidth <= 920 || 'ontouchstart' in window || navigator.maxTouchPoints > 0));

  const setTouchKey = (key: keyof CarInputState, active: boolean) => {
    touchInputRef.current[key] = active;
  };

  const polylinePts = telemetry.minimapPoints
    .map((p) => `${(10 + p.x * 80).toFixed(1)},${(10 + p.y * 80).toFixed(1)}`)
    .join(' ');

  const gearLabel =
    telemetry.gear === 0
      ? 'R'
      : `${settings.transmission === 'manual' ? 'M' : 'A'}${telemetry.gear}`;

  const isRainy =
    telemetry.weather === 'rain' ||
    telemetry.weather === 'heavy_rain' ||
    telemetry.weather === 'storm';
  const isHeavyRain = telemetry.weather === 'heavy_rain' || telemetry.weather === 'storm';
  const isFoggy = telemetry.weather === 'fog';

  const compactTouch = settings.touchLayout === 'compact';

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-2.5 sm:p-5 overflow-hidden">
      {/* Dynamic Atmospheric Weather Visual Layers (no backdrop blur) */}
      {isRainy && (
        <div
          aria-hidden="true"
          data-testid="hud-weather-fx"
          data-weather={telemetry.weather}
          className="fixed inset-0 pointer-events-none overflow-hidden"
        >
          {/* Screen-edge wet rain vignette */}
          <div
            className="absolute inset-0"
            style={{
              boxShadow:
                telemetry.weather === 'storm'
                  ? 'inset 0 0 110px rgba(15, 23, 42, 0.52), inset 0 0 46px rgba(56, 189, 248, 0.22)'
                  : isHeavyRain
                    ? 'inset 0 0 90px rgba(14, 165, 233, 0.22)'
                    : 'inset 0 0 65px rgba(14, 165, 233, 0.14)',
            }}
          />
          {/* Primary fast rain streak plane */}
          <div
            className="hud-rain-layer-fast absolute -inset-[28%]"
            style={{
              opacity: telemetry.weather === 'storm' ? 0.42 : isHeavyRain ? 0.36 : 0.2,
              backgroundImage: `repeating-linear-gradient(${
                telemetry.weather === 'storm' ? '104deg' : isHeavyRain ? '101deg' : '98deg'
              }, transparent 0px, transparent 34px, rgba(186, 230, 253, 0.38) 34px, rgba(186, 230, 253, 0.38) 35.5px, transparent 35.5px, transparent 78px)`,
              backgroundSize: '120px 180px',
            }}
          />
          {/* Secondary dense diagonal rain streaks for heavy rain / storm */}
          {isHeavyRain && (
            <div
              className="hud-rain-layer-slow absolute -inset-[28%]"
              style={{
                opacity: telemetry.weather === 'storm' ? 0.32 : 0.26,
                backgroundImage:
                  'repeating-linear-gradient(106deg, transparent 0px, transparent 22px, rgba(224, 242, 254, 0.32) 22px, rgba(224, 242, 254, 0.32) 23px, transparent 23px, transparent 54px)',
                backgroundSize: '96px 150px',
              }}
            />
          )}
        </div>
      )}

      {isFoggy && (
        <div
          aria-hidden="true"
          data-testid="hud-weather-fx"
          data-weather={telemetry.weather}
          className="fixed inset-0 pointer-events-none overflow-hidden"
        >
          {/* Upper/horizon atmospheric fog veil */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(203, 213, 225, 0.24) 0%, rgba(148, 163, 184, 0.15) 38%, rgba(148, 163, 184, 0.04) 68%, rgba(203, 213, 225, 0.12) 100%)',
              boxShadow: 'inset 0 0 110px rgba(203, 213, 225, 0.24)',
            }}
          />
          {/* Subtle drifting mist layer */}
          <div
            className="hud-fog-drift absolute -inset-x-[15%] top-[14%] h-[42%]"
            style={{
              background:
                'radial-gradient(ellipse at 50% 50%, rgba(226, 232, 240, 0.18) 0%, rgba(148, 163, 184, 0.08) 45%, transparent 75%)',
            }}
          />
        </div>
      )}

      {/* Top Row: Telemetry + Minimap | Wanted / Drift Center | Utility Buttons */}
      <div className="flex items-start justify-between gap-2 relative z-10">
        {/* Top-Left Cluster */}
        <div className="flex items-start gap-2.5">
          <div className="bg-[#070c18]/90 border border-cyan-400/35 rounded-md px-2.5 sm:px-3.5 py-1.5 sm:py-2 shadow-lg space-y-1">
            <div className="flex items-baseline gap-2.5 sm:gap-4">
              <div>
                <div className="text-[9px] sm:text-[10px] font-bold tracking-widest text-cyan-300 uppercase">
                  POS
                </div>
                <div className="text-2xl sm:text-4xl font-black italic text-white tabular-nums hud-text-shadow leading-none">
                  {telemetry.position}
                  <span className="text-xs sm:text-base text-slate-400 font-bold not-italic">
                    /{telemetry.totalRacers}
                  </span>
                </div>
              </div>
              <div className="h-7 sm:h-9 w-px bg-slate-700/80" />
              <div>
                <div className="text-[9px] sm:text-[10px] font-bold tracking-widest text-pink-400 uppercase">
                  {telemetry.mode === 'freeroam' ? 'ROAM' : 'LAP'}
                </div>
                <div className="text-xl sm:text-3xl font-black italic text-white tabular-nums hud-text-shadow leading-none">
                  {telemetry.mode === 'freeroam' ? (
                    'FREE'
                  ) : (
                    <>
                      {telemetry.lap}
                      <span className="text-xs sm:text-base text-slate-400 font-bold not-italic">
                        /{telemetry.totalLaps}
                      </span>
                    </>
                  )}
                </div>
              </div>
              <div className="h-7 sm:h-9 w-px bg-slate-700/80 hidden sm:block" />
              <div className="hidden sm:block">
                <div className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                  {telemetry.modeTimerSec !== undefined ? 'TIMER' : 'TIME'}
                </div>
                <div
                  className={`text-xl font-bold tabular-nums leading-tight ${
                    telemetry.modeTimerSec !== undefined && telemetry.modeTimerSec < 10
                      ? 'text-rose-400'
                      : 'text-slate-100'
                  }`}
                >
                  {telemetry.modeTimerSec !== undefined
                    ? `${Math.max(0, telemetry.modeTimerSec).toFixed(1)}s`
                    : formatRaceTime(telemetry.raceTimeSec)}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-1.5 sm:gap-2.5 text-[10px] font-bold border-t border-slate-800/90 pt-1">
              <span className="text-amber-300 uppercase tracking-wider truncate max-w-[78px] sm:max-w-[155px]">
                {telemetry.objectiveLabel}
              </span>
              <span
                data-testid="hud-weather-badge"
                className="inline-flex items-center gap-1 text-slate-200 uppercase tracking-wider shrink-0"
              >
                {renderWeatherIcon(telemetry.weather)}
                <span className="hidden sm:inline">{WEATHER_LABELS[telemetry.weather]}</span>
              </span>
              <span className="text-slate-400 tabular-nums shrink-0">{telemetry.fps} FPS</span>
            </div>
          </div>

          {/* Live Track Minimap */}
          {telemetry.minimapPoints.length > 0 && (
            <div className="hidden md:block bg-[#070c18]/88 border border-slate-700/70 rounded-md p-1.5 w-24 h-24">
              <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
                <polygon
                  points={polylinePts}
                  fill="none"
                  stroke="#334155"
                  strokeWidth="5"
                  strokeLinejoin="round"
                />
                <polygon
                  points={polylinePts}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                {telemetry.repairNormPositions.map((rz, i) => (
                  <rect
                    key={`rz-${i}`}
                    x={10 + rz.x * 80 - 2.2}
                    y={10 + rz.y * 80 - 2.2}
                    width="4.4"
                    height="4.4"
                    fill="#10b981"
                  />
                ))}
                {telemetry.policeNormPositions.map((pp, i) => (
                  <circle
                    key={`pol-${i}`}
                    cx={10 + pp.x * 80}
                    cy={10 + pp.y * 80}
                    r="2.8"
                    fill="#ef4444"
                    stroke="#3b82f6"
                    strokeWidth="1"
                  />
                ))}
                {telemetry.rivalNormPositions.map((rp, i) => (
                  <circle
                    key={`riv-${i}`}
                    cx={10 + rp.x * 80}
                    cy={10 + rp.y * 80}
                    r={rp.isBoss ? '4.0' : '3.0'}
                    fill={rp.color}
                    stroke="#020617"
                    strokeWidth="1"
                  />
                ))}
                <circle
                  cx={10 + telemetry.playerNormPos.x * 80}
                  cy={10 + telemetry.playerNormPos.y * 80}
                  r="4.5"
                  fill="#00e5ff"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
              </svg>
            </div>
          )}
        </div>

        {/* Top-Center: Wanted Stars & Police Radar / Drift Combo / Compact Mobile Speed */}
        <div className="flex flex-col items-center gap-1.5">
          {/* Mobile Compact Speedometer */}
          <div className="sm:hidden bg-[#070c18]/90 border border-cyan-400/40 rounded-md px-2 py-1 flex items-center gap-1.5">
            <span
              data-testid="hud-speed-value-mobile"
              className="text-lg font-black italic text-white tabular-nums leading-none"
            >
              {telemetry.speedKmh}
            </span>
            <span className="text-[9px] font-bold text-cyan-300">{gearLabel}</span>
            <div className="w-7 h-1.5 bg-slate-900 rounded-xs overflow-hidden border border-slate-700">
              <div
                className={`h-full ${telemetry.nitroActive ? 'bg-pink-500' : 'bg-cyan-400'}`}
                style={{ width: `${Math.max(0, Math.min(100, telemetry.nitro))}%` }}
              />
            </div>
          </div>

          {/* Police Pursuit Heat Bar */}
          {telemetry.wantedLevel > 0 && (
            <div className="bg-[#090d1a]/92 border border-rose-500/70 rounded-md px-3 py-1.5 shadow-lg min-w-[180px] sm:min-w-[240px]">
              <div className="flex items-center justify-between gap-2 text-[11px] font-black uppercase">
                <span className="text-rose-400 flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  HEAT {'★'.repeat(telemetry.wantedLevel)}
                </span>
                <span className="text-sky-300 text-[10px]">
                  {telemetry.policeUnitsCount} UNITS {telemetry.helicopterActive ? '· CHOPPER' : ''}
                </span>
              </div>
              <div className="mt-1 grid grid-cols-2 gap-1.5 text-[9px] font-bold">
                <div>
                  <div className="text-emerald-300">ESCAPE {Math.round(telemetry.escapeProgress * 100)}%</div>
                  <div className="h-1 bg-slate-900 rounded-xs overflow-hidden mt-0.5">
                    <div className="h-full bg-emerald-400" style={{ width: `${telemetry.escapeProgress * 100}%` }} />
                  </div>
                </div>
                <div>
                  <div className="text-rose-400">BUSTED {Math.round(telemetry.bustedProgress * 100)}%</div>
                  <div className="h-1 bg-slate-900 rounded-xs overflow-hidden mt-0.5">
                    <div className="h-full bg-rose-500" style={{ width: `${telemetry.bustedProgress * 100}%` }} />
                  </div>
                </div>
              </div>
              {telemetry.policeCallout && (
                <div className="mt-1 text-[10px] font-bold text-amber-300 text-center truncate">
                  {telemetry.policeCallout}
                </div>
              )}
            </div>
          )}

          {/* Active Drift Score Banner */}
          {(telemetry.currentDriftPoints > 0 || telemetry.mode === 'drift') && (
            <div className="bg-[#070c18]/90 border border-amber-400/60 rounded px-3 py-1 text-center">
              <div className="text-[10px] font-black text-amber-300 uppercase tracking-wider">
                DRIFT TOTAL {telemetry.driftScore.toLocaleString()}
                {telemetry.currentDriftPoints > 0 &&
                  ` (+${telemetry.currentDriftPoints} ×${telemetry.driftMultiplier.toFixed(1)})`}
              </div>
            </div>
          )}
        </div>

        {/* Top-Right Compact Utility Buttons */}
        <div className="flex items-center gap-1 sm:gap-2 pointer-events-auto shrink-0">
          {telemetry.mode === 'freeroam' && onEndFreeroam && (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onEndFreeroam();
              }}
              className="px-2 h-8 sm:h-10 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] uppercase flex items-center gap-1"
            >
              <Flag className="w-3.5 h-3.5" />
              FINISH
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleCamera();
            }}
            aria-label={`Switch Camera (${settings.cameraMode})`}
            title="Camera [C]"
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-md bg-[#070c18]/88 border border-slate-700 hover:border-cyan-400 text-slate-100 flex items-center justify-center transition-colors"
          >
            <Camera className="w-4 h-4" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={settings.sfxEnabled ? 'Mute Audio' : 'Unmute Audio'}
            title="Mute [M]"
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-md bg-[#070c18]/88 border border-slate-700 hover:border-cyan-400 text-slate-100 flex items-center justify-center transition-colors"
          >
            {settings.sfxEnabled ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4 text-rose-400" />
            )}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Pause Race"
            title="Pause [Esc / P]"
            className="w-8 h-8 sm:w-10 sm:h-10 rounded-md bg-[#070c18]/88 border border-slate-700 hover:border-pink-400 text-slate-100 flex items-center justify-center transition-colors"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Center Banners */}
      <div className="flex flex-col items-center justify-center pointer-events-none relative z-10">
        {telemetry.countdownValue > 0 && (
          <div
            key={telemetry.countdownValue}
            className="animate-countdown text-7xl sm:text-8xl font-black italic text-cyan-300 hud-text-shadow"
          >
            {telemetry.countdownValue}
          </div>
        )}
        {telemetry.wrongWay && (
          <div className="bg-rose-600/95 border border-rose-300 px-5 py-1.5 rounded text-lg font-black tracking-widest uppercase text-white shadow-xl">
            WRONG WAY · PRESS [R] TO RESET
          </div>
        )}
        {telemetry.lapBannerText && telemetry.countdownValue <= 0 && !telemetry.wrongWay && (
          <div className="animate-countdown bg-[#070c18]/92 border border-cyan-400/60 px-5 py-1.5 rounded-md text-xl sm:text-3xl font-black italic tracking-wider text-cyan-300 hud-text-shadow">
            {telemetry.lapBannerText}
          </div>
        )}
      </div>

      {/* Bottom Section: Compact Mobile Chart above Touch Row + Desktop Bottom Bar with Centered D3 Speed Chart */}
      <div className="flex flex-col gap-1.5 w-full relative z-10">
        {(showTouchControls || typeof window === 'undefined') && (
          <div className="flex justify-center lg:hidden">
            <SpeedTelemetryChart
              samples={speedHistory}
              currentTimeSec={telemetry.raceTimeSec}
              nitroActive={telemetry.nitroActive}
              compact
            />
          </div>
        )}

        <div className="flex items-end justify-between gap-2 w-full">
          {/* Left Touch Steer Pad or Desktop Legend */}
          <div className="flex items-end gap-2">
            {showTouchControls ? (
              <div className="flex items-center gap-1.5 pointer-events-auto">
                <button
                  type="button"
                  aria-label="Steer Left"
                  onPointerDown={() => setTouchKey('steerLeft', true)}
                  onPointerUp={() => setTouchKey('steerLeft', false)}
                  onPointerLeave={() => setTouchKey('steerLeft', false)}
                  onPointerCancel={() => setTouchKey('steerLeft', false)}
                  className={`${compactTouch ? 'w-12 h-12' : 'w-14 h-14 sm:w-16 sm:h-16'} rounded-lg bg-[#070c18]/90 border-2 border-cyan-400/60 active:bg-cyan-500/40 text-white font-black text-xl flex items-center justify-center`}
                >
                  ◀
                </button>
                <button
                  type="button"
                  aria-label="Steer Right"
                  onPointerDown={() => setTouchKey('steerRight', true)}
                  onPointerUp={() => setTouchKey('steerRight', false)}
                  onPointerLeave={() => setTouchKey('steerRight', false)}
                  onPointerCancel={() => setTouchKey('steerRight', false)}
                  className={`${compactTouch ? 'w-12 h-12' : 'w-14 h-14 sm:w-16 sm:h-16'} rounded-lg bg-[#070c18]/90 border-2 border-cyan-400/60 active:bg-cyan-500/40 text-white font-black text-xl flex items-center justify-center`}
                >
                  ▶
                </button>
              </div>
            ) : (
              <div className="text-[11px] font-semibold tracking-wider text-slate-300/85 bg-[#070c18]/80 px-3 py-1.5 rounded border border-slate-800">
                W/↑ Gas · S/↓ Brake · Space Handbrake · Shift Nitro · {settings.transmission === 'manual' ? 'Q/E Shift · ' : ''}R Reset · C Cam
              </div>
            )}
          </div>

          {/* Bottom-Center D3 10s Speed Telemetry Chart (Desktop) */}
          <div className={showTouchControls ? 'hidden lg:flex items-end' : 'hidden sm:flex items-end'}>
            <SpeedTelemetryChart
              samples={speedHistory}
              currentTimeSec={telemetry.raceTimeSec}
              nitroActive={telemetry.nitroActive}
            />
          </div>

        {/* Bottom-Right Cluster: Touch Pedals + Desktop Tachometer/Speedometer */}
        <div className="flex items-end gap-2.5">
          {showTouchControls && (
            <div className="flex items-end gap-1.5 pointer-events-auto">
              {settings.transmission === 'manual' && (
                <div className="flex flex-col gap-1">
                  <button
                    type="button"
                    aria-label="Shift Up"
                    onPointerDown={() => setTouchKey('shiftUp', true)}
                    className="w-10 h-7 rounded bg-slate-800 border border-slate-600 text-xs font-black text-cyan-300"
                  >
                    +G
                  </button>
                  <button
                    type="button"
                    aria-label="Shift Down"
                    onPointerDown={() => setTouchKey('shiftDown', true)}
                    className="w-10 h-7 rounded bg-slate-800 border border-slate-600 text-xs font-black text-amber-300"
                  >
                    -G
                  </button>
                </div>
              )}
              <button
                type="button"
                aria-label="Handbrake"
                onPointerDown={() => setTouchKey('handbrake', true)}
                onPointerUp={() => setTouchKey('handbrake', false)}
                onPointerLeave={() => setTouchKey('handbrake', false)}
                onPointerCancel={() => setTouchKey('handbrake', false)}
                className={`${compactTouch ? 'w-11 h-11' : 'w-12 h-13 sm:w-14 sm:h-14'} rounded-lg bg-amber-950/90 border-2 border-amber-400 active:bg-amber-400 active:text-slate-950 text-amber-200 font-black text-[10px] uppercase`}
              >
                HB
              </button>
              <button
                type="button"
                aria-label="Activate Nitro"
                onPointerDown={() => setTouchKey('nitro', true)}
                onPointerUp={() => setTouchKey('nitro', false)}
                onPointerLeave={() => setTouchKey('nitro', false)}
                onPointerCancel={() => setTouchKey('nitro', false)}
                className={`${compactTouch ? 'w-11 h-11' : 'w-13 h-13 sm:w-16 sm:h-14'} rounded-lg bg-cyan-500/25 border-2 border-cyan-400 active:bg-cyan-400 active:text-slate-950 text-cyan-200 font-black text-[10px] tracking-wider uppercase flex flex-col items-center justify-center`}
              >
                <NitroIcon className="w-4 h-4" />
                <span>NOS</span>
              </button>
              <button
                type="button"
                aria-label="Brake"
                onPointerDown={() => setTouchKey('brake', true)}
                onPointerUp={() => setTouchKey('brake', false)}
                onPointerLeave={() => setTouchKey('brake', false)}
                onPointerCancel={() => setTouchKey('brake', false)}
                className={`${compactTouch ? 'w-12 h-12' : 'w-13 h-13 sm:w-16 sm:h-14'} rounded-lg bg-rose-950/90 border-2 border-rose-500/80 active:bg-rose-500/50 text-rose-200 font-black text-[10px] tracking-wider uppercase`}
              >
                BRK
              </button>
              <button
                type="button"
                aria-label="Accelerate"
                onPointerDown={() => setTouchKey('accelerate', true)}
                onPointerUp={() => setTouchKey('accelerate', false)}
                onPointerLeave={() => setTouchKey('accelerate', false)}
                onPointerCancel={() => setTouchKey('accelerate', false)}
                className={`${compactTouch ? 'w-14 h-12' : 'w-16 h-14 sm:w-20 sm:h-16'} rounded-lg bg-emerald-950/90 border-2 border-emerald-400 active:bg-emerald-500/50 text-emerald-200 font-black text-xs tracking-wider uppercase`}
              >
                GAS
              </button>
            </div>
          )}

          {/* Desktop/Tablet Speedometer + RPM + Assists + Nitro + Damage */}
          <div className="hidden sm:block bg-[#070c18]/90 border border-cyan-400/40 rounded-md px-4 py-2.5 min-w-[235px] shadow-xl space-y-2">
            <div className="flex items-baseline justify-between gap-3">
              <div className="flex items-baseline gap-1.5">
                <span
                  data-testid="hud-speed-value"
                  className="text-4xl sm:text-5xl font-black italic text-white tabular-nums hud-text-shadow leading-none"
                >
                  {telemetry.speedKmh}
                </span>
                <span className="text-[11px] font-bold tracking-widest text-cyan-300">KM/H</span>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-bold text-slate-400 uppercase">GEAR</div>
                <div className="text-xl font-black text-amber-400 tabular-nums leading-none">
                  {gearLabel}
                </div>
              </div>
            </div>

            {/* RPM Bar */}
            <div>
              <div className="flex justify-between text-[9px] font-bold text-slate-400 mb-0.5 tabular-nums">
                <span>RPM {telemetry.rpm.toLocaleString()}</span>
                <span className="flex items-center gap-1">
                  {telemetry.absActive && <span className="text-amber-400">ABS</span>}
                  {telemetry.tcActive && <span className="text-emerald-400">TC</span>}
                  {telemetry.handbrakeActive && <span className="text-rose-400">HB</span>}
                </span>
              </div>
              <div className="h-1.5 w-full bg-slate-900 rounded-xs overflow-hidden flex gap-0.5">
                {Array.from({ length: 12 }).map((_, i) => {
                  const active = telemetry.rpmNorm * 12 > i;
                  const segColor =
                    i >= 10 ? 'bg-rose-500' : i >= 7 ? 'bg-amber-400' : 'bg-cyan-400';
                  return (
                    <div
                      key={i}
                      className={`flex-1 h-full ${active ? segColor : 'bg-slate-800'}`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Nitro Gauge */}
            <div>
              <div className="flex items-center justify-between text-[10px] font-bold tracking-widest uppercase mb-0.5">
                <span className="text-cyan-300 flex items-center gap-1">
                  <NitroIcon className="w-3 h-3" /> NITRO
                </span>
                <div className="flex items-center gap-1.5">
                  {telemetry.slipstreamActive && (
                    <span
                      data-testid="hud-slipstream-badge"
                      className="px-1.5 rounded-xs bg-amber-400/20 border border-amber-400/70 text-[9px] font-black text-amber-300"
                    >
                      SLIPSTREAM
                    </span>
                  )}
                  <span className="text-slate-300 tabular-nums">{telemetry.nitro}%</span>
                </div>
              </div>
              <div className="h-1.5 w-full bg-slate-900 rounded-xs overflow-hidden border border-slate-700">
                <div
                  className={`h-full transition-all duration-75 ${
                    telemetry.nitroActive ? 'bg-pink-500' : 'bg-cyan-400'
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, telemetry.nitro))}%` }}
                />
              </div>
            </div>

            {/* Damage Indicator */}
            <div className="flex items-center justify-between text-[10px] font-bold">
              <span className="text-slate-400">DAMAGE</span>
              <div className="flex items-center gap-2">
                <div className="w-24 h-1.5 bg-slate-900 rounded-xs overflow-hidden">
                  <div
                    className={`h-full ${
                      telemetry.damagePct > 65
                        ? 'bg-rose-500'
                        : telemetry.damagePct > 30
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                    }`}
                    style={{ width: `${Math.max(2, telemetry.damagePct)}%` }}
                  />
                </div>
                <span className="tabular-nums text-slate-300">{telemetry.damagePct}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
  );
};
