import { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Clock, AlertTriangle, ArrowUpRight } from 'lucide-react';
import { CalculatedBudgetItem, GlobalAssumptions } from '../types/budget';
import {
  buildPivotByDepartment,
  computeSCurve,
  computeSummaryMetrics,
  formatIdr,
  formatIdrCompact,
  formatUsd,
} from '../utils/calculations';

interface DashboardTabProps {
  items: CalculatedBudgetItem[];
  assumptions: GlobalAssumptions;
  onChangeAssumptions: (next: GlobalAssumptions) => void;
  onInspectItem: (item: CalculatedBudgetItem) => void;
  onJumpToData: () => void;
}

export function DashboardTab({
  items,
  assumptions,
  onChangeAssumptions,
  onInspectItem,
  onJumpToData,
}: DashboardTabProps) {
  const metrics = useMemo(() => computeSummaryMetrics(items), [items]);
  const sCurve = useMemo(() => computeSCurve(items, assumptions), [items, assumptions]);
  const deptPivot = useMemo(
    () => buildPivotByDepartment(items, assumptions),
    [items, assumptions]
  );

  const [hoveredDay, setHoveredDay] = useState<number | null>(null);
  const [hoveredSlice, setHoveredSlice] = useState<string | null>(null);
  const [timelineLimit, setTimelineLimit] = useState<number>(25);

  const evalPoint = sCurve[Math.min(sCurve.length - 1, Math.max(0, assumptions.evaluationDay - 1))];
  const hoveredPoint =
    hoveredDay !== null ? sCurve[Math.min(sCurve.length - 1, Math.max(0, hoveredDay - 1))] : null;

  const activePoint = hoveredPoint ?? evalPoint;

  // Donut Chart Data
  const donutSegments = useMemo(() => {
    const total = metrics.grandTotalIdr || 1;
    const raw = [
      {
        id: 'capex',
        label: 'CAPEX Base (Jakarta)',
        value: metrics.capexBaseIdr,
        color: '#0F2942',
      },
      {
        id: 'opex',
        label: 'OPEX Base (Jakarta)',
        value: metrics.opexBaseIdr,
        color: '#2563EB',
      },
      {
        id: 'contingency',
        label: `Kontingensi (${assumptions.contingencyPct}%)`,
        value: metrics.totalContingencyIdr,
        color: '#D97706',
      },
      {
        id: 'tax',
        label: 'PPN & PPh',
        value: metrics.totalPpnIdr + metrics.totalPphIdr,
        color: '#64748B',
      },
    ];
    let cumulativePct = 0;
    return raw.map((seg) => {
      const pct = (seg.value / total) * 100;
      const startPct = cumulativePct;
      cumulativePct += pct;
      return { ...seg, pct, startPct };
    });
  }, [metrics, assumptions.contingencyPct]);

  // Empty State
  if (items.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-12 text-center space-y-3">
        <p className="text-base font-display font-semibold text-slate-900">
          Tidak ada aktivitas yang cocok dengan filter Slicer
        </p>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          Sesuaikan pilihan kategori, departemen, periode, atau kata kunci pencarian pada panel
          Slicer di atas, atau tambahkan item anggaran baru di tab Data.
        </p>
        <button
          type="button"
          onClick={onJumpToData}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer"
        >
          <span>Buka Tab Data</span>
        </button>
      </div>
    );
  }

  // S-Curve SVG geometry
  const chartW = 920;
  const chartH = 290;
  const padL = 62;
  const padR = 24;
  const padT = 20;
  const padB = 34;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const xForDay = (day: number) =>
    padL + ((day - 1) / Math.max(1, assumptions.totalDays - 1)) * plotW;
  const yForPct = (pct: number) => padT + plotH - (Math.min(110, Math.max(0, pct)) / 100) * plotH;

  const planPath = sCurve
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${xForDay(pt.day).toFixed(1)} ${yForPct(pt.plannedCumPct).toFixed(1)}`)
    .join(' ');

  const planAreaPath = `${planPath} L ${xForDay(assumptions.totalDays).toFixed(1)} ${yForPct(0).toFixed(1)} L ${xForDay(1).toFixed(1)} ${yForPct(0).toFixed(1)} Z`;

  const actualPoints = sCurve.filter((pt) => pt.actualCumPct !== null);
  const actualPath = actualPoints
    .map(
      (pt, idx) =>
        `${idx === 0 ? 'M' : 'L'} ${xForDay(pt.day).toFixed(1)} ${yForPct(pt.actualCumPct ?? 0).toFixed(1)}`
    )
    .join(' ');

  const evalX = xForDay(assumptions.evaluationDay);
  const varianceAtEvalPct =
    (evalPoint?.actualCumPct ?? 0) - (evalPoint?.plannedCumPct ?? 0);

  // Max department value for bar chart scaling
  const maxDeptTotal = Math.max(
    1,
    ...deptPivot.map((d) => Math.max(d.baseTotalIdr, d.actualIdr))
  );

  // Timeline items sorted by startDay
  const sortedTimeline = [...items].sort((a, b) => a.startDay - b.startDay);
  const visibleTimeline = sortedTimeline.slice(0, timelineLimit);

  return (
    <div className="space-y-6">
      {/* Executive Context Line */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold tracking-tight text-slate-900">
            Preparation Expenditure Desember 2026
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Perencanaan Budgeting 60 Hari</span>
            <span aria-hidden="true">·</span>
            <span>Jakarta Based CAPEX & OPEX</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">2026-12-01 — 2027-01-29</span>
            <span aria-hidden="true">·</span>
            <span>Kurs IDR (Unit Rate)</span>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-600 font-mono tabular-nums">
          <span>
            CAPEX: <strong className="text-slate-900">{metrics.capexCount}</strong> item
          </span>
          <span aria-hidden="true">·</span>
          <span>
            OPEX: <strong className="text-slate-900">{metrics.opexCount}</strong> item
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Selesai: <strong className="text-emerald-700">{metrics.completedCount}</strong>
          </span>
        </div>
      </div>

      {/* 4 KPI Cards — Single-elevation, zero pills, tabular numerals */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">
            Subtotal Base Cost (Unit Rate × Qty)
          </div>
          <div className="mt-2 text-2xl font-mono font-semibold tabular-nums text-slate-900">
            {formatIdrCompact(metrics.totalBaseIdr)}
          </div>
          <div className="mt-1 text-xs font-mono tabular-nums text-slate-500">
            {formatIdr(metrics.totalBaseIdr)}
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 font-mono tabular-nums">
            <span>CAPEX {formatIdrCompact(metrics.capexBaseIdr)}</span>
            <span>OPEX {formatIdrCompact(metrics.opexBaseIdr)}</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">
            Kontingensi {assumptions.contingencyPct}% & Pajak (PPN + PPh)
          </div>
          <div className="mt-2 text-2xl font-mono font-semibold tabular-nums text-slate-900">
            {formatIdrCompact(
              metrics.totalContingencyIdr + metrics.totalPpnIdr + metrics.totalPphIdr
            )}
          </div>
          <div className="mt-1 text-xs font-mono tabular-nums text-slate-500">
            Kontingensi {formatIdrCompact(metrics.totalContingencyIdr)}
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 font-mono tabular-nums">
            <span>PPN {formatIdrCompact(metrics.totalPpnIdr)}</span>
            <span>PPh {formatIdrCompact(metrics.totalPphIdr)}</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">
            Grand Total Anggaran 60 Hari
          </div>
          <div className="mt-2 text-2xl font-mono font-semibold tabular-nums text-slate-900">
            {formatIdrCompact(metrics.grandTotalIdr)}
          </div>
          <div className="mt-1 text-xs font-mono tabular-nums text-slate-500">
            {formatIdr(metrics.grandTotalIdr)}
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 font-mono tabular-nums">
            <span>Ekuivalen USD</span>
            <span>{formatUsd(metrics.grandTotalIdr, assumptions.usdIdrRate)}</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="text-xs font-medium text-slate-500">
            Realisasi Aktual vs Base Plan
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <span className="text-2xl font-mono font-semibold tabular-nums text-slate-900">
              {formatIdrCompact(metrics.totalActualIdr)}
            </span>
            <span
              className={`text-xs font-mono font-semibold tabular-nums ${
                metrics.absorptionPct > 100
                  ? 'text-red-600'
                  : metrics.absorptionPct >= 40
                    ? 'text-emerald-700'
                    : 'text-amber-700'
              }`}
            >
              {metrics.absorptionPct.toFixed(1)}%
            </span>
          </div>
          <div className="mt-1 text-xs font-mono tabular-nums text-slate-500">
            Sisa Base: {formatIdrCompact(metrics.varianceBaseIdr)}
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-1.5 text-xs">
            {metrics.absorptionPct > 100 ? (
              <>
                <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0" aria-hidden="true" />
                <span className="text-red-700 font-medium">Melebihi Base Plan</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                <span className="text-emerald-700 font-medium">
                  Terkendali · {metrics.inProgressCount} Berjalan
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* S-Curve Planning vs Actual (60 Hari) */}
      <section className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
          <div>
            <h2 className="text-base font-display font-semibold text-slate-900">
              S-Curve Planning vs Actual (60 Hari)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Akumulasi serapan biaya terencana (Base Plan) dibandingkan realisasi aktual harian
              Desember 2026 – Januari 2027.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <label className="flex items-center gap-3 text-xs text-slate-600">
              <span className="whitespace-nowrap">Cut-Off Evaluasi:</span>
              <input
                type="range"
                min={1}
                max={assumptions.totalDays}
                value={assumptions.evaluationDay}
                onChange={(e) =>
                  onChangeAssumptions({
                    ...assumptions,
                    evaluationDay: Number(e.target.value),
                  })
                }
                className="w-32 accent-slate-900 cursor-pointer"
                aria-label="Pilih hari evaluasi S-Curve"
              />
              <span className="font-mono font-semibold tabular-nums text-slate-900 w-16">
                Hari {assumptions.evaluationDay}
              </span>
            </label>

            <div className="flex items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-700">
                <span className="w-3 h-0.5 bg-slate-900 inline-block" aria-hidden="true" />
                <span>Plan Kumulatif</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-700">
                <span className="w-3 h-0.5 bg-blue-600 inline-block" aria-hidden="true" />
                <span>Actual Kumulatif</span>
              </span>
            </div>
          </div>
        </div>

        {/* Live Readout Strip */}
        {activePoint && (
          <div className="mb-4 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-md flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex flex-wrap items-center gap-3 text-slate-700">
              <span className="font-mono font-semibold text-slate-900">
                Hari {activePoint.day} ({activePoint.date})
              </span>
              <span aria-hidden="true">·</span>
              <span>{activePoint.weekLabel}</span>
              <span aria-hidden="true">·</span>
              <span>
                Plan:{' '}
                <strong className="font-mono tabular-nums text-slate-900">
                  {activePoint.plannedCumPct.toFixed(1)}%
                </strong>{' '}
                <span className="font-mono text-slate-500">
                  ({formatIdrCompact(activePoint.plannedCumIdr)})
                </span>
              </span>
              {activePoint.actualCumPct !== null && activePoint.actualCumIdr !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    Actual:{' '}
                    <strong className="font-mono tabular-nums text-blue-700">
                      {activePoint.actualCumPct.toFixed(1)}%
                    </strong>{' '}
                    <span className="font-mono text-slate-500">
                      ({formatIdrCompact(activePoint.actualCumIdr)})
                    </span>
                  </span>
                </>
              )}
            </div>

            <div className="font-mono tabular-nums">
              Deviasi Cut-Off (H{assumptions.evaluationDay}):{' '}
              <span
                className={`font-semibold ${
                  varianceAtEvalPct >= -5 ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {varianceAtEvalPct >= 0 ? '+' : ''}
                {varianceAtEvalPct.toFixed(1)}%
              </span>
            </div>
          </div>
        )}

        {/* Responsive S-Curve SVG */}
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartW} ${chartH}`}
            className="w-full min-w-[680px] h-auto select-none"
            role="img"
            aria-label="Grafik S-Curve Planning vs Actual 60 Hari"
            onMouseLeave={() => setHoveredDay(null)}
          >
            <defs>
              <linearGradient id="sCurvePlanFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0F2942" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#0F2942" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Horizontal Grid Lines (0%, 25%, 50%, 75%, 100%) */}
            {[0, 25, 50, 75, 100].map((pct) => {
              const y = yForPct(pct);
              return (
                <g key={pct}>
                  <line
                    x1={padL}
                    x2={chartW - padR}
                    y1={y}
                    y2={y}
                    stroke="#E2E8F0"
                    strokeDasharray={pct === 0 ? undefined : '3 3'}
                  />
                  <text
                    x={padL - 10}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-500 text-[11px] font-mono"
                  >
                    {pct}%
                  </text>
                </g>
              );
            })}

            {/* Vertical Week Markers */}
            {[1, 8, 15, 22, 29, 36, 43, 50, 60].map((day) => {
              const x = xForDay(day);
              return (
                <g key={day}>
                  <line
                    x1={x}
                    x2={x}
                    y1={padT}
                    y2={padT + plotH}
                    stroke="#F1F5F9"
                  />
                  <text
                    x={x}
                    y={chartH - 10}
                    textAnchor="middle"
                    className="fill-slate-500 text-[11px] font-mono"
                  >
                    H{day}
                  </text>
                </g>
              );
            })}

            {/* Planned Area + Line */}
            <path d={planAreaPath} fill="url(#sCurvePlanFill)" />
            <path
              d={planPath}
              fill="none"
              stroke="#0F2942"
              strokeWidth={2.5}
              strokeLinejoin="round"
            />

            {/* Cut-Off Reference Line */}
            <line
              x1={evalX}
              x2={evalX}
              y1={padT}
              y2={padT + plotH}
              stroke="#94A3B8"
              strokeDasharray="4 4"
              strokeWidth={1.5}
            />

            {/* Actual Line */}
            {actualPath && (
              <path
                d={actualPath}
                fill="none"
                stroke="#2563EB"
                strokeWidth={2.5}
                strokeLinejoin="round"
              />
            )}

            {/* End point marker on Actual */}
            {evalPoint && evalPoint.actualCumPct !== null && (
              <circle
                cx={xForDay(evalPoint.day)}
                cy={yForPct(evalPoint.actualCumPct)}
                r={4.5}
                fill="#2563EB"
                stroke="#FFFFFF"
                strokeWidth={2}
              />
            )}

            {/* Hover vertical guide & points */}
            {hoveredPoint && (
              <g>
                <line
                  x1={xForDay(hoveredPoint.day)}
                  x2={xForDay(hoveredPoint.day)}
                  y1={padT}
                  y2={padT + plotH}
                  stroke="#CBD5E1"
                  strokeWidth={1}
                />
                <circle
                  cx={xForDay(hoveredPoint.day)}
                  cy={yForPct(hoveredPoint.plannedCumPct)}
                  r={4}
                  fill="#0F2942"
                  stroke="#FFFFFF"
                  strokeWidth={1.5}
                />
                {hoveredPoint.actualCumPct !== null && (
                  <circle
                    cx={xForDay(hoveredPoint.day)}
                    cy={yForPct(hoveredPoint.actualCumPct)}
                    r={4}
                    fill="#2563EB"
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                  />
                )}
              </g>
            )}

            {/* Invisible interactive columns for smooth hover */}
            {sCurve.map((pt) => {
              const colW = plotW / assumptions.totalDays;
              const x = xForDay(pt.day) - colW / 2;
              return (
                <rect
                  key={pt.day}
                  x={x}
                  y={padT}
                  width={colW}
                  height={plotH}
                  fill="transparent"
                  onMouseEnter={() => setHoveredDay(pt.day)}
                />
              );
            })}
          </svg>
        </div>
      </section>

      {/* Bar Chart (Departmental Plan vs Actual) & Donut Chart (Cost Composition) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Bar Chart: 7 cols */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-display font-semibold text-slate-900">
                Alokasi & Realisasi per Departemen
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Perbandingan Base Plan vs Realisasi Aktual (IDR)
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-slate-900 rounded-xs inline-block" aria-hidden="true" />
                <span>Plan</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-blue-600 rounded-xs inline-block" aria-hidden="true" />
                <span>Aktual</span>
              </span>
            </div>
          </div>

          <div className="space-y-3.5 flex-1">
            {deptPivot.map((dept) => {
              const planW = (dept.baseTotalIdr / maxDeptTotal) * 100;
              const actualW = (dept.actualIdr / maxDeptTotal) * 100;
              return (
                <div key={dept.key} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-800 truncate">{dept.key}</span>
                    <span className="font-mono tabular-nums text-slate-600 whitespace-nowrap shrink-0">
                      {formatIdrCompact(dept.actualIdr)} / {formatIdrCompact(dept.baseTotalIdr)} (
                      {dept.absorptionPct.toFixed(0)}%)
                    </span>
                  </div>
                  <div className="space-y-1">
                    <div className="h-2.5 bg-slate-100 rounded-xs overflow-hidden">
                      <div
                        className="h-full bg-slate-900 rounded-xs"
                        style={{ width: `${Math.min(100, planW)}%` }}
                      />
                    </div>
                    <div className="h-2 bg-slate-100 rounded-xs overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-xs"
                        style={{ width: `${Math.min(100, actualW)}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Donut Chart: 5 cols */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-6 flex flex-col">
          <div>
            <h2 className="text-base font-display font-semibold text-slate-900">
              Komposisi Grand Total Anggaran
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              CAPEX vs OPEX vs Kontingensi {assumptions.contingencyPct}% vs Pajak
            </p>
          </div>

          <div className="my-6 flex items-center justify-center">
            <div className="relative w-48 h-48">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
                {donutSegments.map((seg) => {
                  const radius = 44;
                  const circumference = 2 * Math.PI * radius;
                  const strokeDasharray = `${(seg.pct / 100) * circumference} ${circumference}`;
                  const strokeDashoffset = -((seg.startPct / 100) * circumference);
                  const isDimmed = hoveredSlice !== null && hoveredSlice !== seg.id;
                  return (
                    <circle
                      key={seg.id}
                      cx="60"
                      cy="60"
                      r={radius}
                      fill="transparent"
                      stroke={seg.color}
                      strokeWidth={hoveredSlice === seg.id ? 19 : 16}
                      strokeDasharray={strokeDasharray}
                      strokeDashoffset={strokeDashoffset}
                      opacity={isDimmed ? 0.35 : 1}
                      className="transition-opacity duration-150 cursor-pointer"
                      onMouseEnter={() => setHoveredSlice(seg.id)}
                      onMouseLeave={() => setHoveredSlice(null)}
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
                <span className="text-[11px] text-slate-500">Grand Total</span>
                <span className="text-sm font-mono font-bold tabular-nums text-slate-900 mt-0.5">
                  {formatIdrCompact(metrics.grandTotalIdr)}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-slate-100 mt-auto">
            {donutSegments.map((seg) => (
              <div
                key={seg.id}
                onMouseEnter={() => setHoveredSlice(seg.id)}
                onMouseLeave={() => setHoveredSlice(null)}
                className="flex items-center justify-between gap-2 text-xs py-1 px-1.5 rounded hover:bg-slate-50 cursor-default"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-xs shrink-0"
                    style={{ backgroundColor: seg.color }}
                    aria-hidden="true"
                  />
                  <span className="text-slate-700 truncate">{seg.label}</span>
                </div>
                <div className="font-mono tabular-nums text-slate-900 whitespace-nowrap shrink-0">
                  {formatIdrCompact(seg.value)}{' '}
                  <span className="text-slate-400">({seg.pct.toFixed(1)}%)</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* 60-Day Activity Timeline (Gantt Schedule) */}
      <section id="timeline" className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-base font-display font-semibold text-slate-900">
              Timeline Aktivitas 60 Hari (Desember 2026 – Januari 2027)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Klik baris aktivitas mana pun untuk meninjau atau memperbarui Unit Rate, jadwal, dan
              realisasi aktual.
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <Calendar className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
              <span className="font-mono tabular-nums">
                {visibleTimeline.length} dari {sortedTimeline.length} aktivitas
              </span>
            </span>
            {sortedTimeline.length > timelineLimit && (
              <button
                type="button"
                onClick={() => setTimelineLimit((v) => v + 25)}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
              >
                Tampilkan Lebih Banyak
              </button>
            )}
            {timelineLimit > 25 && (
              <button
                type="button"
                onClick={() => setTimelineLimit(25)}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Ringkas
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto sheet-scroll border border-slate-200 rounded-md">
          <div className="min-w-[980px]">
            {/* Timeline Header */}
            <div className="grid grid-cols-12 bg-slate-50 border-b border-slate-200 text-[11px] font-medium text-slate-600">
              <div className="col-span-4 px-3 py-2.5 border-r border-slate-200">
                Aktivitas & Departemen
              </div>
              <div className="col-span-2 px-3 py-2.5 border-r border-slate-200 text-right">
                Base Plan (IDR)
              </div>
              <div className="col-span-6 grid grid-cols-8 divide-x divide-slate-200">
                {['M1 (1-7)', 'M2 (8-15)', 'M3 (16-22)', 'M4 (23-30)', 'M5 (31-37)', 'M6 (38-45)', 'M7 (46-52)', 'M8 (53-60)'].map(
                  (w) => (
                    <div key={w} className="px-1 py-2.5 text-center font-mono text-[10px]">
                      {w}
                    </div>
                  )
                )}
              </div>
            </div>

            {/* Timeline Rows */}
            <div className="divide-y divide-slate-100">
              {visibleTimeline.map((it) => {
                const leftPct = ((it.startDay - 1) / assumptions.totalDays) * 100;
                const widthPct = Math.max(
                  2.5,
                  (it.durationDays / assumptions.totalDays) * 100
                );
                const barBg =
                  it.status === 'Completed'
                    ? 'bg-emerald-600'
                    : it.status === 'Delayed'
                      ? 'bg-red-600'
                      : it.category === 'CAPEX'
                        ? 'bg-slate-900'
                        : 'bg-blue-600';

                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => onInspectItem(it)}
                    className="w-full grid grid-cols-12 items-center hover:bg-slate-50 transition-colors text-left cursor-pointer group"
                  >
                    <div className="col-span-4 px-3 py-2 border-r border-slate-100 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-900 truncate group-hover:text-blue-700">
                          {it.activity}
                        </span>
                        <ArrowUpRight
                          className="w-3.5 h-3.5 text-slate-300 group-hover:text-blue-700 shrink-0"
                          aria-hidden="true"
                        />
                      </div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        <span className="font-mono">{it.code}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{it.category}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{it.department}</span>
                      </div>
                    </div>

                    <div className="col-span-2 px-3 py-2 border-r border-slate-100 text-right">
                      <div className="text-xs font-mono tabular-nums text-slate-900">
                        {formatIdrCompact(it.baseTotalIdr)}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-slate-400">
                        H{it.startDay}–H{it.endDay} ({it.durationDays}h)
                      </div>
                    </div>

                    <div className="col-span-6 relative h-10 px-1 flex items-center">
                      {/* Eval Day vertical guide */}
                      <div
                        className="absolute top-0 bottom-0 w-px bg-slate-300/70 pointer-events-none"
                        style={{
                          left: `${(assumptions.evaluationDay / assumptions.totalDays) * 100}%`,
                        }}
                        aria-hidden="true"
                      />

                      {/* Gantt Bar */}
                      <div
                        className="relative h-5 rounded-xs overflow-hidden bg-slate-200"
                        style={{
                          marginLeft: `${leftPct}%`,
                          width: `${widthPct}%`,
                        }}
                        title={`${it.activity}: Hari ${it.startDay} s/d ${it.endDay} (${it.progressPct.toFixed(0)}% terserap)`}
                      >
                        <div
                          className={`h-full ${barBg} transition-all`}
                          style={{ width: `${Math.max(18, Math.min(100, it.progressPct || 100))}%`, opacity: it.actualSpendIdr > 0 ? 1 : 0.45 }}
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Status Legend */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-4 text-[11px] text-slate-500">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-slate-900 inline-block" aria-hidden="true" />
              <span>CAPEX Berjalan/Plan</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-blue-600 inline-block" aria-hidden="true" />
              <span>OPEX Berjalan/Plan</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" aria-hidden="true" />
              <span>Completed</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3 h-3 text-slate-400" aria-hidden="true" />
              <span>Garis tipis: Cut-Off Hari {assumptions.evaluationDay}</span>
            </span>
          </div>
          <span className="font-mono">Skala: Hari 1 (2026-12-01) s/d Hari 60 (2027-01-29)</span>
        </div>
      </section>
    </div>
  );
}
