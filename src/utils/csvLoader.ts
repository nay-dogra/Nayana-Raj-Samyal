import { MacroObservation } from '../types/macroData';

export const DATASET_CSV_PATH = '/assets/aistudio/USD_INR_Dashboard_Data_aca8b681.csv';

function parseOptionalNumber(raw: string | undefined): number | null {
  if (raw === undefined) return null;
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseRequiredNumber(raw: string | undefined, field: string, year: string): number {
  const value = parseOptionalNumber(raw);
  if (value === null) {
    throw new Error(`Missing required numeric field "${field}" for year ${year}`);
  }
  return value;
}

export function parseMacroCsv(csvText: string): MacroObservation[] {
  const lines = csvText
    .trim()
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0);

  if (lines.length < 2) {
    throw new Error('CSV dataset contains no data rows.');
  }

  const headers = lines[0].split(',').map((h) => h.trim());
  const indexOf = (name: string): number => {
    const idx = headers.indexOf(name);
    if (idx === -1) {
      throw new Error(`Expected column "${name}" not found in CSV dataset.`);
    }
    return idx;
  };

  const col = {
    Year: indexOf('Year'),
    Annual_Avg_Spot_USDINR: indexOf('Annual_Avg_Spot_USDINR'),
    Year_End_Spot_USDINR: indexOf('Year_End_Spot_USDINR'),
    India_Inflation_pct: indexOf('India_Inflation_pct'),
    US_Inflation_pct: indexOf('US_Inflation_pct'),
    PPP_Implied_USDINR: indexOf('PPP_Implied_USDINR'),
    PPP_Misalignment_pct: indexOf('PPP_Misalignment_pct'),
    PPP_Status: indexOf('PPP_Status'),
    India_Interest_Annual_Avg_pct: indexOf('India_Interest_Annual_Avg_pct'),
    US_Interest_Annual_Avg_pct: indexOf('US_Interest_Annual_Avg_pct'),
    India_US_Interest_Differential_pp: indexOf('India_US_Interest_Differential_pp'),
    Annual_USDINR_Change_pct: indexOf('Annual_USDINR_Change_pct'),
    Uncovered_Carry_Return_pct: indexOf('Uncovered_Carry_Return_pct'),
    Carry_Profitability_Index: indexOf('Carry_Profitability_Index'),
    Carry_Status: indexOf('Carry_Status'),
  };

  const rows: MacroObservation[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cells = lines[i].split(',');
    const yearRaw = cells[col.Year]?.trim() ?? '';
    const year = parseRequiredNumber(yearRaw, 'Year', yearRaw);

    rows.push({
      year,
      annualAvgSpot: parseRequiredNumber(cells[col.Annual_Avg_Spot_USDINR], 'Annual_Avg_Spot_USDINR', yearRaw),
      yearEndSpot: parseRequiredNumber(cells[col.Year_End_Spot_USDINR], 'Year_End_Spot_USDINR', yearRaw),
      indiaInflationPct: parseOptionalNumber(cells[col.India_Inflation_pct]),
      usInflationPct: parseOptionalNumber(cells[col.US_Inflation_pct]),
      pppImpliedSpot: parseOptionalNumber(cells[col.PPP_Implied_USDINR]),
      pppMisalignmentPct: parseOptionalNumber(cells[col.PPP_Misalignment_pct]),
      pppStatus: (cells[col.PPP_Status] ?? 'Not available').trim(),
      indiaInterestPct: parseRequiredNumber(cells[col.India_Interest_Annual_Avg_pct], 'India_Interest_Annual_Avg_pct', yearRaw),
      usInterestPct: parseRequiredNumber(cells[col.US_Interest_Annual_Avg_pct], 'US_Interest_Annual_Avg_pct', yearRaw),
      interestDifferentialPp: parseRequiredNumber(cells[col.India_US_Interest_Differential_pp], 'India_US_Interest_Differential_pp', yearRaw),
      annualSpotChangePct: parseOptionalNumber(cells[col.Annual_USDINR_Change_pct]),
      uncoveredCarryReturnPct: parseOptionalNumber(cells[col.Uncovered_Carry_Return_pct]),
      carryProfitabilityIndex: parseRequiredNumber(cells[col.Carry_Profitability_Index], 'Carry_Profitability_Index', yearRaw),
      carryStatus: (cells[col.Carry_Status] ?? 'Not available').trim(),
    });
  }

  return rows.sort((a, b) => a.year - b.year);
}

export async function loadMacroDataset(): Promise<MacroObservation[]> {
  const response = await fetch(DATASET_CSV_PATH);
  if (!response.ok) {
    throw new Error(`Unable to load CSV dataset (${response.status} ${response.statusText}).`);
  }
  const text = await response.text();
  return parseMacroCsv(text);
}
