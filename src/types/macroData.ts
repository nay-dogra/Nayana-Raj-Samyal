export interface MacroObservation {
  year: number;
  annualAvgSpot: number;
  yearEndSpot: number;
  indiaInflationPct: number | null;
  usInflationPct: number | null;
  pppImpliedSpot: number | null;
  pppMisalignmentPct: number | null;
  pppStatus: string;
  indiaInterestPct: number;
  usInterestPct: number;
  interestDifferentialPp: number;
  annualSpotChangePct: number | null;
  uncoveredCarryReturnPct: number | null;
  carryProfitabilityIndex: number;
  carryStatus: string;
}

export type DashboardTab = 'ppp' | 'carry';

export interface YearRange {
  startYear: number;
  endYear: number;
}
