import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { MacroObservation } from '../types/macroData';
import { InteractiveLineChart } from './InteractiveLineChart';

interface TabPppMisalignmentProps {
  data: MacroObservation[];
  allData: MacroObservation[];
}

function getValuationStyle(status: string): {
  bg: string;
  text: string;
  border: string;
  label: string;
} {
  const normalized = status.toLowerCase();
  if (normalized.includes('undervalued')) {
    return {
      bg: 'bg-[#FBEFEE]',
      text: 'text-[#A63A32]',
      border: 'border-[#E6C5C2]',
      label: status,
    };
  }
  if (normalized.includes('overvalued')) {
    return {
      bg: 'bg-[#EAF4F2]',
      text: 'text-[#13655C]',
      border: 'border-[#B9DBD6]',
      label: status,
    };
  }
  return {
    bg: 'bg-[#F3EFE7]',
    text: 'text-[#0F1E36]',
    border: 'border-[#D4CEC3]',
    label: status,
  };
}

export const TabPppMisalignment: React.FC<TabPppMisalignmentProps> = ({ data, allData }) => {
  const [methodologyOpen, setMethodologyOpen] = useState(false);
  const [tableOpen, setTableOpen] = useState(false);

  const latestActual = data[data.length - 1];

  const validPppRows = useMemo(
    () => data.filter((d) => d.pppImpliedSpot !== null && d.pppMisalignmentPct !== null),
    [data]
  );

  // Fallback to latest valid PPP observation in the full dataset only if filter somehow excluded all (safeguarded by filter constraints too)
  const latestValidPpp = useMemo(() => {
    if (validPppRows.length > 0) return validPppRows[validPppRows.length - 1];
    const fallback = allData.filter((d) => d.pppImpliedSpot !== null && d.pppMisalignmentPct !== null);
    return fallback[fallback.length - 1];
  }, [validPppRows, allData]);

  const hasMissingLatestPpp =
    latestActual && latestValidPpp && latestActual.year > latestValidPpp.year;

  const insights = useMemo(() => {
    if (!latestActual || !latestValidPpp || latestValidPpp.pppImpliedSpot === null || latestValidPpp.pppMisalignmentPct === null) {
      return null;
    }

    const diffInr = latestValidPpp.annualAvgSpot - latestValidPpp.pppImpliedSpot;
    const absMisalignment = Math.abs(latestValidPpp.pppMisalignmentPct);

    const undervaluedCount = validPppRows.filter((r) =>
      r.pppStatus.toLowerCase().includes('undervalued')
    ).length;
    const overvaluedRows = validPppRows.filter((r) =>
      r.pppStatus.toLowerCase().includes('overvalued')
    );

    const peakMisalignment = validPppRows.reduce((best, cur) => {
      if (best.pppMisalignmentPct === null) return cur;
      if (cur.pppMisalignmentPct === null) return best;
      return Math.abs(cur.pppMisalignmentPct) > Math.abs(best.pppMisalignmentPct) ? cur : best;
    }, validPppRows[0]);

    const firstValid = validPppRows[0];

    return {
      diffInr,
      absMisalignment,
      undervaluedCount,
      overvaluedRows,
      peakMisalignment,
      firstValid,
    };
  }, [latestActual, latestValidPpp, validPppRows]);

  const valuationBadge = getValuationStyle(latestValidPpp.pppStatus);
  const years = data.map((d) => d.year);

  return (
    <div className="space-y-8">
      {/* KPI Summary Strip */}
      <section aria-label="PPP Key Metrics">
        <div className="grid grid-cols-1 md:grid-cols-3 border border-[#E2DDD4] bg-[#FFFFFF] divide-y md:divide-y-0 md:divide-x divide-[#E2DDD4]">
          {/* KPI 1: Latest Actual Spot */}
          <div className="p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium tracking-wide text-[#42546D]">
                Actual USD/INR Spot Rate
              </span>
              <span className="font-mono text-xs font-medium text-[#0F1E36] tabular-nums">
                {latestActual.year}
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="font-mono text-2xl sm:text-[28px] font-semibold tracking-tight text-[#0F1E36] tabular-nums">
                ₹{latestActual.annualAvgSpot.toFixed(2)}
              </span>
              <span className="text-xs text-[#42546D]">per USD (annual avg)</span>
            </div>
            <p className="mt-2 text-xs text-[#42546D] tabular-nums">
              Year-end spot ({latestActual.year}):{' '}
              <span className="font-mono font-medium text-[#0F1E36]">
                ₹{latestActual.yearEndSpot.toFixed(2)}
              </span>
            </p>
          </div>

          {/* KPI 2: Latest Valid PPP-Implied Rate */}
          <div className="p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium tracking-wide text-[#42546D]">
                PPP-Implied Exchange Rate
              </span>
              <span className="font-mono text-xs font-medium text-[#4A6B8A] tabular-nums">
                {latestValidPpp.year}
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="font-mono text-2xl sm:text-[28px] font-semibold tracking-tight text-[#4A6B8A] tabular-nums">
                ₹{latestValidPpp.pppImpliedSpot!.toFixed(2)}
              </span>
              <span className="text-xs text-[#42546D]">per USD (relative PPP)</span>
            </div>
            <p className="mt-2 text-xs text-[#42546D]">
              {hasMissingLatestPpp
                ? `Latest valid PPP year: ${latestValidPpp.year} (${latestActual.year} US inflation unavailable)`
                : `Matched to ${latestValidPpp.year} inflation differential`}
            </p>
          </div>

          {/* KPI 3: PPP Misalignment % & Status */}
          <div className="p-5 sm:p-6">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium tracking-wide text-[#42546D]">
                PPP Misalignment
              </span>
              <span className="font-mono text-xs font-medium text-[#0F1E36] tabular-nums">
                {latestValidPpp.year}
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap items-baseline gap-2.5">
              <span
                className={`font-mono text-2xl sm:text-[28px] font-semibold tracking-tight tabular-nums ${
                  latestValidPpp.pppMisalignmentPct! > 0
                    ? 'text-[#C24B42]'
                    : latestValidPpp.pppMisalignmentPct! < 0
                    ? 'text-[#16796F]'
                    : 'text-[#0F1E36]'
                }`}
              >
                {latestValidPpp.pppMisalignmentPct! > 0 ? '+' : ''}
                {latestValidPpp.pppMisalignmentPct!.toFixed(2)}%
              </span>
              <span
                className={`inline-block rounded-sm border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${valuationBadge.bg} ${valuationBadge.text} ${valuationBadge.border}`}
              >
                {valuationBadge.label}
              </span>
            </div>
            <p className="mt-2 text-xs text-[#42546D] tabular-nums">
              Actual spot ({latestValidPpp.year}: ₹{latestValidPpp.annualAvgSpot.toFixed(2)}) vs PPP (₹
              {latestValidPpp.pppImpliedSpot!.toFixed(2)})
            </p>
          </div>
        </div>
      </section>

      {/* Main Chart Card */}
      <section className="border border-[#E2DDD4] bg-[#FFFFFF] p-5 sm:p-7">
        <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between border-b border-[#E2DDD4] pb-4">
          <div>
            <h2 className="font-display text-xl font-semibold tracking-tight text-[#0F1E36]">
              Actual Spot Rate vs. Relative PPP Benchmark
            </h2>
            <p className="mt-1 text-sm text-[#42546D]">
              Annual average USD/INR exchange rate compared with inflation-adjusted relative PPP (2012 base)
            </p>
          </div>
          {hasMissingLatestPpp && (
            <p className="text-xs text-[#42546D] sm:text-right shrink-0">
              PPP series ends in {latestValidPpp.year} (2025 US CPI missing)
            </p>
          )}
        </div>

        <InteractiveLineChart
          years={years}
          yAxisLabel="INR per USD"
          height={380}
          valueFormatter={(v) => `₹${v.toFixed(0)}`}
          series={[
            {
              id: 'actual-spot',
              label: 'Actual USD/INR Spot (Annual Avg)',
              color: '#0F1E36',
              strokeWidth: 2.6,
              values: data.map((d) => d.annualAvgSpot),
            },
            {
              id: 'ppp-implied',
              label: 'PPP-Implied USD/INR',
              color: '#4A6B8A',
              dashed: true,
              strokeWidth: 2.2,
              values: data.map((d) => d.pppImpliedSpot),
            },
          ]}
          getTooltipContent={(idx) => {
            const obs = data[idx];
            const pppAvailable = obs.pppImpliedSpot !== null && obs.pppMisalignmentPct !== null;
            return {
              title: `Year ${obs.year}`,
              subtitle: pppAvailable ? obs.pppStatus : 'PPP unavailable',
              rows: [
                {
                  label: 'Actual Spot (Avg)',
                  value: `₹${obs.annualAvgSpot.toFixed(2)}`,
                  color: '#0F1E36',
                },
                {
                  label: 'PPP-Implied Rate',
                  value: pppAvailable ? `₹${obs.pppImpliedSpot!.toFixed(2)}` : 'Not available',
                  color: '#4A6B8A',
                  muted: !pppAvailable,
                },
                {
                  label: 'PPP Misalignment',
                  value: pppAvailable
                    ? `${obs.pppMisalignmentPct! > 0 ? '+' : ''}${obs.pppMisalignmentPct!.toFixed(2)}%`
                    : 'Not available',
                  muted: !pppAvailable,
                },
                {
                  label: 'India / US Inflation',
                  value: `${
                    obs.indiaInflationPct !== null ? obs.indiaInflationPct.toFixed(2) + '%' : 'N/A'
                  } / ${
                    obs.usInflationPct !== null ? obs.usInflationPct.toFixed(2) + '%' : 'N/A'
                  }`,
                },
              ],
              note: !pppAvailable
                ? '2025 PPP-implied rate is omitted because US inflation data is not available.'
                : undefined,
            };
          }}
          ariaLabel="Line chart comparing Actual USD/INR Spot Rate and PPP-Implied USD/INR Exchange Rate"
        />
      </section>

      {/* Insight Panel & Collapsible Methodology */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* What the data tells us */}
        <section className="lg:col-span-7 border border-[#E2DDD4] bg-[#FFFFFF] p-5 sm:p-6">
          <h3 className="font-display text-lg font-semibold text-[#0F1E36]">
            What the data tells us
          </h3>
          {insights && (
            <div className="mt-3.5 space-y-3 text-sm leading-relaxed text-[#42546D]">
              <p>
                <span className="font-medium text-[#0F1E36]">Spot vs. PPP gap:</span>{' '}
                In the latest valid PPP observation ({latestValidPpp.year}), the annual average USD/INR spot rate stood at{' '}
                <span className="font-mono font-medium text-[#0F1E36] tabular-nums">
                  ₹{latestValidPpp.annualAvgSpot.toFixed(2)}
                </span>{' '}
                compared with the relative PPP benchmark of{' '}
                <span className="font-mono font-medium text-[#4A6B8A] tabular-nums">
                  ₹{latestValidPpp.pppImpliedSpot!.toFixed(2)}
                </span>
                —a positive gap of{' '}
                <span className="font-mono font-medium text-[#0F1E36] tabular-nums">
                  ₹{insights.diffInr.toFixed(2)}
                </span>{' '}
                per US dollar ({latestValidPpp.pppMisalignmentPct! > 0 ? '+' : ''}
                {latestValidPpp.pppMisalignmentPct!.toFixed(2)}%).
              </p>

              <p>
                <span className="font-medium text-[#0F1E36]">Direction of misalignment:</span>{' '}
                Because a higher USD/INR rate means more rupees are needed per dollar than inflation differentials imply,{' '}
                {latestValidPpp.pppMisalignmentPct! > 0
                  ? 'the Indian rupee traded undervalued relative to PPP'
                  : latestValidPpp.pppMisalignmentPct! < 0
                  ? 'the Indian rupee traded overvalued relative to PPP'
                  : 'the Indian rupee traded at parity with PPP'}{' '}
                in {latestValidPpp.year}. Across the {validPppRows.length} valid PPP years selected ({insights.firstValid.year}–{latestValidPpp.year}), the rupee was undervalued in{' '}
                <span className="font-mono font-medium text-[#0F1E36] tabular-nums">
                  {insights.undervaluedCount}
                </span>{' '}
                year{insights.undervaluedCount === 1 ? '' : 's'}
                {insights.overvaluedRows.length > 0
                  ? `, and briefly overvalued in ${insights.overvaluedRows
                      .map((r) => `${r.year} (${r.pppMisalignmentPct!.toFixed(2)}%)`)
                      .join(', ')}`
                  : ''}
                .
              </p>

              <p>
                <span className="font-medium text-[#0F1E36]">Recent divergence:</span>{' '}
                Misalignment within this window peaked in{' '}
                <span className="font-mono font-medium text-[#0F1E36] tabular-nums">
                  {insights.peakMisalignment.year}
                </span>{' '}
                at{' '}
                <span className="font-mono font-medium text-[#0F1E36] tabular-nums">
                  {insights.peakMisalignment.pppMisalignmentPct! > 0 ? '+' : ''}
                  {insights.peakMisalignment.pppMisalignmentPct!.toFixed(2)}%
                </span>
                .
                {hasMissingLatestPpp && (
                  <>
                    {' '}
                    In {latestActual.year}, the actual spot rate climbed further to{' '}
                    <span className="font-mono font-medium text-[#0F1E36] tabular-nums">
                      ₹{latestActual.annualAvgSpot.toFixed(2)}
                    </span>
                    ; however, {latestActual.year} PPP valuation is not computed because US inflation data is unavailable.
                  </>
                )}
              </p>
            </div>
          )}
        </section>

        {/* Collapsible Methodology */}
        <section className="lg:col-span-5 border border-[#E2DDD4] bg-[#F3EFE7]/60">
          <button
            type="button"
            onClick={() => setMethodologyOpen((prev) => !prev)}
            aria-expanded={methodologyOpen}
            className="flex w-full items-center justify-between gap-4 p-5 sm:p-6 text-left transition-colors hover:bg-[#F3EFE7] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0F1E36]"
          >
            <div>
              <h3 className="font-display text-base font-semibold text-[#0F1E36]">
                Methodology: Relative PPP
              </h3>
              <p className="mt-0.5 text-xs text-[#42546D]">
                Formula, inflation differentials &amp; benchmark interpretation
              </p>
            </div>
            <span className="shrink-0 text-[#0F1E36]" aria-hidden="true">
              {methodologyOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </span>
          </button>

          {methodologyOpen && (
            <div className="border-t border-[#E2DDD4] px-5 pb-5 pt-4 sm:px-6 sm:pb-6 space-y-3 text-xs leading-relaxed text-[#42546D]">
              <div>
                <p className="font-medium text-[#0F1E36]">1. Relative PPP Formulation</p>
                <p className="mt-1">
                  Starting from the 2012 base spot rate (₹53.37/USD), the PPP-implied exchange rate compounds annual consumer-price inflation differentials:
                </p>
                <p className="mt-1.5 rounded border border-[#E2DDD4] bg-[#FFFFFF] px-3 py-2 font-mono text-[11px] text-[#0F1E36]">
                  PPP_t = PPP_(t−1) × (1 + π_India,t) / (1 + π_US,t)
                </p>
              </div>
              <div>
                <p className="font-medium text-[#0F1E36]">2. Misalignment Definition</p>
                <p className="mt-1 font-mono text-[11px] text-[#0F1E36]">
                  Misalignment (%) = (Spot_t − PPP_t) / PPP_t × 100
                </p>
                <p className="mt-1">
                  Positive values mean USD/INR is above the PPP benchmark (INR is undervalued); negative values mean USD/INR is below PPP (INR is overvalued).
                </p>
              </div>
              <div>
                <p className="font-medium text-[#0F1E36]">3. Long-Run Benchmark vs. Forecast</p>
                <p className="mt-1">
                  Relative PPP provides a theoretical long-run valuation anchor driven by inflation differentials—it is not a short-term exchange-rate prediction, as capital flows, interest spreads, and non-tradable goods prices create persistent deviations.
                </p>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Collapsible Underlying Data Table */}
      <section className="border border-[#E2DDD4] bg-[#FFFFFF]">
        <button
          type="button"
          onClick={() => setTableOpen((prev) => !prev)}
          aria-expanded={tableOpen}
          className="flex w-full items-center justify-between px-5 py-3.5 text-left text-xs font-medium text-[#0F1E36] hover:bg-[#FAF8F4] transition-colors"
        >
          <span>
            Annual PPP &amp; Inflation Data Ledger ({data[0]?.year}–{data[data.length - 1]?.year})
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
                  <th className="py-2.5 px-4 font-medium text-right">Actual Spot (Avg)</th>
                  <th className="py-2.5 px-4 font-medium text-right">India Inflation</th>
                  <th className="py-2.5 px-4 font-medium text-right">US Inflation</th>
                  <th className="py-2.5 px-4 font-medium text-right">PPP-Implied</th>
                  <th className="py-2.5 px-4 font-medium text-right">Misalignment</th>
                  <th className="py-2.5 px-4 font-medium">Classification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DDD4]">
                {data.map((row) => {
                  const statusStyle = getValuationStyle(row.pppStatus);
                  return (
                    <tr key={row.year} className="hover:bg-[#FAF8F4]/80">
                      <td className="py-2.5 px-4 font-mono font-medium text-[#0F1E36] tabular-nums">
                        {row.year}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-right text-[#0F1E36] tabular-nums">
                        ₹{row.annualAvgSpot.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-right text-[#42546D] tabular-nums">
                        {row.indiaInflationPct !== null ? `${row.indiaInflationPct.toFixed(2)}%` : '—'}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-right text-[#42546D] tabular-nums">
                        {row.usInflationPct !== null ? `${row.usInflationPct.toFixed(2)}%` : '—'}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-right text-[#4A6B8A] tabular-nums">
                        {row.pppImpliedSpot !== null ? `₹${row.pppImpliedSpot.toFixed(2)}` : 'Not available'}
                      </td>
                      <td
                        className={`py-2.5 px-4 font-mono text-right font-medium tabular-nums ${
                          row.pppMisalignmentPct === null
                            ? 'text-[#64748B]'
                            : row.pppMisalignmentPct > 0
                            ? 'text-[#C24B42]'
                            : row.pppMisalignmentPct < 0
                            ? 'text-[#16796F]'
                            : 'text-[#0F1E36]'
                        }`}
                      >
                        {row.pppMisalignmentPct !== null
                          ? `${row.pppMisalignmentPct > 0 ? '+' : ''}${row.pppMisalignmentPct.toFixed(2)}%`
                          : '—'}
                      </td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`inline-block rounded-sm border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${statusStyle.bg} ${statusStyle.text} ${statusStyle.border}`}
                        >
                          {row.pppStatus}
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
