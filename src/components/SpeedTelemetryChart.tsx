import React, { useId, useMemo } from 'react';
import * as d3 from 'd3';
import { computeSpeedTelemetryStats, SpeedSample, TELEMETRY_WINDOW_SEC } from '../game/telemetryChart';

interface SpeedTelemetryChartProps {
  samples: SpeedSample[];
  currentTimeSec: number;
  nitroActive?: boolean;
  compact?: boolean;
}

const CHART_W = 248;
const CHART_H = 50;
const PAD = { top: 6, right: 6, bottom: 11, left: 26 };

export const SpeedTelemetryChart: React.FC<SpeedTelemetryChartProps> = ({
  samples,
  currentTimeSec,
  nitroActive = false,
  compact = false,
}) => {
  const gradId = useId().replace(/:/g, '');
  const stats = useMemo(() => computeSpeedTelemetryStats(samples), [samples]);

  const { linePath, areaPath, yTicks, latestPt, yMaxLabel } = useMemo(() => {
    const innerEnd = Math.max(TELEMETRY_WINDOW_SEC, currentTimeSec);
    const tEnd = currentTimeSec > 0 ? Math.max(samples[samples.length - 1]?.t ?? 0, currentTimeSec) : TELEMETRY_WINDOW_SEC;
    const tStart = currentTimeSec > TELEMETRY_WINDOW_SEC ? tEnd - TELEMETRY_WINDOW_SEC : 0;
    const domainEnd = currentTimeSec > TELEMETRY_WINDOW_SEC ? tEnd : Math.max(TELEMETRY_WINDOW_SEC, innerEnd);

    const maxSample = samples.reduce((acc, s) => (s.speedKmh > acc ? s.speedKmh : acc), 0);
    const yMax = Math.max(120, Math.ceil((maxSample + 20) / 40) * 40);

    const xScale = d3
      .scaleLinear()
      .domain([tStart, domainEnd])
      .range([PAD.left, CHART_W - PAD.right]);

    const yScale = d3
      .scaleLinear()
      .domain([0, yMax])
      .range([CHART_H - PAD.bottom, PAD.top]);

    const plotted =
      samples.length >= 2
        ? samples
        : samples.length === 1
          ? [
              { t: Math.max(tStart, samples[0].t - 0.15), speedKmh: samples[0].speedKmh },
              samples[0],
            ]
          : [
              { t: tStart, speedKmh: 0 },
              { t: domainEnd, speedKmh: 0 },
            ];

    const lineGen = d3
      .line<SpeedSample>()
      .x((d) => xScale(d.t))
      .y((d) => yScale(d.speedKmh))
      .curve(d3.curveMonotoneX);

    const areaGen = d3
      .area<SpeedSample>()
      .x((d) => xScale(d.t))
      .y0(yScale(0))
      .y1((d) => yScale(d.speedKmh))
      .curve(d3.curveMonotoneX);

    const rawTicks = yScale.ticks(3).filter((v) => v >= 0 && v <= yMax);
    const tickRows = (rawTicks.length >= 2 ? rawTicks : [0, Math.round(yMax / 2), yMax]).map((val) => ({
      value: val,
      y: yScale(val),
    }));

    const last = plotted[plotted.length - 1];
    return {
      linePath: lineGen(plotted) ?? '',
      areaPath: areaGen(plotted) ?? '',
      yTicks: tickRows,
      latestPt: { x: xScale(last.t), y: yScale(last.speedKmh) },
      yMaxLabel: yMax,
    };
  }, [samples, currentTimeSec]);

  const strokeColor = nitroActive ? '#f472b6' : '#22d3ee';

  return (
    <div
      data-testid="speed-telemetry-chart"
      aria-label="10-second speed telemetry line chart"
      className={`pointer-events-none bg-[#070c18]/70 border border-cyan-400/35 rounded-md shadow-lg ${
        compact ? 'w-[184px] px-2 py-0.5' : 'w-[262px] px-2.5 py-1.5'
      }`}
    >
      <div className="flex items-center justify-between gap-2 text-[9px] font-bold tracking-wider uppercase mb-0.5">
        <span className="text-cyan-300/90 truncate">SPEED TRACE · 10S</span>
        <span className="text-slate-300 tabular-nums shrink-0">
          PK <span className="text-white">{stats.peakKmh}</span>
          {!compact && (
            <>
              {' '}· AVG <span className="text-cyan-200">{stats.avgKmh}</span>
            </>
          )}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${CHART_W} ${CHART_H}`}
        className={`w-full block ${compact ? 'h-[30px]' : 'h-[48px]'}`}
        role="img"
        aria-label={`Speed over last 10 seconds, peak ${stats.peakKmh} km/h, scale 0 to ${yMaxLabel} km/h`}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.34" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {yTicks.map((tick) => (
          <g key={tick.value}>
            <line
              x1={PAD.left}
              x2={CHART_W - PAD.right}
              y1={tick.y}
              y2={tick.y}
              stroke="rgba(148, 163, 184, 0.18)"
              strokeDasharray="2 2"
              strokeWidth="0.75"
            />
            <text
              x={PAD.left - 3}
              y={tick.y + 2.5}
              textAnchor="end"
              fill="rgba(148, 163, 184, 0.85)"
              fontSize="7"
              fontWeight="700"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {tick.value}
            </text>
          </g>
        ))}

        {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        <circle
          cx={latestPt.x}
          cy={latestPt.y}
          r="2.3"
          fill="#ffffff"
          stroke={strokeColor}
          strokeWidth="1.2"
        />

        <text
          x={PAD.left}
          y={CHART_H - 1.5}
          textAnchor="start"
          fill="rgba(148, 163, 184, 0.72)"
          fontSize="6.5"
          fontWeight="700"
        >
          -10s
        </text>
        <text
          x={(PAD.left + CHART_W - PAD.right) / 2}
          y={CHART_H - 1.5}
          textAnchor="middle"
          fill="rgba(148, 163, 184, 0.72)"
          fontSize="6.5"
          fontWeight="700"
        >
          -5s
        </text>
        <text
          x={CHART_W - PAD.right}
          y={CHART_H - 1.5}
          textAnchor="end"
          fill="rgba(103, 232, 249, 0.9)"
          fontSize="6.5"
          fontWeight="700"
        >
          NOW
        </text>
      </svg>
    </div>
  );
};
