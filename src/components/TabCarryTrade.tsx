import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { MacroObservation } from '../types/macroData';
import { InteractiveLineChart } from './InteractiveLineChart';
import { CurrencyBarChart } from './CurrencyBarChart';

interface TabCarryTradeProps {
  data: MacroObservation[];
  allData: MacroObservation[];
}

function getCarryBadgeStyle(status: string): {
  bg: string;
  text: string;
  border: string;
} {
  const normalized = status.toLowerCase();
  if (normalized.includes('profitable')) {
    return {
      bg: 'bg-[#EAF4F2]',
      text: 'text-[#13655C]',
      border: 'border-[#B9DBD6]',
    };
  }
  if (normalized.includes('loss')) {
    return {
      bg: 'bg-[#FBEFEE]',
      text: 'text-[#A63A32]',
      border: 'border-[#E6C5C2]',
    };
  }
  return {
    bg: 'bg-[#F3EFE7]',
    text: 'text-[#0F1E36]',
    border: 'border-[#D4CEC3]',
  };
}

export const TabCarryTrade: React.FC<TabCarryTradeProps> = ({ data, allData }) => {
  const [tableOpen, setTableOpen] = useState(false);

  const latestRow = data[data.length - 1];
  const firstRow = data[0];
  const years = data.map((d) => d.year);

  const validCarryRows = useMemo(
    () => data.filter((d) => d.uncoveredCarryReturnPct !== null),
    [data]
  );

  const latestValidCarry = useMemo(() => {
    if (validCarryRows.length > 0) return validCarryRows[validCarryRows.length - 1];
    const fallback = allData.filter((d) => d.uncoveredCarryReturnPct !== null);
    return fallback[fallback.length - 1];
  }, [validCarryRows, allData]);

  const carrySummary = useMemo(() => {
    const diffs = data.map((d) => d.interestDifferentialPp);
    const maxDiffRow = data.reduce((best, cur) =>
      cur.interestDifferentialPp > best.interestDifferentialPp ? cur : best
    );
    const minDiffRow = data.reduce((best, cur) =>
      cur.interestDifferentialPp < best.interestDifferentialPp ? cur : best
    );

    const profitableYears = validCarryRows.filter((d) =>
      d.carryStatus.toLowerCase().includes('profitable')
    );
    const lossYears = validCarryRows.filter((d) =>
      d.carryStatus.toLowerCase().includes('loss')
    );

    const bestCarryYear =
      validCarryRows.length > 0
        ? validCarryRows.reduce((best, cur) =>
            (cur.uncoveredCarryReturnPct ?? -Infinity) > (best.uncoveredCarryReturnPct ?? -Infinity)
              ? cur
              : best
          )
        : null;

    const worstCarryYear =
      validCarryRows.length > 0
        ? validCarryRows.reduce((best, cur) =>
            (cur.uncoveredCarryReturnPct ?? Infinity) < (best.uncoveredCarryReturnPct ?? Infinity)
              ? cur
              : best
          )
        : null;

    const avgSpotChange =
      validCarryRows.length > 0
        ? validCarryRows.reduce((acc, r) => acc + (r.annualSpotChangePct ?? 0), 0) /
          validCarryRows.length
        : null;

    const indexChangePct =
      firstRow && latestRow
        ? ((latestRow.carryProfitabilityIndex - firstRow.carryProfitabilityIndex) /
            firstRow.carryProfitabilityIndex) *
          100
        : 0;

    return {
      allPositiveSpread: diffs.every((d) => d > 0),
      maxDiffRow,
      minDiffRow,
      profitableYears,
      lossYears,
      bestCarryYear,
      worstCarryYear,
      avgSpotChange,
      indexChangePct,
    };
  }, [data, validCarryRows, firstRow, latestRow]);

  const latestStatusStyle = getCarryBadgeStyle(latestValidCarry.carryStatus);

  return (
    <div className="space-y-10">
      {/* SECTION A: INTEREST RATE ENVIRONMENT */}
      <section aria-labelledby="section-interest-rates" className="space-y-5">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between border-b border-[#E2DDD4] pb-3">
          <div>
            <p className="font-mono text-[11px] font-medium tracking-wider text-[#4A6B8A]">
              01 · Interest Rate Environment
            </p>
            <h2
              id="section-interest-rates"
              className="mt-1 font-display text-xl font-semibold tracking-tight text-[#0F1E36]"
            >
              India vs. United States Annual Average Interest Rates
            </h2>
          </div>
          <p className="text-xs text-[#42546D] sm:text-right">
            Nominal short-term benchmark rates (%)
          </p>
        </div>

        {/* 3-metric inline strip for Section A */}
        <div className="grid grid-cols-1 md:grid-cols-3 border border-[#E2DDD4] bg-[#FFFFFF] divide-y md:divide-y-0 md:divide-x divide-[#E2DDD4]">
          <div className="p-5">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-medium text-[#42546D]">India Interest Rate</span>
              <span className="font-mono text-xs text-[#0F1E36] tabular-nums">{latestRow.year}</span>
            </div>
            <div className="mt-2 font-mono text-2xl font-semibold text-[#0F1E36] tabular-nums">
              {latestRow.indiaInterestPct.toFixed(2)}%
            </div>
            <p className="mt-1.5 text-xs text-[#42546D] tabular-nums">
              Start of range ({firstRow.year}): {firstRow.indiaInterestPct.toFixed(2)}%
            </p>
          </div>

          <div className="p-5">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-medium text-[#42546D]">US Interest Rate</span>
              <span className="font-mono text-xs text-[#4A6B8A] tabular-nums">{latestRow.year}</span>
            </div>
            <div className="mt-2 font-mono text-2xl font-semibold text-[#4A6B8A] tabular-nums">
              {latestRow.usInterestPct.toFixed(2)}%
            </div>
            <p className="mt-1.5 text-xs text-[#42546D] tabular-nums">
              Start of range ({firstRow.year}): {firstRow.usInterestPct.toFixed(2)}%
            </p>
          </div>

          <div className="p-5">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-medium text-[#42546D]">
                India–US Interest Differential
              </span>
              <span className="font-mono text-xs text-[#0F1E36] tabular-nums">{latestRow.year}</span>
            </div>
            <div className="mt-2 font-mono text-2xl font-semibold text-[#16796F] tabular-nums">
              {latestRow.interestDifferentialPp > 0 ? '+' : ''}
              {latestRow.interestDifferentialPp.toFixed(2)} pp
            </div>
            <p className="mt-1.5 text-xs text-[#42546D] tabular-nums">
              Spread range: {carrySummary.minDiffRow.interestDifferentialPp.toFixed(2)} to{' '}
              {carrySummary.maxDiffRow.interestDifferentialPp.toFixed(2)} pp
            </p>
          </div>
        </div>

        <div className="border border-[#E2DDD4] bg-[#FFFFFF] p-5 sm:p-6">
          <InteractiveLineChart
            years={years}
            yAxisLabel="Interest Rate (%)"
            height={320}
            valueFormatter={(v) => `${v.toFixed(1)}%`}
            series={[
              {
                id: 'india-rate',
                label: 'India Annual Avg Interest Rate (%)',
                color: '#0F1E36',
                strokeWidth: 2.5,
                values: data.map((d) => d.indiaInterestPct),
              },
              {
                id: 'us-rate',
                label: 'US Annual Avg Interest Rate (%)',
                color: '#4A6B8A',
                dashed: true,
                strokeWidth: 2.2,
                values: data.map((d) => d.usInterestPct),
              },
            ]}
            getTooltipContent={(idx) => {
              const obs = data[idx];
              return {
                title: `Year ${obs.year}`,
                subtitle: `Spread: +${obs.interestDifferentialPp.toFixed(2)} pp`,
                rows: [
                  {
                    label: 'India Interest Rate',
                    value: `${obs.indiaInterestPct.toFixed(2)}%`,
                    color: '#0F1E36',
                  },
                  {
                    label: 'US Interest Rate',
                    value: `${obs.usInterestPct.toFixed(2)}%`,
                    color: '#4A6B8A',
                  },
                  {
                    label: 'India–US Differential',
                    value: `${obs.interestDifferentialPp > 0 ? '+' : ''}${obs.interestDifferentialPp.toFixed(2)} pp`,
                  },
                ],
              };
            }}
            ariaLabel="Line chart comparing India and US annual average interest rates"
          />

          <p className="mt-4 border-t border-[#E2DDD4] pt-3.5 text-xs leading-relaxed text-[#42546D]">
            <span className="font-medium text-[#0F1E36]">What a positive differential means:</span>{' '}
            A positive India–US interest-rate differential indicates that INR-denominated instruments offered a higher nominal yield than USD instruments—creating a baseline interest advantage for borrowing in USD and investing in INR before accounting for exchange-rate movements.
          </p>
        </div>
      </section>

      {/* SECTION B: CURRENCY MOVEMENT */}
      <section aria-labelledby="section-currency-movement" className="space-y-5">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between border-b border-[#E2DDD4] pb-3">
          <div>
            <p className="font-mono text-[11px] font-medium tracking-wider text-[#4A6B8A]">
              02 · Currency Movement
            </p>
            <h2
              id="section-currency-movement"
              className="mt-1 font-display text-xl font-semibold tracking-tight text-[#0F1E36]"
            >
              Annual USD/INR Percentage Change (Spot Appreciation vs. Depreciation)
            </h2>
          </div>
          <p className="text-xs text-[#42546D] sm:text-right">
            Plotted on an independent percentage-change scale
          </p>
        </div>

        <div className="border border-[#E2DDD4] bg-[#FFFFFF] p-5 sm:p-6">
          <CurrencyBarChart data={data} height={310} />
          <p className="mt-4 border-t border-[#E2DDD4] pt-3.5 text-xs leading-relaxed text-[#42546D]">
            <span className="font-medium text-[#0F1E36]">Reading exchange-rate direction:</span>{' '}
            Positive bars (+%) reflect an increase in USD/INR (more rupees per dollar), meaning the Indian rupee depreciated and eroded unhedged USD-funded carry returns. Negative bars (−%) reflect rupee appreciation, which amplified carry returns.
          </p>
        </div>
      </section>

      {/* SECTION C: CARRY TRADE PERFORMANCE */}
      <section aria-labelledby="section-carry-performance" className="space-y-5">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between border-b border-[#E2DDD4] pb-3">
          <div>
            <p className="font-mono text-[11px] font-medium tracking-wider text-[#4A6B8A]">
              03 · Carry Trade Performance
            </p>
            <h2
              id="section-carry-performance"
              className="mt-1 font-display text-xl font-semibold tracking-tight text-[#0F1E36]"
            >
              Uncovered Carry-Trade Return &amp; Cumulative Profitability Index
            </h2>
          </div>
          <p className="text-xs text-[#42546D] sm:text-right">
            Index Base: 2012 = 100.0
          </p>
        </div>

        {/* 3-metric inline strip for Section C */}
        <div className="grid grid-cols-1 md:grid-cols-3 border border-[#E2DDD4] bg-[#FFFFFF] divide-y md:divide-y-0 md:divide-x divide-[#E2DDD4]">
          <div className="p-5">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-medium text-[#42546D]">
                Uncovered Carry Return
              </span>
              <span className="font-mono text-xs text-[#0F1E36] tabular-nums">
                {latestValidCarry.year}
              </span>
            </div>
            <div
              className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${
                (latestValidCarry.uncoveredCarryReturnPct ?? 0) >= 0
                  ? 'text-[#16796F]'
                  : 'text-[#C24B42]'
              }`}
            >
              {(latestValidCarry.uncoveredCarryReturnPct ?? 0) > 0 ? '+' : ''}
              {latestValidCarry.uncoveredCarryReturnPct!.toFixed(2)}%
            </div>
            <p className="mt-1.5 text-xs text-[#42546D] tabular-nums">
              Spot move ({latestValidCarry.year}):{' '}
              {latestValidCarry.annualSpotChangePct !== null
                ? `${latestValidCarry.annualSpotChangePct > 0 ? '+' : ''}${latestValidCarry.annualSpotChangePct.toFixed(2)}%`
                : 'N/A'}
            </p>
          </div>

          <div className="p-5">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-medium text-[#42546D]">
                Carry Profitability Index
              </span>
              <span className="font-mono text-xs text-[#0F1E36] tabular-nums">
                {latestRow.year}
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-semibold text-[#0F1E36] tabular-nums">
                {latestRow.carryProfitabilityIndex.toFixed(2)}
              </span>
              <span className="text-xs text-[#42546D]">(2012 base = 100.0)</span>
            </div>
            <p className="mt-1.5 text-xs text-[#42546D] tabular-nums">
              Selected period change ({firstRow.year}–{latestRow.year}):{' '}
              <span
                className={`font-mono font-medium ${
                  carrySummary.indexChangePct >= 0 ? 'text-[#16796F]' : 'text-[#C24B42]'
                }`}
              >
                {carrySummary.indexChangePct >= 0 ? '+' : ''}
                {carrySummary.indexChangePct.toFixed(2)}%
              </span>
            </p>
          </div>

          <div className="p-5">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-medium text-[#42546D]">
                Latest Annual Carry Status
              </span>
              <span className="font-mono text-xs text-[#0F1E36] tabular-nums">
                {latestValidCarry.year}
              </span>
            </div>
            <div className="mt-2.5 flex items-center gap-2.5">
              <span
                className={`inline-block rounded-sm border px-2.5 py-1 text-xs font-medium whitespace-nowrap ${latestStatusStyle.bg} ${latestStatusStyle.text} ${latestStatusStyle.border}`}
              >
                {latestValidCarry.carryStatus}
              </span>
            </div>
            <p className="mt-2 text-xs text-[#42546D] tabular-nums">
              {carrySummary.profitableYears.length} profitable vs. {carrySummary.lossYears.length} loss-making years in range
            </p>
          </div>
        </div>

        <div className="border border-[#E2DDD4] bg-[#FFFFFF] p-5 sm:p-6">
          <InteractiveLineChart
            years={years}
            yAxisLabel="Profitability Index (2012 = 100)"
            height={330}
            valueFormatter={(v) => v.toFixed(0)}
            referenceLine={{
              value: 100,
              label: 'Base Value = 100.0 (2012)',
              color: '#4A6B8A',
            }}
            series={[
              {
                id: 'carry-index',
                label: 'Carry Profitability Index (Base 2012 = 100.0)',
                color: '#0F1E36',
                strokeWidth: 2.5,
                areaFill: 'rgba(15, 30, 54, 0.05)',
                values: data.map((d) => d.carryProfitabilityIndex),
              },
            ]}
            getTooltipContent={(idx) => {
              const obs = data[idx];
              const hasReturn = obs.uncoveredCarryReturnPct !== null;
              return {
                title: `Year ${obs.year}`,
                subtitle: obs.carryStatus,
                rows: [
                  {
                    label: 'Profitability Index',
                    value: obs.carryProfitabilityIndex.toFixed(2),
                    color: '#0F1E36',
                  },
                  {
                    label: 'Uncovered Carry Return',
                    value: hasReturn
                      ? `${obs.uncoveredCarryReturnPct! > 0 ? '+' : ''}${obs.uncoveredCarryReturnPct!.toFixed(2)}%`
                      : 'Not available (base year)',
                    muted: !hasReturn,
                  },
                  {
                    label: 'Interest Differential',
                    value: `+${obs.interestDifferentialPp.toFixed(2)} pp`,
                  },
                  {
                    label: 'USD/INR Spot Change',
                    value:
                      obs.annualSpotChangePct !== null
                        ? `${obs.annualSpotChangePct > 0 ? '+' : ''}${obs.annualSpotChangePct.toFixed(2)}%`
                        : 'Not available',
                    muted: obs.annualSpotChangePct === null,
                  },
                ],
              };
            }}
            ariaLabel="Line chart showing Carry Profitability Index over time with base value 100"
          />

          <p className="mt-4 border-t border-[#E2DDD4] pt-3.5 text-xs leading-relaxed text-[#42546D]">
            <span className="font-medium text-[#0F1E36]">Model scope:</span>{' '}
            This analysis evaluates <span className="font-medium text-[#0F1E36]">Uncovered Interest Rate Parity (UIRP)</span> using observed annual average interest rates and realized year-end spot exchange-rate changes. Forward exchange-rate contracts are not present in the dataset, so Covered Interest Rate Parity (CIP) is not tested.
          </p>
        </div>
      </section>

      {/* INSIGHT PANEL */}
      <section className="border border-[#E2DDD4] bg-[#FFFFFF] p-5 sm:p-6">
        <h3 className="font-display text-lg font-semibold text-[#0F1E36]">
          What the data tells us
        </h3>
        <div className="mt-3.5 space-y-3 text-sm leading-relaxed text-[#42546D]">
          <p>
            <span className="font-medium text-[#0F1E36]">India’s interest-rate advantage:</span>{' '}
            Across {firstRow.year}–{latestRow.year}, India maintained a{' '}
            {carrySummary.allPositiveSpread ? 'consistently positive' : 'predominantly positive'}{' '}
            nominal interest-rate differential over the United States, peaking at{' '}
            <span className="font-mono font-medium text-[#0F1E36] tabular-nums">
              +{carrySummary.maxDiffRow.interestDifferentialPp.toFixed(2)} pp
            </span>{' '}
            in {carrySummary.maxDiffRow.year} and narrowing to{' '}
            <span className="font-mono font-medium text-[#0F1E36] tabular-nums">
              +{carrySummary.minDiffRow.interestDifferentialPp.toFixed(2)} pp
            </span>{' '}
            in {carrySummary.minDiffRow.year} (ending at{' '}
            <span className="font-mono font-medium text-[#0F1E36] tabular-nums">
              +{latestRow.interestDifferentialPp.toFixed(2)} pp
            </span>{' '}
            in {latestRow.year} as US rates stood at {latestRow.usInterestPct.toFixed(2)}%).
          </p>

          <p>
            <span className="font-medium text-[#0F1E36]">How spot movements shaped carry outcomes:</span>{' '}
            Out of {validCarryRows.length} measured carry-return year{validCarryRows.length === 1 ? '' : 's'} in this window, the unhedged USD-funded INR carry trade was{' '}
            <span className="font-mono font-medium text-[#16796F] tabular-nums">
              profitable in {carrySummary.profitableYears.length}
            </span>{' '}
            year{carrySummary.profitableYears.length === 1 ? '' : 's'} and{' '}
            <span className="font-mono font-medium text-[#C24B42] tabular-nums">
              loss-making in {carrySummary.lossYears.length}
            </span>
            {carrySummary.lossYears.length > 0
              ? ` (${carrySummary.lossYears.map((y) => y.year).join(', ')})`
              : ''}
            .
            {carrySummary.bestCarryYear && carrySummary.worstCarryYear && (
              <>
                {' '}
                The strongest return occurred in{' '}
                <span className="font-mono font-medium text-[#0F1E36] tabular-nums">
                  {carrySummary.bestCarryYear.year}
                </span>{' '}
                ({carrySummary.bestCarryYear.uncoveredCarryReturnPct! > 0 ? '+' : ''}
                {carrySummary.bestCarryYear.uncoveredCarryReturnPct!.toFixed(2)}%), while the steepest loss occurred in{' '}
                <span className="font-mono font-medium text-[#0F1E36] tabular-nums">
                  {carrySummary.worstCarryYear.year}
                </span>{' '}
                ({carrySummary.worstCarryYear.uncoveredCarryReturnPct!.toFixed(2)}%).
              </>
            )}
          </p>

          <p>
            <span className="font-medium text-[#0F1E36]">Did depreciation offset the interest cushion?</span>{' '}
            In loss-making years, rupee depreciation exceeded the nominal interest-rate spread—most visibly when USD/INR jumped sharply (such as{' '}
            {carrySummary.worstCarryYear
              ? `${carrySummary.worstCarryYear.year}, when spot rose ${carrySummary.worstCarryYear.annualSpotChangePct?.toFixed(2)}%`
              : 'major depreciation episodes'}
            ). Over the selected {firstRow.year}–{latestRow.year} period overall, the Carry Profitability Index moved from{' '}
            <span className="font-mono font-medium text-[#0F1E36] tabular-nums">
              {firstRow.carryProfitabilityIndex.toFixed(2)}
            </span>{' '}
            to{' '}
            <span className="font-mono font-medium text-[#0F1E36] tabular-nums">
              {latestRow.carryProfitabilityIndex.toFixed(2)}
            </span>{' '}
            ({carrySummary.indexChangePct >= 0 ? 'a net cumulative gain of +' : 'a net cumulative decline of '}
            <span className="font-mono font-medium text-[#0F1E36] tabular-nums">
              {carrySummary.indexChangePct.toFixed(2)}%
            </span>
            ), demonstrating that{' '}
            {carrySummary.indexChangePct >= 0
              ? 'the interest-rate advantage marginally outpaced cumulative rupee depreciation over the full window, though sharp depreciation years erased several years of prior gains.'
              : 'rupee depreciation and narrower interest differentials outweighed the nominal interest advantage over this specific sub-period.'}
          </p>
        </div>
      </section>

      {/* Collapsible Underlying Data Table */}
      <section className="border border-[#E2DDD4] bg-[#FFFFFF]">
        <button
          type="button"
          onClick={() => setTableOpen((prev) => !prev)}
          aria-expanded={tableOpen}
          className="flex w-full items-center justify-between px-5 py-3.5 text-left text-xs font-medium text-[#0F1E36] hover:bg-[#FAF8F4] transition-colors"
        >
          <span>
            Annual Interest Rate &amp; Carry Trade Data Ledger ({firstRow.year}–{latestRow.year})
          </span>
          <span className="flex items-center gap-1.5 text-[#42546D]">
            <span>{tableOpen ? 'Hide table' : 'Inspect table'}</span>
            {tableOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </span>
        </button>

        {tableOpen && (
          <div className="border-t border-[#E2DDD4] overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E2DDD4] bg-[#FAF8F4] text-[#42546D]">
                  <th className="py-2.5 px-4 font-medium">Year</th>
                  <th className="py-2.5 px-4 font-medium text-right">India Rate</th>
                  <th className="py-2.5 px-4 font-medium text-right">US Rate</th>
                  <th className="py-2.5 px-4 font-medium text-right">Differential</th>
                  <th className="py-2.5 px-4 font-medium text-right">Year-End Spot</th>
                  <th className="py-2.5 px-4 font-medium text-right">Spot Change</th>
                  <th className="py-2.5 px-4 font-medium text-right">Carry Return</th>
                  <th className="py-2.5 px-4 font-medium text-right">Index (2012=100)</th>
                  <th className="py-2.5 px-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DDD4]">
                {data.map((row) => {
                  const statusStyle = getCarryBadgeStyle(row.carryStatus);
                  return (
                    <tr key={row.year} className="hover:bg-[#FAF8F4]/80">
                      <td className="py-2.5 px-4 font-mono font-medium text-[#0F1E36] tabular-nums">
                        {row.year}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-right text-[#0F1E36] tabular-nums">
                        {row.indiaInterestPct.toFixed(2)}%
                      </td>
                      <td className="py-2.5 px-4 font-mono text-right text-[#4A6B8A] tabular-nums">
                        {row.usInterestPct.toFixed(2)}%
                      </td>
                      <td className="py-2.5 px-4 font-mono text-right text-[#0F1E36] tabular-nums">
                        +{row.interestDifferentialPp.toFixed(2)} pp
                      </td>
                      <td className="py-2.5 px-4 font-mono text-right text-[#42546D] tabular-nums">
                        ₹{row.yearEndSpot.toFixed(2)}
                      </td>
                      <td
                        className={`py-2.5 px-4 font-mono text-right tabular-nums ${
                          row.annualSpotChangePct === null
                            ? 'text-[#64748B]'
                            : row.annualSpotChangePct >= 0
                            ? 'text-[#C24B42]'
                            : 'text-[#16796F]'
                        }`}
                      >
                        {row.annualSpotChangePct !== null
                          ? `${row.annualSpotChangePct > 0 ? '+' : ''}${row.annualSpotChangePct.toFixed(2)}%`
                          : '—'}
                      </td>
                      <td
                        className={`py-2.5 px-4 font-mono text-right font-medium tabular-nums ${
                          row.uncoveredCarryReturnPct === null
                            ? 'text-[#64748B]'
                            : row.uncoveredCarryReturnPct >= 0
                            ? 'text-[#16796F]'
                            : 'text-[#C24B42]'
                        }`}
                      >
                        {row.uncoveredCarryReturnPct !== null
                          ? `${row.uncoveredCarryReturnPct > 0 ? '+' : ''}${row.uncoveredCarryReturnPct.toFixed(2)}%`
                          : '—'}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-right font-medium text-[#0F1E36] tabular-nums">
                        {row.carryProfitabilityIndex.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`inline-block rounded-sm border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`}
                        >
                          {row.carryStatus}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
