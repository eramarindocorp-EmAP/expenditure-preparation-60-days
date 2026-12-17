import { useState } from 'react';
import { X } from 'lucide-react';
import {
  BudgetCategory,
  BudgetItem,
  BudgetStatus,
  CalculatedBudgetItem,
  Department,
} from '../types/budget';
import { DEPARTMENTS, formatIdr } from '../utils/calculations';

interface ItemDetailModalProps {
  item: CalculatedBudgetItem;
  contingencyPct: number;
  includePphInBudget: boolean;
  onSave: (id: string, patch: Partial<BudgetItem>) => void;
  onClose: () => void;
}

const STATUS_OPTIONS: BudgetStatus[] = ['Planned', 'In Progress', 'Completed', 'Delayed'];

export function ItemDetailModal({
  item,
  contingencyPct,
  includePphInBudget,
  onSave,
  onClose,
}: ItemDetailModalProps) {
  const [form, setForm] = useState<BudgetItem>({
    id: item.id,
    code: item.code,
    category: item.category,
    department: item.department,
    region: item.region,
    activity: item.activity,
    qty: item.qty,
    unit: item.unit,
    unitRateIdr: item.unitRateIdr,
    ppnRatePct: item.ppnRatePct,
    pphRatePct: item.pphRatePct,
    pphLabel: item.pphLabel,
    startDay: item.startDay,
    durationDays: item.durationDays,
    actualSpendIdr: item.actualSpendIdr,
    status: item.status,
    notes: item.notes,
  });

  const baseTotal = form.qty * form.unitRateIdr;
  const ppnVal = baseTotal * (form.ppnRatePct / 100);
  const pphVal = includePphInBudget ? baseTotal * (form.pphRatePct / 100) : 0;
  const contVal = baseTotal * (contingencyPct / 100);
  const grandTotal = baseTotal + ppnVal + pphVal + contVal;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(item.id, form);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-item-title"
    >
      <div className="bg-white border border-slate-200 rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-lg">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <div className="text-xs font-mono text-slate-500">
              {form.code} · {form.category}
            </div>
            <h2 id="modal-item-title" className="text-base font-display font-semibold text-slate-900">
              Detail & Edit Anggaran Aktivitas
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="p-2 text-slate-400 hover:text-slate-900 rounded-md hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-700 mb-1">Uraian Aktivitas</label>
              <input
                type="text"
                required
                value={form.activity}
                onChange={(e) => setForm({ ...form, activity: e.target.value })}
                className="w-full h-9 px-3 border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Kategori</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as BudgetCategory })}
                className="w-full h-9 px-3 border border-slate-200 rounded-md bg-white"
              >
                <option value="CAPEX">CAPEX</option>
                <option value="OPEX">OPEX</option>
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Departemen</label>
              <select
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value as Department })}
                className="w-full h-9 px-3 border border-slate-200 rounded-md bg-white"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Qty</label>
              <input
                type="number"
                min={0}
                value={form.qty}
                onChange={(e) => setForm({ ...form, qty: Math.max(0, Number(e.target.value) || 0) })}
                className="w-full h-9 px-3 font-mono text-right border border-slate-200 rounded-md"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Satuan (Unit)</label>
              <input
                type="text"
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                className="w-full h-9 px-3 border border-slate-200 rounded-md"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Unit Rate (IDR)</label>
              <input
                type="number"
                min={0}
                step={500000}
                value={form.unitRateIdr}
                onChange={(e) =>
                  setForm({ ...form, unitRateIdr: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full h-9 px-3 font-mono text-right border border-slate-200 rounded-md"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Realisasi Aktual (IDR)</label>
              <input
                type="number"
                min={0}
                step={500000}
                value={form.actualSpendIdr}
                onChange={(e) =>
                  setForm({ ...form, actualSpendIdr: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full h-9 px-3 font-mono text-right text-blue-700 border border-slate-200 rounded-md"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">PPN (%)</label>
              <input
                type="number"
                min={0}
                max={20}
                value={form.ppnRatePct}
                onChange={(e) =>
                  setForm({ ...form, ppnRatePct: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full h-9 px-3 font-mono text-right border border-slate-200 rounded-md"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">PPh (%)</label>
              <input
                type="number"
                min={0}
                max={30}
                step={0.5}
                value={form.pphRatePct}
                onChange={(e) =>
                  setForm({ ...form, pphRatePct: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full h-9 px-3 font-mono text-right border border-slate-200 rounded-md"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Hari Mulai (1–60)</label>
              <input
                type="number"
                min={1}
                max={60}
                value={form.startDay}
                onChange={(e) =>
                  setForm({
                    ...form,
                    startDay: Math.max(1, Math.min(60, Number(e.target.value) || 1)),
                  })
                }
                className="w-full h-9 px-3 font-mono text-right border border-slate-200 rounded-md"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Durasi (Hari)</label>
              <input
                type="number"
                min={1}
                max={60}
                value={form.durationDays}
                onChange={(e) =>
                  setForm({
                    ...form,
                    durationDays: Math.max(1, Math.min(60, Number(e.target.value) || 1)),
                  })
                }
                className="w-full h-9 px-3 font-mono text-right border border-slate-200 rounded-md"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as BudgetStatus })}
                className="w-full h-9 px-3 border border-slate-200 rounded-md bg-white"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Klasifikasi PPh</label>
              <input
                type="text"
                value={form.pphLabel}
                onChange={(e) => setForm({ ...form, pphLabel: e.target.value })}
                className="w-full h-9 px-3 border border-slate-200 rounded-md"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-medium text-slate-700 mb-1">Keterangan</label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full p-3 border border-slate-200 rounded-md"
              />
            </div>
          </div>

          {/* Live Calculation Summary */}
          <div className="bg-slate-50 border border-slate-200 rounded-md p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums">
            <div>
              <div className="text-[11px] text-slate-500">Base Cost</div>
              <div className="font-semibold text-slate-900 mt-0.5">{formatIdr(baseTotal)}</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">Kontingensi {contingencyPct}%</div>
              <div className="font-semibold text-slate-900 mt-0.5">{formatIdr(contVal)}</div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">PPN + PPh</div>
              <div className="font-semibold text-slate-900 mt-0.5">
                {formatIdr(ppnVal + pphVal)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500">Grand Total</div>
              <div className="font-bold text-blue-700 mt-0.5">{formatIdr(grandTotal)}</div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md cursor-pointer"
            >
              Simpan Perubahan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
