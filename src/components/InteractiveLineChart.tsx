import React, { useMemo, useRef, useState } from 'react';

export interface LineSeries {
  id: string;
  label: string;
  color: string;
  dashed?: boolean;
  strokeWidth?: number;
  areaFill?: string;
  values: (number | null)[];
}

export interface ReferenceLineConfig {
  value: number;
  label: string;
  color?: string;
}

export interface TooltipRow {
  label: string;
  value: string;
  color?: string;
  muted?: boolean;
}

interface InteractiveLineChartProps {
  years: number[];
  series: LineSeries[];
  yAxisLabel: string;
  xAxisLabel?: string;
  height?: number;
  valueFormatter?: (v: number) => string;
  referenceLine?: ReferenceLineConfig;
  getTooltipContent: (index: number) => {
    title: string;
    subtitle?: string;
    rows: TooltipRow[];
    note?: string;
  };
  ariaLabel: string;
}

function computeNiceTicks(minVal: number, maxVal: number, targetCount = 5): { min: number; max: number; ticks: number[] } {
  if (minVal === maxVal) {
    const pad = Math.abs(minVal) * 0.1 || 5;
    minVal -= pad;
    maxVal += pad;
  }
  const range = maxVal - minVal;
  const roughStep = range / (targetCount - 1);
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const residual = roughStep / magnitude;
  let niceStep: number;
  if (residual <= 1.2) niceStep = 1 * magnitude;
  else if (residual <= 2.2) niceStep = 2 * magnitude;
  else if (residual <= 5) niceStep = 5 * magnitude;
  else niceStep = 10 * magnitude;

  const niceMin = Math.floor(minVal / niceStep) * niceStep;
  const niceMax = Math.ceil(maxVal / niceStep) * niceStep;

  const ticks: number[] = [];
  for (let val = niceMin; val <= niceMax + niceStep * 0.001; val += niceStep) {
    ticks.push(Number(val.toFixed(6)));
  }

  return { min: niceMin, max: niceMax, ticks };
}

export const InteractiveLineChart: React.FC<InteractiveLineChartProps> = ({
  years,
  series,
  yAxisLabel,
  xAxisLabel = 'Year',
  height = 360,
  valueFormatter = (v) => v.toFixed(1),
  referenceLine,
  getTooltipContent,
  ariaLabel,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const svgWidth = 860;
  const svgHeight = height;
  const margin = { top: 24, right: 28, bottom: 52, left: 68 };
  const plotWidth = svgWidth - margin.left - margin.right;
  const plotHeight = svgHeight - margin.top - margin.bottom;

  const { yMin, yMax, yTicks } = useMemo(() => {
    const allNums: number[] = [];
    for (const s of series) {
      for (const v of s.values) {
        if (v !== null && Number.isFinite(v)) allNums.push(v);
      }
    }
    if (referenceLine) {
      allNums.push(referenceLine.value);
    }
    if (allNums.length === 0) {
      return { yMin: 0, yMax: 100, yTicks: [0, 25, 50, 75, 100] };
    }
    const rawMin = Math.min(...allNums);
    const rawMax = Math.max(...allNums);
    const padding = (rawMax - rawMin) * 0.08 || 2;
    const { min, max, ticks } = computeNiceTicks(
      Math.max(0, rawMin - padding),
      rawMax + padding,
      5
    );
    return { yMin: min, yMax: max, yTicks: ticks };
  }, [series, referenceLine]);

  const xForIndex = (i: number): number => {
    if (years.length <= 1) return margin.left + plotWidth / 2;
    return margin.left + (i / (years.length - 1)) * plotWidth;
  };

  const yForValue = (val: number): number => {
    const ratio = (val - yMin) / (yMax - yMin || 1);
    return margin.top + plotHeight - ratio * plotHeight;
  };

  const buildSegments = (values: (number | null)[]) => {
    const segments: { points: { x: number; y: number; index: number; val: number }[] }[] = [];
    let current: { x: number; y: number; index: number; val: number }[] = [];

    values.forEach((val, idx) => {
      if (val !== null && Number.isFinite(val)) {
        current.push({ x: xForIndex(idx), y: yForValue(val), index: idx, val });
      } else if (current.length > 0) {
        segments.push({ points: current });
        current = [];
      }
    });
    if (current.length > 0) {
      segments.push({ points: current });
    }
    return segments;
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (years.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * svgWidth;
    const clampedX = Math.max(margin.left, Math.min(margin.left + plotWidth, relX));
    if (years.length === 1) {
      setHoveredIndex(0);
      return;
    }
    const idx = Math.round(((clampedX - margin.left) / plotWidth) * (years.length - 1));
    setHoveredIndex(Math.max(0, Math.min(years.length - 1, idx)));
  };

  const tooltip = hoveredIndex !== null ? getTooltipContent(hoveredIndex) : null;
  const hoverXPercent =
    hoveredIndex !== null && years.length > 0
      ? (xForIndex(hoveredIndex) / svgWidth) * 100
      : 50;

  return (
    <div ref={containerRef} className="relative w-full select-none">
      {/* Legend */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#42546D]">
          {series.map((s) => (
            <div key={s.id} className="flex items-center gap-2">
              <svg width="24" height="10" aria-hidden="true" className="shrink-0">
                <line
                  x1="0"
                  y1="5"
                  x2="24"
                  y2="5"
                  stroke={s.color}
                  strokeWidth={s.strokeWidth ?? 2.25}
                  strokeDasharray={s.dashed ? '5 3' : undefined}
                />
              </svg>
              <span className="font-medium text-[#0F1E36]">{s.label}</span>
            </div>
          ))}
          {referenceLine && (
            <div className="flex items-center gap-2">
              <svg width="24" height="10" aria-hidden="true" className="shrink-0">
                <line
                  x1="0"
                  y1="5"
                  x2="24"
                  y2="5"
                  stroke={referenceLine.color ?? '#8A94A6'}
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                />
              </svg>
              <span>{referenceLine.label}</span>
            </div>
          )}
        </div>
        <span className="text-[11px] text-[#42546D] tabular-nums">
          Hover chart points for exact annual figures
        </span>
      </div>

      {/* Responsive SVG Canvas */}
      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto overflow-visible"
          role="img"
          aria-label={ariaLabel}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoveredIndex(null)}
        >
          {/* Horizontal gridlines and Y-axis ticks */}
          {yTicks.map((tick) => {
            const y = yForValue(tick);
            return (
              <g key={tick}>
                <line
                  x1={margin.left}
                  y1={y}
                  x2={margin.left + plotWidth}
                  y2={y}
                  stroke="#E2DDD4"
                  strokeWidth="1"
                />
                <text
                  x={margin.left - 10}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-[#42546D] text-[11px]"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {valueFormatter(tick)}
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
            {yAxisLabel}
          </text>

          {/* Optional reference line */}
          {referenceLine && referenceLine.value >= yMin && referenceLine.value <= yMax && (
            <g>
              <line
                x1={margin.left}
                y1={yForValue(referenceLine.value)}
                x2={margin.left + plotWidth}
                y2={yForValue(referenceLine.value)}
                stroke={referenceLine.color ?? '#64748B'}
                strokeWidth="1.25"
                strokeDasharray="4 4"
              />
              <text
                x={margin.left + 6}
                y={yForValue(referenceLine.value) - 6}
                className="fill-[#42546D] text-[10px] font-medium"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {referenceLine.label}
              </text>
            </g>
          )}

          {/* X-axis baseline & year ticks */}
          <line
            x1={margin.left}
            y1={margin.top + plotHeight}
            x2={margin.left + plotWidth}
            y2={margin.top + plotHeight}
            stroke="#C9C2B6"
            strokeWidth="1"
          />
          {years.map((year, idx) => {
            const x = xForIndex(idx);
            const showTick =
              years.length <= 14 || idx === 0 || idx === years.length - 1 || idx % 2 === 0;
            if (!showTick) return null;
            return (
              <g key={year}>
                <line
                  x1={x}
                  y1={margin.top + plotHeight}
                  x2={x}
                  y2={margin.top + plotHeight + 5}
                  stroke="#C9C2B6"
                  strokeWidth="1"
                />
                <text
                  x={x}
                  y={margin.top + plotHeight + 20}
                  textAnchor="middle"
                  className={`text-[11px] ${
                    hoveredIndex === idx ? 'fill-[#0F1E36] font-semibold' : 'fill-[#42546D]'
                  }`}
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {year}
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
            {xAxisLabel}
          </text>

          {/* Series paths & optional area fill */}
          {series.map((s) => {
            const segments = buildSegments(s.values);
            return (
              <g key={s.id}>
                {segments.map((seg, segIdx) => {
                  const pathD = seg.points
                    .map((p, pIdx) => `${pIdx === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
                    .join(' ');
                  const baselineY =
                    referenceLine && referenceLine.value >= yMin && referenceLine.value <= yMax
                      ? yForValue(referenceLine.value)
                      : margin.top + plotHeight;
                  const areaD =
                    s.areaFill && seg.points.length > 1
                      ? `${pathD} L ${seg.points[seg.points.length - 1].x.toFixed(2)} ${baselineY.toFixed(
                          2
                        )} L ${seg.points[0].x.toFixed(2)} ${baselineY.toFixed(2)} Z`
                      : null;

                  return (
                    <g key={segIdx}>
                      {areaD && <path d={areaD} fill={s.areaFill} />}
                      <path
                        d={pathD}
                        fill="none"
                        stroke={s.color}
                        strokeWidth={s.strokeWidth ?? 2.25}
                        strokeDasharray={s.dashed ? '6 4' : undefined}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      {seg.points.map((pt) => {
                        const isHovered = hoveredIndex === pt.index;
                        const isLastValidBeforeMissing =
                          pt.index < years.length - 1 && s.values[pt.index + 1] === null;
                        return (
                          <circle
                            key={pt.index}
                            cx={pt.x}
                            cy={pt.y}
                            r={isHovered ? 4.5 : isLastValidBeforeMissing ? 3.2 : 2.2}
                            fill={isHovered || isLastValidBeforeMissing ? '#FAF8F4' : s.color}
                            stroke={s.color}
                            strokeWidth={isHovered ? 2.25 : 1.75}
                          />
                        );
                      })}
                    </g>
                  );
                })}
              </g>
            );
          })}

          {/* Hover vertical crosshair */}
          {hoveredIndex !== null && (
            <line
              x1={xForIndex(hoveredIndex)}
              y1={margin.top}
              x2={xForIndex(hoveredIndex)}
              y2={margin.top + plotHeight}
              stroke="#0F1E36"
              strokeOpacity="0.28"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          )}
        </svg>

        {/* Floating Tooltip */}
        {tooltip && hoveredIndex !== null && (
          <div
            className="pointer-events-none absolute top-3 z-20 w-64 rounded border border-[#D4CEC3] bg-[#FFFFFF]/96 p-3 shadow-md backdrop-blur-xs transition-opacity duration-150"
            style={{
              left: hoverXPercent > 58 ? undefined : `calc(${hoverXPercent}% + 14px)`,
              right: hoverXPercent > 58 ? `calc(${100 - hoverXPercent}% + 14px)` : undefined,
            }}
          >
            <div className="border-b border-[#E2DDD4] pb-1.5 mb-2 flex items-baseline justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-[#0F1E36] tabular-nums">
                {tooltip.title}
              </span>
              {tooltip.subtitle && (
                <span className="text-[11px] font-medium text-[#42546D]">{tooltip.subtitle}</span>
              )}
            </div>
            <div className="space-y-1.5">
              {tooltip.rows.map((row, i) => (
                <div key={i} className="flex items-center justify-between gap-3 text-xs">
                  <span className="flex items-center gap-1.5 text-[#42546D]">
                    {row.color && (
                      <span
                        className="inline-block h-2 w-2 shrink-0 rounded-[1px]"
                        style={{ backgroundColor: row.color }}
                      />
                    )}
                    <span>{row.label}</span>
                  </span>
                  <span
                    className={`font-mono font-medium tabular-nums ${
                      row.muted ? 'text-[#64748B] italic font-sans text-[11px]' : 'text-[#0F1E36]'
                    }`}
                  >
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
            {tooltip.note && (
              <p className="mt-2 border-t border-[#E2DDD4] pt-1.5 text-[11px] leading-snug text-[#42546D]">
                {tooltip.note}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
