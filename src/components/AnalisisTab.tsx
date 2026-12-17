import { useMemo, useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { CalculatedBudgetItem, GlobalAssumptions } from '../types/budget';
import {
  buildPivotByDepartment,
  computeSummaryMetrics,
  formatIdr,
  formatIdrCompact,
  PERIODS,
} from '../utils/calculations';

interface AnalisisTabProps {
  items: CalculatedBudgetItem[];
  assumptions: GlobalAssumptions;
}

function MiniSparkline({ values }: { values: number[] }) {
  const max = Math.max(1, ...values);
  const w = 96;
  const h = 24;
  const step = w / Math.max(1, values.length - 1);
  const pts = values
    .map((v, i) => `${(i * step).toFixed(1)},${(h - 3 - (v / max) * (h - 6)).toFixed(1)}`)
    .join(' ');
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="inline-block align-middle">
      <polyline
        fill="none"
        stroke="#0F2942"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts}
      />
    </svg>
  );
}

const SHEET_FORMULAS = [
  {
    name: 'SUMIFS (Total Base per Kategori)',
    formula: '=SUMIFS(Data!$N$2:$N$68, Data!$B$2:$B$68, "CAPEX")',
  },
  {
    name: 'SUMIFS (Grand Total per Departemen)',
    formula: '=SUMIFS(Data!$T$2:$T$68, Data!$C$2:$C$68, A12)',
  },
  {
    name: 'QUERY (Google Sheets Pivot Departemen)',
    formula:
      '=QUERY(Data!A1:U68, "SELECT C, COUNT(A), SUM(N), SUM(S), SUM(P), SUM(R), SUM(T), SUM(U) GROUP BY C ORDER BY SUM(T) DESC", 1)',
  },
  {
    name: 'FILTER (Item Belum Selesai / Aktif)',
    formula: '=FILTER(Data!A2:X68, Data!X2:X68<>"Completed")',
  },
  {
    name: 'SPARKLINE (Tren Mingguan S-Curve)',
    formula: '=SPARKLINE(Analisis!E30:E38, {"charttype","line";"color","#0F2942";"linewidth",2})',
  },
];

export function AnalisisTab({ items, assumptions }: AnalisisTabProps) {
  const metrics = useMemo(() => computeSummaryMetrics(items), [items]);
  const deptPivot = useMemo(
    () => buildPivotByDepartment(items, assumptions),
    [items, assumptions]
  );

  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const categoryRows = useMemo(() => {
    return (['CAPEX', 'OPEX'] as const)
      .map((cat) => {
        const sub = items.filter((i) => i.category === cat);
        const m = computeSummaryMetrics(sub);
        return {
          category: cat,
          label:
            cat === 'CAPEX'
              ? 'Jakarta Based - Capital Expenditure (CAPEX)'
              : 'Jakarta Based - Operation (OPEX)',
          ...m,
        };
      })
      .filter((r) => r.itemCount > 0);
  }, [items]);

  const periodRows = useMemo(() => {
    return PERIODS.map((p) => {
      const sub = items.filter((i) => i.period === p);
      const m = computeSummaryMetrics(sub);
      return { period: p, ...m };
    }).filter((r) => r.itemCount > 0);
  }, [items]);

  const taxBreakdown = useMemo(() => {
    const map = new Map<string, { label: string; count: number; baseIdr: number; taxIdr: number }>();
    for (const it of items) {
      const key = it.pphLabel;
      const cur = map.get(key) ?? { label: key, count: 0, baseIdr: 0, taxIdr: 0 };
      cur.count += 1;
      cur.baseIdr += it.baseTotalIdr;
      cur.taxIdr += it.pphIdr;
      map.set(key, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.taxIdr - a.taxIdr);
  }, [items]);

  const handleCopy = (idx: number, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1500);
  };

  if (items.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
        <p className="text-base font-display font-semibold text-slate-900">
          Tidak ada data untuk dianalisis
        </p>
        <p className="text-sm text-slate-500 mt-1">
          Reset filter Slicer untuk menampilkan kembali ringkasan Pivot dan Pajak.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-display font-bold text-slate-900">
          Analisis & Pivot Anggaran 60 Hari
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Ringkasan agregasi dinamis (setara SUMIFS / QUERY / SPARKLINE) yang terhubung dengan
          Slicer aktif.
        </p>
      </div>

      {/* Pivot 1: Kategori CAPEX vs OPEX */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-sm font-display font-semibold text-slate-900">
            01. Ringkasan Kategori (CAPEX vs OPEX)
          </h2>
        </div>
        <div className="overflow-x-auto sheet-scroll">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                <th className="py-2.5 px-4 whitespace-nowrap">Kategori</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Item</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Subtotal Base (IDR)</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">
                  Kontingensi {assumptions.contingencyPct}%
                </th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">PPN (11%)</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">PPh</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Grand Total (IDR)</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Aktual (IDR)</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Sisa Base (IDR)</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Serapan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {categoryRows.map((row) => (
                <tr key={row.category} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                    {row.label}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {row.itemCount}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                    {formatIdr(row.totalBaseIdr)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {formatIdr(row.totalContingencyIdr)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {formatIdr(row.totalPpnIdr)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {formatIdr(row.totalPphIdr)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                    {formatIdr(row.grandTotalIdr)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-blue-700">
                    {formatIdr(row.totalActualIdr)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {formatIdr(row.varianceBaseIdr)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono font-medium tabular-nums text-slate-900">
                    {row.absorptionPct.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-50 border-t border-slate-200 font-semibold text-slate-900">
                <td className="py-2.5 px-4">TOTAL KESELURUHAN</td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                  {metrics.itemCount}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                  {formatIdr(metrics.totalBaseIdr)}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                  {formatIdr(metrics.totalContingencyIdr)}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                  {formatIdr(metrics.totalPpnIdr)}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                  {formatIdr(metrics.totalPphIdr)}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                  {formatIdr(metrics.grandTotalIdr)}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-blue-700">
                  {formatIdr(metrics.totalActualIdr)}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                  {formatIdr(metrics.varianceBaseIdr)}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                  {metrics.absorptionPct.toFixed(1)}%
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* Pivot 2: Departemen + Sparkline */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 className="text-sm font-display font-semibold text-slate-900">
            02. Pivot per Departemen & Sparkline Distribusi Mingguan (M1–M9)
          </h2>
          <span className="text-xs font-mono text-slate-500">
            {deptPivot.length} departemen aktif
          </span>
        </div>
        <div className="overflow-x-auto sheet-scroll">
          <table className="w-full text-xs text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                <th className="py-2.5 px-4 whitespace-nowrap">Departemen</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Item</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Base Plan (IDR)</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Grand Total (IDR)</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Porsi</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Aktual (IDR)</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Serapan</th>
                <th className="py-2.5 px-4 text-center whitespace-nowrap">Sparkline (M1–M9)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {deptPivot.map((row) => (
                <tr key={row.key} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                    {row.key}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                    {row.count}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                    {formatIdr(row.baseTotalIdr)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                    {formatIdr(row.grandTotalIdr)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                    {row.sharePct.toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-blue-700">
                    {formatIdr(row.actualIdr)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                    {row.absorptionPct.toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-4 text-center">
                    <MiniSparkline values={row.weeklySparkline} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Grid: Periode 60 Hari + Breakdown Pajak & Kontingensi */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-display font-semibold text-slate-900">
              03. Distribusi per Periode 15 Hari
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                  <th className="py-2.5 px-4">Periode Mulai</th>
                  <th className="py-2.5 px-3 text-right">Item</th>
                  <th className="py-2.5 px-3 text-right">Base Plan</th>
                  <th className="py-2.5 px-4 text-right">Grand Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {periodRows.map((row) => (
                  <tr key={row.period} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-medium text-slate-900">{row.period}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                      {row.itemCount}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                      {formatIdrCompact(row.totalBaseIdr)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900">
                      {formatIdrCompact(row.grandTotalIdr)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-sm font-display font-semibold text-slate-900">
              04. Rincian Profil Pajak (PPh & PPN)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
                  <th className="py-2.5 px-4">Klasifikasi PPh</th>
                  <th className="py-2.5 px-3 text-right">Item</th>
                  <th className="py-2.5 px-3 text-right">DPP / Base</th>
                  <th className="py-2.5 px-4 text-right">Estimasi PPh</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {taxBreakdown.map((t) => (
                  <tr key={t.label} className="hover:bg-slate-50">
                    <td className="py-2.5 px-4 font-medium text-slate-900">{t.label}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                      {t.count}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                      {formatIdrCompact(t.baseIdr)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900">
                      {formatIdrCompact(t.taxIdr)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Spreadsheet Formula Blueprint */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
        <div>
          <h2 className="text-sm font-display font-semibold text-slate-900">
            05. Referensi Rumus Dinamis Google Sheets & Excel
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Saat Anda menekan Export Excel (.xlsx), rumus SUMIFS dan COUNTIFS telah terpasang
            otomatis pada tab Analisis & Dashboard. Untuk Google Sheets, Anda juga dapat menyalin
            formula QUERY, FILTER, dan SPARKLINE berikut:
          </p>
        </div>

        <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
          {SHEET_FORMULAS.map((f, idx) => (
            <div
              key={f.name}
              className="p-3 flex flex-wrap items-center justify-between gap-3 bg-white"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-xs font-medium text-slate-800">{f.name}</div>
                <code className="block text-[11px] font-mono text-slate-600 bg-slate-50 px-2.5 py-1.5 rounded border border-slate-200 overflow-x-auto">
                  {f.formula}
                </code>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(idx, f.formula)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors shrink-0 cursor-pointer"
              >
                {copiedIdx === idx ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                    <span className="text-emerald-700">Disalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Salin</span>
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
