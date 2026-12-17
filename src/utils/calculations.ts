import {
  BudgetItem,
  BudgetPeriod,
  CalculatedBudgetItem,
  Department,
  FilterState,
  GlobalAssumptions,
} from '../types/budget';

export const DEPARTMENTS: Department[] = [
  'Executive (BOC & BOD)',
  'Legal & Compliance',
  'Finance, Audit & Tax',
  'IT & Telekomunikasi',
  'Logistik & Warehouse',
  'Fleet & Perkapalan',
  'HR, Training & GA',
  'Facility, Sewa & Keamanan',
];

export const PERIODS: BudgetPeriod[] = [
  'Periode 1 (Hari 1-15)',
  'Periode 2 (Hari 16-30)',
  'Periode 3 (Hari 31-45)',
  'Periode 4 (Hari 46-60)',
];

export function addDaysIso(baseIso: string, offsetDays: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offsetDays));
  return dt.toISOString().slice(0, 10);
}

export function getPeriodForDay(day: number): BudgetPeriod {
  if (day <= 15) return 'Periode 1 (Hari 1-15)';
  if (day <= 30) return 'Periode 2 (Hari 16-30)';
  if (day <= 45) return 'Periode 3 (Hari 31-45)';
  return 'Periode 4 (Hari 46-60)';
}

export function calculateItems(
  items: BudgetItem[],
  assumptions: GlobalAssumptions
): CalculatedBudgetItem[] {
  return items.map((item) => {
    const startDay = Math.max(1, Math.min(assumptions.totalDays, Math.round(item.startDay)));
    const maxDur = Math.max(1, assumptions.totalDays - startDay + 1);
    const durationDays = Math.max(1, Math.min(maxDur, Math.round(item.durationDays)));
    const endDay = startDay + durationDays - 1;

    const baseTotalIdr = Math.max(0, item.qty * item.unitRateIdr);
    const ppnIdr = baseTotalIdr * (Math.max(0, item.ppnRatePct) / 100);
    const pphIdr = assumptions.includePphInBudget
      ? baseTotalIdr * (Math.max(0, item.pphRatePct) / 100)
      : 0;
    const contingencyIdr = baseTotalIdr * (Math.max(0, assumptions.contingencyPct) / 100);
    const grandTotalIdr = baseTotalIdr + ppnIdr + pphIdr + contingencyIdr;

    const progressPct =
      baseTotalIdr > 0 ? Math.min(150, (item.actualSpendIdr / baseTotalIdr) * 100) : 0;
    const varianceIdr = baseTotalIdr - item.actualSpendIdr;

    return {
      ...item,
      startDay,
      durationDays,
      endDay,
      startDate: addDaysIso(assumptions.projectStartDate, startDay - 1),
      endDate: addDaysIso(assumptions.projectStartDate, endDay - 1),
      period: getPeriodForDay(startDay),
      baseTotalIdr,
      ppnIdr,
      pphIdr,
      contingencyIdr,
      grandTotalIdr,
      progressPct,
      varianceIdr,
    };
  });
}

export function filterItems(
  items: CalculatedBudgetItem[],
  filters: FilterState
): CalculatedBudgetItem[] {
  const q = filters.search.trim().toLowerCase();
  return items.filter((item) => {
    if (filters.category !== 'ALL' && item.category !== filters.category) return false;
    if (filters.department !== 'ALL' && item.department !== filters.department) return false;
    if (filters.period !== 'ALL' && item.period !== filters.period) return false;
    if (filters.status !== 'ALL' && item.status !== filters.status) return false;
    if (q) {
      const hay = `${item.code} ${item.activity} ${item.department} ${item.region} ${item.notes}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export interface SummaryMetrics {
  itemCount: number;
  capexCount: number;
  opexCount: number;
  totalBaseIdr: number;
  totalPpnIdr: number;
  totalPphIdr: number;
  totalContingencyIdr: number;
  grandTotalIdr: number;
  capexBaseIdr: number;
  opexBaseIdr: number;
  capexGrandIdr: number;
  opexGrandIdr: number;
  totalActualIdr: number;
  varianceBaseIdr: number;
  absorptionPct: number;
  completedCount: number;
  inProgressCount: number;
  plannedCount: number;
  delayedCount: number;
}

export function computeSummaryMetrics(items: CalculatedBudgetItem[]): SummaryMetrics {
  let capexCount = 0;
  let opexCount = 0;
  let totalBaseIdr = 0;
  let totalPpnIdr = 0;
  let totalPphIdr = 0;
  let totalContingencyIdr = 0;
  let grandTotalIdr = 0;
  let capexBaseIdr = 0;
  let opexBaseIdr = 0;
  let capexGrandIdr = 0;
  let opexGrandIdr = 0;
  let totalActualIdr = 0;
  let completedCount = 0;
  let inProgressCount = 0;
  let plannedCount = 0;
  let delayedCount = 0;

  for (const it of items) {
    totalBaseIdr += it.baseTotalIdr;
    totalPpnIdr += it.ppnIdr;
    totalPphIdr += it.pphIdr;
    totalContingencyIdr += it.contingencyIdr;
    grandTotalIdr += it.grandTotalIdr;
    totalActualIdr += it.actualSpendIdr;

    if (it.category === 'CAPEX') {
      capexCount++;
      capexBaseIdr += it.baseTotalIdr;
      capexGrandIdr += it.grandTotalIdr;
    } else {
      opexCount++;
      opexBaseIdr += it.baseTotalIdr;
      opexGrandIdr += it.grandTotalIdr;
    }

    if (it.status === 'Completed') completedCount++;
    else if (it.status === 'In Progress') inProgressCount++;
    else if (it.status === 'Delayed') delayedCount++;
    else plannedCount++;
  }

  const varianceBaseIdr = totalBaseIdr - totalActualIdr;
  const absorptionPct = totalBaseIdr > 0 ? (totalActualIdr / totalBaseIdr) * 100 : 0;

  return {
    itemCount: items.length,
    capexCount,
    opexCount,
    totalBaseIdr,
    totalPpnIdr,
    totalPphIdr,
    totalContingencyIdr,
    grandTotalIdr,
    capexBaseIdr,
    opexBaseIdr,
    capexGrandIdr,
    opexGrandIdr,
    totalActualIdr,
    varianceBaseIdr,
    absorptionPct,
    completedCount,
    inProgressCount,
    plannedCount,
    delayedCount,
  };
}

export interface SCurvePoint {
  day: number;
  date: string;
  weekLabel: string;
  plannedDailyIdr: number;
  plannedCumIdr: number;
  plannedCumPct: number;
  plannedGrandCumIdr: number;
  actualCumIdr: number | null;
  actualCumPct: number | null;
}

export function computeSCurve(
  items: CalculatedBudgetItem[],
  assumptions: GlobalAssumptions
): SCurvePoint[] {
  const totalDays = assumptions.totalDays;
  const evalDay = Math.max(1, Math.min(totalDays, assumptions.evaluationDay));
  const dailyPlan = new Array<number>(totalDays + 1).fill(0);
  const dailyPlanGrand = new Array<number>(totalDays + 1).fill(0);
  const dailyActual = new Array<number>(totalDays + 1).fill(0);

  for (const item of items) {
    const dur = item.durationDays;
    // Smooth sine-bell weight for planned S-curve distribution across item's window
    const weights: number[] = [];
    let weightSum = 0;
    for (let offset = 0; offset < dur; offset++) {
      const progress = (offset + 0.5) / dur;
      const w = 0.35 + 0.65 * Math.sin(Math.PI * progress);
      weights.push(w);
      weightSum += w;
    }

    for (let offset = 0; offset < dur; offset++) {
      const day = item.startDay + offset;
      if (day >= 1 && day <= totalDays) {
        const share = weights[offset] / weightSum;
        dailyPlan[day] += item.baseTotalIdr * share;
        dailyPlanGrand[day] += item.grandTotalIdr * share;
      }
    }

    // Distribute actual spend up to min(endDay, evalDay), or up to evalDay if started
    if (item.actualSpendIdr > 0) {
      const actStart = Math.min(item.startDay, evalDay);
      const actEnd = Math.min(item.endDay, evalDay);
      const actSpan = Math.max(1, actEnd - actStart + 1);
      const perDayAct = item.actualSpendIdr / actSpan;
      for (let d = actStart; d <= actEnd; d++) {
        if (d >= 1 && d <= totalDays) {
          dailyActual[d] += perDayAct;
        }
      }
    }
  }

  const totalPlannedBase = dailyPlan.reduce((acc, v) => acc + v, 0);
  let cumPlan = 0;
  let cumGrand = 0;
  let cumActual = 0;

  const points: SCurvePoint[] = [];
  for (let d = 1; d <= totalDays; d++) {
    cumPlan += dailyPlan[d];
    cumGrand += dailyPlanGrand[d];
    cumActual += dailyActual[d];

    const weekNum = Math.ceil(d / 7);
    points.push({
      day: d,
      date: addDaysIso(assumptions.projectStartDate, d - 1),
      weekLabel: `M${weekNum}`,
      plannedDailyIdr: dailyPlan[d],
      plannedCumIdr: cumPlan,
      plannedCumPct: totalPlannedBase > 0 ? (cumPlan / totalPlannedBase) * 100 : 0,
      plannedGrandCumIdr: cumGrand,
      actualCumIdr: d <= evalDay ? cumActual : null,
      actualCumPct:
        d <= evalDay ? (totalPlannedBase > 0 ? (cumActual / totalPlannedBase) * 100 : 0) : null,
    });
  }

  return points;
}

export interface PivotGroupRow {
  key: string;
  count: number;
  baseTotalIdr: number;
  contingencyIdr: number;
  ppnIdr: number;
  pphIdr: number;
  grandTotalIdr: number;
  actualIdr: number;
  varianceIdr: number;
  absorptionPct: number;
  sharePct: number;
  weeklySparkline: number[];
}

export function buildPivotByDepartment(
  items: CalculatedBudgetItem[],
  assumptions: GlobalAssumptions
): PivotGroupRow[] {
  const grandAll = items.reduce((s, x) => s + x.grandTotalIdr, 0);

  return DEPARTMENTS.map((dept) => {
    const sub = items.filter((i) => i.department === dept);
    const m = computeSummaryMetrics(sub);
    // 8-week sparkline of planned spend distribution
    const weekly = new Array<number>(9).fill(0);
    for (const it of sub) {
      const perDay = it.baseTotalIdr / it.durationDays;
      for (let d = it.startDay; d <= it.endDay; d++) {
        const wIdx = Math.min(8, Math.floor((d - 1) / 7));
        weekly[wIdx] += perDay;
      }
    }
    // Check if assumptions needed for anything else
    void assumptions;

    return {
      key: dept,
      count: m.itemCount,
      baseTotalIdr: m.totalBaseIdr,
      contingencyIdr: m.totalContingencyIdr,
      ppnIdr: m.totalPpnIdr,
      pphIdr: m.totalPphIdr,
      grandTotalIdr: m.grandTotalIdr,
      actualIdr: m.totalActualIdr,
      varianceIdr: m.varianceBaseIdr,
      absorptionPct: m.absorptionPct,
      sharePct: grandAll > 0 ? (m.grandTotalIdr / grandAll) * 100 : 0,
      weeklySparkline: weekly,
    };
  }).filter((row) => row.count > 0);
}

export function formatIdr(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

export function formatIdrCompact(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}Rp ${(abs / 1_000_000_000).toFixed(2).replace('.', ',')} M`;
  }
  if (abs >= 1_000_000) {
    return `${sign}Rp ${(abs / 1_000_000).toFixed(1).replace('.', ',')} Jt`;
  }
  return formatIdr(value);
}

export function formatUsd(idrValue: number, usdRate: number): string {
  const usd = usdRate > 0 ? idrValue / usdRate : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Math.round(usd));
}
