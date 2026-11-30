import React, { useMemo, useState } from 'react';
import { MacroObservation } from '../types/macroData';

interface CurrencyBarChartProps {
  data: MacroObservation[];
  height?: number;
}

function computeSymmetricTicks(minVal: number, maxVal: number): { min: number; max: number; ticks: number[] } {
  const absMax = Math.max(Math.abs(minVal), Math.abs(maxVal), 4);
  let step = 2;
  if (absMax > 12) step = 5;
  else if (absMax > 6) step = 3;

  const niceMax = Math.ceil(Math.max(maxVal, 0) / step) * step || step;
  const niceMin = Math.floor(Math.min(minVal, 0) / step) * step;

  const ticks: number[] = [];
  for (let v = niceMin; v <= niceMax + 0.001; v += step) {
    ticks.push(Number(v.toFixed(2)));
  }
  if (!ticks.includes(0)) {
    ticks.push(0);
    ticks.sort((a, b) => a - b);
  }
  return { min: niceMin, max: niceMax, ticks };
}

export const CurrencyBarChart: React.FC<CurrencyBarChartProps> = ({ data, height = 310 }) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const svgWidth = 860;
  const svgHeight = height;
  const margin = { top: 24, right: 24, bottom: 52, left: 68 };
  const plotWidth = svgWidth - margin.left - margin.right;
  const plotHeight = svgHeight - margin.top - margin.bottom;

  const { yMin, yMax, yTicks } = useMemo(() => {
    const vals = data
      .map((d) => d.annualSpotChangePct)
      .filter((v): v is number => v !== null && Number.isFinite(v));
    if (vals.length === 0) {
      return { yMin: -6, yMax: 12, yTicks: [-6, -3, 0, 3, 6, 9, 12] };
    }
    const rawMin = Math.min(0, ...vals);
    const rawMax = Math.max(0, ...vals);
    const { min, max, ticks } = computeSymmetricTicks(rawMin - 1, rawMax + 1);
    return { yMin: min, yMax: max, yTicks: ticks };
  }, [data]);

  const yForValue = (val: number): number => {
    const ratio = (val - yMin) / (yMax - yMin || 1);
    return margin.top + plotHeight - ratio * plotHeight;
  };

  const zeroY = yForValue(0);
  const slotWidth = data.length > 0 ? plotWidth / data.length : plotWidth;
  const barWidth = Math.min(34, Math.max(14, slotWidth * 0.54));

  const hoveredItem = hoveredIndex !== null ? data[hoveredIndex] : null;
  const hoverXPercent =
    hoveredIndex !== null && data.length > 0
      ? ((margin.left + slotWidth * (hoveredIndex + 0.5)) / svgWidth) * 100
      : 50;

  return (
    <div className="relative w-full select-none">
      {/* Legend */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#42546D]">
          <div className="flex items-center gap-2">
            <span className="inline-block h-3 w-3 rounded-[1px] bg-[#C24B42]" aria-hidden="true" />
            <span className="font-medium text-[#0F1E36]">
              Positive (+%): USD/INR rise / INR depreciation
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-block h-3 w-3 rounded-[1px] bg-[#16796F]" aria-hidden="true" />
            <span className="font-medium text-[#0F1E36]">
              Negative (−%): USD/INR fall / INR appreciation
            </span>
          </div>
        </div>
        <span className="text-[11px] text-[#42546D]">
          Measured from year-end spot rate
        </span>
      </div>

      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto overflow-visible"
          role="img"
          aria-label="Annual USD/INR percentage change bar chart with zero baseline"
          onMouseLeave={() => setHoveredIndex(null)}
        >
          {/* Horizontal gridlines */}
          {yTicks.map((tick) => {
            const y = yForValue(tick);
            const isZero = tick === 0;
            return (
              <g key={tick}>
                <line
                  x1={margin.left}
                  y1={y}
                  x2={margin.left + plotWidth}
                  y2={y}
                  stroke={isZero ? '#0F1E36' : '#E2DDD4'}
                  strokeOpacity={isZero ? 0.55 : 1}
                  strokeWidth={isZero ? '1.5' : '1'}
                />
                <text
                  x={margin.left - 10}
                  y={y + 4}
                  textAnchor="end"
                  className={`text-[11px] ${isZero ? 'fill-[#0F1E36] font-semibold' : 'fill-[#42546D]'}`}
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {tick > 0 ? `+${tick}%` : `${tick}%`}
                </text>
              </g>
            );
          })}

          {/* Y-axis label */}
          <text
            x={16}
            y={margin.top + plotHeight / 2}
            textAnchor="middle"
            transform={`rotate(-90 16 ${margin.top + plotHeight / 2})`}
            className="fill-[#42546D] text-[11px] font-medium"
          >
            Annual Spot Change (%)
          </text>

          {/* Bars and X-axis labels */}
          {data.map((obs, idx) => {
            const centerX = margin.left + slotWidth * (idx + 0.5);
            const barX = centerX - barWidth / 2;
            const val = obs.annualSpotChangePct;
            const isHovered = hoveredIndex === idx;

            let barTop = zeroY;
            let barHeight = 0;
            if (val !== null) {
              const valY = yForValue(val);
              barTop = Math.min(zeroY, valY);
              barHeight = Math.max(1.5, Math.abs(valY - zeroY));
            }

            const fillColor =
              val === null ? '#CBD5E1' : val >= 0 ? '#C24B42' : '#16796F';

            return (
              <g
                key={obs.year}
                onMouseEnter={() => setHoveredIndex(idx)}
                className="cursor-crosshair"
              >
                {/* Invisible hit column for easy hover */}
                <rect
                  x={margin.left + slotWidth * idx}
                  y={margin.top}
                  width={slotWidth}
                  height={plotHeight}
                  fill={isHovered ? '#0F1E36' : 'transparent'}
                  fillOpacity={isHovered ? 0.04 : 0}
                />

                {val !== null ? (
                  <rect
                    x={barX}
                    y={barTop}
                    width={barWidth}
                    height={barHeight}
                    rx={1.5}
                    fill={fillColor}
                    fillOpacity={isHovered ? 1 : 0.88}
                  />
                ) : (
                  <text
                    x={centerX}
                    y={zeroY - 6}
                    textAnchor="middle"
                    className="fill-[#64748B] text-[10px]"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    n/a
                  </text>
                )}

                <text
                  x={centerX}
                  y={margin.top + plotHeight + 20}
                  textAnchor="middle"
                  className={`text-[11px] ${
                    isHovered ? 'fill-[#0F1E36] font-semibold' : 'fill-[#42546D]'
                  }`}
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {obs.year}
                </text>
              </g>
            );
          })}

          {/* X-axis label */}
          <text
            x={margin.left + plotWidth / 2}
            y={svgHeight - 8}
            textAnchor="middle"
            className="fill-[#42546D] text-[11px] font-medium"
          >
            Year
          </text>
        </svg>

        {/* Tooltip */}
        {hoveredItem && (
          <div
            className="pointer-events-none absolute top-3 z-20 w-64 rounded border border-[#D4CEC3] bg-[#FFFFFF]/96 p-3 shadow-md backdrop-blur-xs"
            style={{
              left: hoverXPercent > 58 ? undefined : `calc(${hoverXPercent}% + 14px)`,
              right: hoverXPercent > 58 ? `calc(${100 - hoverXPercent}% + 14px)` : undefined,
            }}
          >
            <div className="border-b border-[#E2DDD4] pb-1.5 mb-2 flex items-baseline justify-between">
              <span className="font-mono text-xs font-semibold text-[#0F1E36] tabular-nums">
                {hoveredItem.year}
              </span>
              <span className="text-[11px] font-medium text-[#42546D]">
                {hoveredItem.annualSpotChangePct === null
                  ? 'Base year (no prior YoY)'
                  : hoveredItem.annualSpotChangePct >= 0
                  ? 'INR Depreciation'
                  : 'INR Appreciation'}
              </span>
            </div>
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#42546D]">Annual USD/INR Change</span>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    hoveredItem.annualSpotChangePct === null
                      ? 'text-[#64748B]'
                      : hoveredItem.annualSpotChangePct >= 0
                      ? 'text-[#C24B42]'
                      : 'text-[#16796F]'
                  }`}
                >
                  {hoveredItem.annualSpotChangePct === null
                    ? 'Not available'
                    : `${hoveredItem.annualSpotChangePct > 0 ? '+' : ''}${hoveredItem.annualSpotChangePct.toFixed(2)}%`}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#42546D]">Year-End Spot Rate</span>
                <span className="font-mono font-medium text-[#0F1E36] tabular-nums">
                  ₹{hoveredItem.yearEndSpot.toFixed(2)} / USD
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
