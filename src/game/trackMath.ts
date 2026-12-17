import { TrackDefinition, TrackWaypoint } from '../types/game';

export interface TrackSample {
  x: number;
  z: number;
  tx: number; // unit tangent x
  tz: number; // unit tangent z
  nx: number; // unit right-hand normal x
  nz: number; // unit right-hand normal z
  distance: number; // cumulative arc length from start
  curvature: number; // signed turn rate
  zone: NonNullable<TrackWaypoint['zone']>;
}

export interface TrackSplineData {
  track: TrackDefinition;
  samples: TrackSample[];
  totalLength: number;
  roadHalfWidth: number;
  minimapPoints: Array<{ x: number; y: number }>;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
}

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

export function sampleClosedSpline(
  waypoints: TrackWaypoint[],
  subdivisionsPerSegment = 48,
): Array<{ x: number; z: number }> {
  const n = waypoints.length;
  const raw: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < n; i++) {
    const p0 = waypoints[(i - 1 + n) % n];
    const p1 = waypoints[i];
    const p2 = waypoints[(i + 1) % n];
    const p3 = waypoints[(i + 2) % n];
    for (let s = 0; s < subdivisionsPerSegment; s++) {
      const t = s / subdivisionsPerSegment;
      raw.push({
        x: catmullRom(p0.x, p1.x, p2.x, p3.x, t),
        z: catmullRom(p0.z, p1.z, p2.z, p3.z, t),
      });
    }
  }
  return raw;
}

export function buildTrackSpline(track: TrackDefinition, sampleCount = 720): TrackSplineData {
  const dense = sampleClosedSpline(track.waypoints, 40);
  const denseN = dense.length;
  const cumLen = new Float64Array(denseN + 1);
  for (let i = 0; i < denseN; i++) {
    const a = dense[i];
    const b = dense[(i + 1) % denseN];
    cumLen[i + 1] = cumLen[i] + Math.hypot(b.x - a.x, b.z - a.z);
  }
  const totalLength = cumLen[denseN];

  // Resample at uniform arc length
  const uniformPts: Array<{ x: number; z: number; distance: number }> = [];
  let cursor = 0;
  for (let i = 0; i < sampleCount; i++) {
    const targetDist = (i / sampleCount) * totalLength;
    while (cursor < denseN - 1 && cumLen[cursor + 1] < targetDist) {
      cursor++;
    }
    const segLen = Math.max(1e-6, cumLen[cursor + 1] - cumLen[cursor]);
    const alpha = (targetDist - cumLen[cursor]) / segLen;
    const a = dense[cursor];
    const b = dense[(cursor + 1) % denseN];
    uniformPts.push({
      x: a.x + (b.x - a.x) * alpha,
      z: a.z + (b.z - a.z) * alpha,
      distance: targetDist,
    });
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  const samples: TrackSample[] = uniformPts.map((pt, idx) => {
    const prev = uniformPts[(idx - 1 + sampleCount) % sampleCount];
    const next = uniformPts[(idx + 1) % sampleCount];
    const dx = next.x - prev.x;
    const dz = next.z - prev.z;
    const len = Math.hypot(dx, dz) || 1;
    const tx = dx / len;
    const tz = dz / len;
    // Right-hand normal in XZ plane (when facing forward along +t, right is (-tz, tx))
    const nx = -tz;
    const nz = tx;

    const prev2 = uniformPts[(idx - 2 + sampleCount) % sampleCount];
    const next2 = uniformPts[(idx + 2) % sampleCount];
    const v1x = pt.x - prev2.x;
    const v1z = pt.z - prev2.z;
    const v2x = next2.x - pt.x;
    const v2z = next2.z - pt.z;
    const cross = v1x * v2z - v1z * v2x;
    const denom = (Math.hypot(v1x, v1z) * Math.hypot(v2x, v2z)) || 1;
    const curvature = cross / denom;

    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.z < minZ) minZ = pt.z;
    if (pt.z > maxZ) maxZ = pt.z;

    const wpIdx = Math.floor((idx / sampleCount) * track.waypoints.length) % track.waypoints.length;
    const zone = track.waypoints[wpIdx]?.zone ?? 'city';

    return {
      x: pt.x,
      z: pt.z,
      tx,
      tz,
      nx,
      nz,
      distance: pt.distance,
      curvature,
      zone,
    };
  });

  const spanX = Math.max(1, maxX - minX);
  const spanZ = Math.max(1, maxZ - minZ);
  const scale = Math.max(spanX, spanZ);
  const padX = (scale - spanX) * 0.5;
  const padZ = (scale - spanZ) * 0.5;

  const minimapPoints: Array<{ x: number; y: number }> = [];
  const step = Math.max(1, Math.floor(sampleCount / 80));
  for (let i = 0; i < sampleCount; i += step) {
    const s = samples[i];
    minimapPoints.push({
      x: (s.x - minX + padX) / scale,
      y: (s.z - minZ + padZ) / scale,
    });
  }

  return {
    track,
    samples,
    totalLength,
    roadHalfWidth: track.roadWidth * 0.5,
    minimapPoints,
    bounds: { minX, maxX, minZ, maxZ },
  };
}

export interface TrackProjection {
  sampleIndex: number;
  sample: TrackSample;
  alongDist: number;
  lateralOffset: number;
}

export function projectOntoTrack(
  spline: TrackSplineData,
  x: number,
  z: number,
  hintIndex?: number,
): TrackProjection {
  const { samples } = spline;
  const n = samples.length;
  let bestIdx = 0;
  let bestDistSq = Infinity;

  if (hintIndex !== undefined) {
    // Search local window first
    const windowRadius = 55;
    for (let offset = -windowRadius; offset <= windowRadius; offset++) {
      const idx = ((hintIndex + offset) % n + n) % n;
      const dx = x - samples[idx].x;
      const dz = z - samples[idx].z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = idx;
      }
    }
    // Fallback to global search if far from track hint
    if (bestDistSq > 2500) {
      for (let i = 0; i < n; i++) {
        const dx = x - samples[i].x;
        const dz = z - samples[i].z;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestIdx = i;
        }
      }
    }
  } else {
    for (let i = 0; i < n; i++) {
      const dx = x - samples[i].x;
      const dz = z - samples[i].z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = i;
      }
    }
  }

  const s = samples[bestIdx];
  const rx = x - s.x;
  const rz = z - s.z;
  const lateralOffset = rx * s.nx + rz * s.nz;
  const forwardDelta = rx * s.tx + rz * s.tz;
  const alongDist = ((s.distance + forwardDelta) % spline.totalLength + spline.totalLength) % spline.totalLength;

  return {
    sampleIndex: bestIdx,
    sample: s,
    alongDist,
    lateralOffset,
  };
}

export function getSampleAtDistance(spline: TrackSplineData, dist: number): TrackSample {
  const wrapped = ((dist % spline.totalLength) + spline.totalLength) % spline.totalLength;
  const idx = Math.floor((wrapped / spline.totalLength) * spline.samples.length) % spline.samples.length;
  return spline.samples[idx];
}

export function normalizeToMinimap(
  spline: TrackSplineData,
  x: number,
  z: number,
): { x: number; y: number } {
  const { minX, maxX, minZ, maxZ } = spline.bounds;
  const spanX = Math.max(1, maxX - minX);
  const spanZ = Math.max(1, maxZ - minZ);
  const scale = Math.max(spanX, spanZ);
  const padX = (scale - spanX) * 0.5;
  const padZ = (scale - spanZ) * 0.5;
  return {
    x: (x - minX + padX) / scale,
    y: (z - minZ + padZ) / scale,
  };
}
