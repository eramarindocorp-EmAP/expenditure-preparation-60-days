import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import {
  BudgetCategory,
  BudgetPeriod,
  BudgetStatus,
  Department,
  FilterState,
  GlobalAssumptions,
} from '../types/budget';
import { DEPARTMENTS, PERIODS } from '../utils/calculations';

interface SlicerBarProps {
  filters: FilterState;
  onChangeFilters: (next: FilterState) => void;
  assumptions: GlobalAssumptions;
  onChangeAssumptions: (next: GlobalAssumptions) => void;
  totalMatching: number;
  totalAll: number;
}

const STATUS_OPTIONS: BudgetStatus[] = ['Planned', 'In Progress', 'Completed', 'Delayed'];

export function SlicerBar({
  filters,
  onChangeFilters,
  assumptions,
  onChangeAssumptions,
  totalMatching,
  totalAll,
}: SlicerBarProps) {
  const hasActiveFilters =
    filters.category !== 'ALL' ||
    filters.department !== 'ALL' ||
    filters.period !== 'ALL' ||
    filters.status !== 'ALL' ||
    filters.search.trim() !== '';

  const resetFilters = () => {
    onChangeFilters({
      category: 'ALL',
      department: 'ALL',
      period: 'ALL',
      status: 'ALL',
      search: '',
    });
  };

  return (
    <section
      aria-label="Slicer dan Parameter Anggaran"
      className="bg-white border border-slate-200 rounded-lg p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Segmented Category Slicer */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
            <span>Slicer:</span>
          </div>

          <div
            className="inline-flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200"
            role="group"
            aria-label="Filter Kategori"
          >
            {(['ALL', 'CAPEX', 'OPEX'] as const).map((cat) => {
              const active = filters.category === cat;
              const label = cat === 'ALL' ? 'Semua' : cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() =>
                    onChangeFilters({ ...filters, category: cat as 'ALL' | BudgetCategory })
                  }
                  className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Department Slicer */}
          <select
            aria-label="Filter Departemen"
            value={filters.department}
            onChange={(e) =>
              onChangeFilters({
                ...filters,
                department: e.target.value as 'ALL' | Department,
              })
            }
            className="h-9 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700"
          >
            <option value="ALL">Semua Departemen</option>
            {DEPARTMENTS.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>

          {/* Period Slicer */}
          <select
            aria-label="Filter Periode 60 Hari"
            value={filters.period}
            onChange={(e) =>
              onChangeFilters({
                ...filters,
                period: e.target.value as 'ALL' | BudgetPeriod,
              })
            }
            className="h-9 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700"
          >
            <option value="ALL">Semua Periode (60 Hari)</option>
            {PERIODS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          {/* Status Slicer */}
          <select
            aria-label="Filter Status Aktivitas"
            value={filters.status}
            onChange={(e) =>
              onChangeFilters({
                ...filters,
                status: e.target.value as 'ALL' | BudgetStatus,
              })
            }
            className="h-9 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700"
          >
            <option value="ALL">Semua Status</option>
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {/* Search & Reset */}
        <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
          <div className="relative w-full sm:w-60">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => onChangeFilters({ ...filters, search: e.target.value })}
              placeholder="Cari uraian atau kode..."
              aria-label="Cari aktivitas anggaran"
              className="w-full h-9 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 bg-slate-50 border border-slate-200 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Parameter Row: Contingency 15%, PPh Toggle, Exchange Rate, Matching Count */}
      <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-5">
          <label className="inline-flex items-center gap-2">
            <span>Kontingensi:</span>
            <input
              type="number"
              min={0}
              max={50}
              step={1}
              value={assumptions.contingencyPct}
              onChange={(e) =>
                onChangeAssumptions({
                  ...assumptions,
                  contingencyPct: Math.max(0, Math.min(50, Number(e.target.value) || 0)),
                })
              }
              className="w-14 h-7 px-2 text-right font-mono tabular-nums text-slate-900 bg-slate-50 border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
            <span className="font-mono">%</span>
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={assumptions.includePphInBudget}
              onChange={(e) =>
                onChangeAssumptions({
                  ...assumptions,
                  includePphInBudget: e.target.checked,
                })
              }
              className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-blue-700"
            />
            <span>Sertakan Estimasi PPh dalam Grand Total</span>
          </label>

          <label className="inline-flex items-center gap-2">
            <span>Kurs Referensi USD:</span>
            <span className="font-mono text-slate-500">Rp</span>
            <input
              type="number"
              min={1000}
              step={100}
              value={assumptions.usdIdrRate}
              onChange={(e) =>
                onChangeAssumptions({
                  ...assumptions,
                  usdIdrRate: Math.max(1000, Number(e.target.value) || 16200),
                })
              }
              className="w-24 h-7 px-2 text-right font-mono tabular-nums text-slate-900 bg-slate-50 border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </label>
        </div>

        <div className="font-mono tabular-nums text-slate-500">
          Menampilkan <span className="font-semibold text-slate-900">{totalMatching}</span> dari{' '}
          <span>{totalAll}</span> aktivitas
        </div>
      </div>
    </section>
  );
}
