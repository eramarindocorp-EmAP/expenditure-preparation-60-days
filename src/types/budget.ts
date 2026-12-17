export type BudgetCategory = 'CAPEX' | 'OPEX';

export type Department =
  | 'Executive (BOC & BOD)'
  | 'Legal & Compliance'
  | 'Finance, Audit & Tax'
  | 'IT & Telekomunikasi'
  | 'Logistik & Warehouse'
  | 'Fleet & Perkapalan'
  | 'HR, Training & GA'
  | 'Facility, Sewa & Keamanan';

export type BudgetStatus = 'Planned' | 'In Progress' | 'Completed' | 'Delayed';

export type BudgetPeriod =
  | 'Periode 1 (Hari 1-15)'
  | 'Periode 2 (Hari 16-30)'
  | 'Periode 3 (Hari 31-45)'
  | 'Periode 4 (Hari 46-60)';

export interface BudgetItem {
  id: string;
  code: string;
  category: BudgetCategory;
  department: Department;
  region: 'Jakarta Pusat' | 'Jakarta Utara (Pelabuhan/Gudang)' | 'Jakarta Selatan' | 'Jabodetabek';
  activity: string;
  qty: number;
  unit: string;
  unitRateIdr: number;
  ppnRatePct: number;
  pphRatePct: number;
  pphLabel: string;
  startDay: number; // 1 to 60
  durationDays: number; // >= 1
  actualSpendIdr: number;
  status: BudgetStatus;
  notes: string;
}

export interface GlobalAssumptions {
  contingencyPct: number; // default 15
  defaultPpnPct: number; // default 11
  includePphInBudget: boolean;
  usdIdrRate: number;
  projectStartDate: string; // '2026-12-01'
  totalDays: number; // 60
  evaluationDay: number; // current cut-off day for S-Curve Planning vs Actual (e.g., 24)
}

export interface FilterState {
  category: 'ALL' | BudgetCategory;
  department: 'ALL' | Department;
  period: 'ALL' | BudgetPeriod;
  status: 'ALL' | BudgetStatus;
  search: string;
}

export type MainTab = 'dashboard' | 'analisis' | 'data';

export interface CalculatedBudgetItem extends BudgetItem {
  baseTotalIdr: number;
  ppnIdr: number;
  pphIdr: number;
  contingencyIdr: number;
  grandTotalIdr: number;
  endDay: number;
  startDate: string;
  endDate: string;
  period: BudgetPeriod;
  progressPct: number;
  varianceIdr: number;
}
