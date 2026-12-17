import test from 'node:test';
import assert from 'node:assert/strict';
import { appendSpeedSample, computeSpeedTelemetryStats, SpeedSample } from './telemetryChart';

test('appendSpeedSample maintains a rolling 10-second window with left-edge anchor', () => {
  let samples: SpeedSample[] = [];
  for (let t = 0; t <= 14; t += 1) {
    samples = appendSpeedSample(samples, t, t * 20, 10);
  }
  assert.equal(samples[0].t, 4);
  assert.equal(samples[0].speedKmh, 80);
  assert.equal(samples[samples.length - 1].t, 14);
  assert.equal(samples[samples.length - 1].speedKmh, 280);
});

test('appendSpeedSample resets cleanly when race restarts (time jumps back)', () => {
  let samples: SpeedSample[] = [
    { t: 5, speedKmh: 120 },
    { t: 9, speedKmh: 210 },
  ];
  samples = appendSpeedSample(samples, 0.1, 18, 10);
  assert.equal(samples.length, 1);
  assert.equal(samples[0].t, 0.1);
  assert.equal(samples[0].speedKmh, 18);
});

test('computeSpeedTelemetryStats summarizes peak, min, average, and current speed', () => {
  const stats = computeSpeedTelemetryStats([
    { t: 1, speedKmh: 80 },
    { t: 2, speedKmh: 160 },
    { t: 3, speedKmh: 120 },
  ]);
  assert.equal(stats.currentKmh, 120);
  assert.equal(stats.peakKmh, 160);
  assert.equal(stats.minKmh, 80);
  assert.equal(stats.avgKmh, 120);
});
