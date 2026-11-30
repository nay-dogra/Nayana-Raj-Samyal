import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { DashboardTab, MacroObservation, YearRange } from './types/macroData';
import { loadMacroDataset } from './utils/csvLoader';
import { TabPppMisalignment } from './components/TabPppMisalignment';
import { TabCarryTrade } from './components/TabCarryTrade';

export default function App() {
  const [dataset, setDataset] = useState<MacroObservation[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<DashboardTab>('ppp');
  const [yearRange, setYearRange] = useState<YearRange>({ startYear: 2012, endYear: 2025 });

  const fetchDataset = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await loadMacroDataset();
      setDataset(rows);
      if (rows.length > 0) {
        setYearRange({
          startYear: rows[0].year,
          endYear: rows[rows.length - 1].year,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load macroeconomic dataset.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchDataset();
  }, [fetchDataset]);

  const minYear = dataset[0]?.year ?? 2012;
  const maxYear = dataset[dataset.length - 1]?.year ?? 2025;

  const latestValidPppYear = useMemo(() => {
    const valid = dataset.filter((d) => d.pppImpliedSpot !== null && d.pppMisalignmentPct !== null);
    return valid[valid.length - 1]?.year ?? 2024;
  }, [dataset]);

  const filteredData = useMemo(() => {
    return dataset.filter(
      (row) => row.year >= yearRange.startYear && row.year <= yearRange.endYear
    );
  }, [dataset, yearRange]);

  const startYearOptions = useMemo(() => {
    // Ensure at least 2 years and at least 1 valid PPP observation remain selectable
    const upperBound = Math.min(yearRange.endYear - 1, latestValidPppYear);
    return dataset.filter((d) => d.year <= upperBound).map((d) => d.year);
  }, [dataset, yearRange.endYear, latestValidPppYear]);

  const endYearOptions = useMemo(() => {
    return dataset.filter((d) => d.year >= yearRange.startYear + 1).map((d) => d.year);
  }, [dataset, yearRange.startYear]);

  const isFiltered = yearRange.startYear !== minYear || yearRange.endYear !== maxYear;

  const handleResetRange = () => {
    setYearRange({ startYear: minYear, endYear: maxYear });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4] text-[#0F1E36]">
      {/* Refined Editorial Header */}
      <header className="border-b border-[#E2DDD4] bg-[#FFFFFF]">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-8 py-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="font-mono text-xs font-medium tracking-wide text-[#4A6B8A]">
                USD/INR | India vs United States
              </p>
              <h1 className="mt-1 font-display text-2xl sm:text-[28px] font-semibold leading-tight tracking-tight text-[#0F1E36] text-balance">
                Exchange Rate Misalignment &amp; Carry Trade Analysis
              </h1>
              <p className="mt-1.5 text-xs text-[#42546D]">
                USD/INR represents INR per USD. A rise in the exchange rate indicates rupee depreciation.
              </p>
            </div>

            <dl className="grid grid-cols-3 gap-x-6 gap-y-1 border-t border-[#E2DDD4] pt-3 lg:border-t-0 lg:pt-0 text-xs shrink-0">
              <div>
                <dt className="text-[#42546D]">Data source</dt>
                <dd className="mt-0.5 font-medium text-[#0F1E36]">FRED</dd>
              </div>
              <div>
                <dt className="text-[#42546D]">Frequency</dt>
                <dd className="mt-0.5 font-medium text-[#0F1E36]">Annual</dd>
              </div>
              <div>
                <dt className="text-[#42546D]">Data period</dt>
                <dd className="mt-0.5 font-mono font-medium text-[#0F1E36] tabular-nums">
                  {dataset.length > 0 ? `${minYear}–${maxYear}` : '2012–2025'}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </header>

      {/* Navigation Tabs & Year-Range Controls */}
      <div className="border-b border-[#E2DDD4] bg-[#FAF8F4]">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            {/* Two Main Tabs */}
            <nav aria-label="Analysis Sections" className="flex items-center gap-6 overflow-x-auto">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'ppp'}
                onClick={() => setActiveTab('ppp')}
                className={`relative py-3.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#0F1E36] ${
                  activeTab === 'ppp'
                    ? 'text-[#0F1E36]'
                    : 'text-[#42546D] hover:text-[#0F1E36]'
                }`}
              >
                PPP &amp; Currency Misalignment
                {activeTab === 'ppp' && (
                  <span
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#0F1E36]"
                    aria-hidden="true"
                  />
                )}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'carry'}
                onClick={() => setActiveTab('carry')}
                className={`relative py-3.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#0F1E36] ${
                  activeTab === 'carry'
                    ? 'text-[#0F1E36]'
                    : 'text-[#42546D] hover:text-[#0F1E36]'
                }`}
              >
                Interest Rate Parity &amp; Carry Trade
                {activeTab === 'carry' && (
                  <span
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#0F1E36]"
                    aria-hidden="true"
                  />
                )}
              </button>
            </nav>

            {/* Year-Range Filter Bar */}
            {!loading && !error && dataset.length > 0 && (
              <div className="flex flex-wrap items-center gap-2.5 pb-3 md:pb-0 text-xs">
                <span className="text-[#42546D] font-medium whitespace-nowrap">Sample window:</span>

                <div className="flex items-center gap-1.5">
                  <label htmlFor="start-year-select" className="sr-only">
                    Start year
                  </label>
                  <select
                    id="start-year-select"
                    value={yearRange.startYear}
                    onChange={(e) => {
                      const nextStart = Number(e.target.value);
                      setYearRange((prev) => ({
                        startYear: nextStart,
                        endYear: Math.max(prev.endYear, nextStart + 1),
                      }));
                    }}
                    className="h-8 rounded border border-[#D4CEC3] bg-[#FFFFFF] px-2.5 font-mono text-xs text-[#0F1E36] tabular-nums focus:border-[#0F1E36] focus:outline-none"
                  >
                    {startYearOptions.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>

                  <span className="text-[#42546D]" aria-hidden="true">
                    –
                  </span>

                  <label htmlFor="end-year-select" className="sr-only">
                    End year
                  </label>
                  <select
                    id="end-year-select"
                    value={yearRange.endYear}
                    onChange={(e) => {
                      const nextEnd = Number(e.target.value);
                      setYearRange((prev) => ({
                        startYear: Math.min(prev.startYear, Math.min(nextEnd - 1, latestValidPppYear)),
                        endYear: nextEnd,
                      }));
                    }}
                    className="h-8 rounded border border-[#D4CEC3] bg-[#FFFFFF] px-2.5 font-mono text-xs text-[#0F1E36] tabular-nums focus:border-[#0F1E36] focus:outline-none"
                  >
                    {endYearOptions.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Preset range buttons */}
                <div className="hidden sm:flex items-center border border-[#D4CEC3] bg-[#FFFFFF] rounded overflow-hidden divide-x divide-[#D4CEC3]">
                  <button
                    type="button"
                    onClick={() => setYearRange({ startYear: 2012, endYear: 2019 })}
                    className={`px-2.5 py-1.5 text-[11px] font-mono tabular-nums whitespace-nowrap transition-colors ${
                      yearRange.startYear === 2012 && yearRange.endYear === 2019
                        ? 'bg-[#0F1E36] text-[#FAF8F4]'
                        : 'text-[#42546D] hover:bg-[#F3EFE7] hover:text-[#0F1E36]'
                    }`}
                  >
                    2012–19
                  </button>
                  <button
                    type="button"
                    onClick={() => setYearRange({ startYear: 2020, endYear: maxYear })}
                    className={`px-2.5 py-1.5 text-[11px] font-mono tabular-nums whitespace-nowrap transition-colors ${
                      yearRange.startYear === 2020 && yearRange.endYear === maxYear
                        ? 'bg-[#0F1E36] text-[#FAF8F4]'
                        : 'text-[#42546D] hover:bg-[#F3EFE7] hover:text-[#0F1E36]'
                    }`}
                  >
                    2020–25
                  </button>
                  <button
                    type="button"
                    onClick={handleResetRange}
                    className={`px-2.5 py-1.5 text-[11px] font-mono tabular-nums whitespace-nowrap transition-colors ${
                      !isFiltered
                        ? 'bg-[#0F1E36] text-[#FAF8F4]'
                        : 'text-[#42546D] hover:bg-[#F3EFE7] hover:text-[#0F1E36]'
                    }`}
                  >
                    Full
                  </button>
                </div>

                {isFiltered && (
                  <button
                    type="button"
                    onClick={handleResetRange}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-[#4A6B8A] hover:text-[#0F1E36] transition-colors whitespace-nowrap"
                    title="Reset to full dataset range"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Viewport */}
      <main className="flex-1 mx-auto w-full max-w-[1200px] px-4 sm:px-8 py-7 sm:py-9">
        {loading && (
          <div className="space-y-6" aria-busy="true" aria-label="Loading macroeconomic dataset">
            <div className="grid grid-cols-1 md:grid-cols-3 border border-[#E2DDD4] bg-[#FFFFFF] divide-y md:divide-y-0 md:divide-x divide-[#E2DDD4]">
              {[0, 1, 2].map((i) => (
                <div key={i} className="p-6 space-y-3 animate-pulse">
                  <div className="h-3 w-32 bg-[#E2DDD4] rounded" />
                  <div className="h-7 w-24 bg-[#E2DDD4] rounded" />
                  <div className="h-3 w-40 bg-[#F3EFE7] rounded" />
                </div>
              ))}
            </div>
            <div className="h-[380px] border border-[#E2DDD4] bg-[#FFFFFF] p-6 animate-pulse">
              <div className="h-5 w-64 bg-[#E2DDD4] rounded" />
              <div className="mt-6 h-[290px] w-full bg-[#FAF8F4] rounded" />
            </div>
          </div>
        )}

        {error && (
          <div className="border border-[#E6C5C2] bg-[#FBEFEE] p-6 text-sm text-[#A63A32]">
            <p className="font-medium">Unable to load dataset</p>
            <p className="mt-1 text-xs">{error}</p>
            <button
              type="button"
              onClick={() => void fetchDataset()}
              className="mt-4 rounded border border-[#A63A32] bg-[#FFFFFF] px-4 py-1.5 text-xs font-medium text-[#A63A32] hover:bg-[#FBEFEE]"
            >
              Retry loading CSV
            </button>
          </div>
        )}

        {!loading && !error && filteredData.length > 0 && (
          <>
            {activeTab === 'ppp' ? (
              <TabPppMisalignment data={filteredData} allData={dataset} />
            ) : (
              <TabCarryTrade data={filteredData} allData={dataset} />
            )}
          </>
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E2DDD4] bg-[#FFFFFF]">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-8 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#42546D]">
          <span>
            Source: Federal Reserve Economic Data (FRED) · Annual Frequency ({minYear}–{maxYear})
          </span>
          <span>
            International Financial Management · USD/INR Spot, Relative PPP &amp; Uncovered Carry Trade
          </span>
        </div>
      </footer>
    </div>
  );
}
