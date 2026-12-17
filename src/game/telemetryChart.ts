export interface SpeedSample {
  t: number;
  speedKmh: number;
}

export interface SpeedTelemetryStats {
  currentKmh: number;
  peakKmh: number;
  avgKmh: number;
  minKmh: number;
}

export const TELEMETRY_WINDOW_SEC = 10;

export function appendSpeedSample(
  history: SpeedSample[],
  timeSec: number,
  speedKmh: number,
  windowSec = TELEMETRY_WINDOW_SEC,
): SpeedSample[] {
  if (!Number.isFinite(timeSec) || !Number.isFinite(speedKmh)) return history;
  const clampedTime = Math.max(0, timeSec);
  const clampedSpeed = Math.max(0, Math.round(speedKmh));

  // Reset history if race restarted or time jumped backward
  if (history.length === 0 || clampedTime < history[history.length - 1].t - 0.4) {
    return [{ t: clampedTime, speedKmh: clampedSpeed }];
  }

  const next = history.slice();
  const last = next[next.length - 1];
  if (Math.abs(clampedTime - last.t) < 0.015) {
    next[next.length - 1] = { t: clampedTime, speedKmh: clampedSpeed };
  } else {
    next.push({ t: clampedTime, speedKmh: clampedSpeed });
  }

  const cutoff = clampedTime - windowSec;
  if (cutoff <= 0) {
    return next;
  }

  let firstInWindowIdx = next.findIndex((s) => s.t >= cutoff);
  if (firstInWindowIdx <= 0) {
    return firstInWindowIdx === -1 ? next.slice(-1) : next;
  }

  // Interpolate a smooth left-edge anchor point at exact `cutoff`
  const before = next[firstInWindowIdx - 1];
  const after = next[firstInWindowIdx];
  const span = after.t - before.t;
  const alpha = span > 0.0001 ? (cutoff - before.t) / span : 1;
  const anchorSpeed = Math.round(before.speedKmh + (after.speedKmh - before.speedKmh) * alpha);

  return [{ t: cutoff, speedKmh: anchorSpeed }, ...next.slice(firstInWindowIdx)];
}

export function computeSpeedTelemetryStats(history: SpeedSample[]): SpeedTelemetryStats {
  if (history.length === 0) {
    return { currentKmh: 0, peakKmh: 0, avgKmh: 0, minKmh: 0 };
  }
  let peakKmh = -Infinity;
  let minKmh = Infinity;
  let sum = 0;
  for (let i = 0; i < history.length; i++) {
    const v = history[i].speedKmh;
    if (v > peakKmh) peakKmh = v;
    if (v < minKmh) minKmh = v;
    sum += v;
  }
  return {
    currentKmh: history[history.length - 1].speedKmh,
    peakKmh,
    avgKmh: Math.round(sum / history.length),
    minKmh,
  };
}
