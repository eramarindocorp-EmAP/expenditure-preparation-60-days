import { useState } from 'react';
import { Download, Plus, RotateCcw, Edit3, Trash2 } from 'lucide-react';
import {
  BudgetCategory,
  BudgetItem,
  BudgetStatus,
  CalculatedBudgetItem,
  Department,
  GlobalAssumptions,
} from '../types/budget';
import { DEPARTMENTS, formatIdr } from '../utils/calculations';

interface DataTabProps {
  items: CalculatedBudgetItem[];
  assumptions: GlobalAssumptions;
  onUpdateItem: (id: string, patch: Partial<BudgetItem>) => void;
  onAddItem: (item: BudgetItem) => void;
  onDeleteItem: (id: string) => void;
  onResetDefaults: () => void;
  onExportCsv: () => void;
  onInspectItem: (item: CalculatedBudgetItem) => void;
}

const STATUS_OPTIONS: BudgetStatus[] = ['Planned', 'In Progress', 'Completed', 'Delayed'];

export function DataTab({
  items,
  assumptions,
  onUpdateItem,
  onAddItem,
  onDeleteItem,
  onResetDefaults,
  onExportCsv,
  onInspectItem,
}: DataTabProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newActivity, setNewActivity] = useState('');
  const [newCategory, setNewCategory] = useState<BudgetCategory>('CAPEX');
  const [newDepartment, setNewDepartment] = useState<Department>('HR, Training & GA');
  const [newQty, setNewQty] = useState(1);
  const [newUnit, setNewUnit] = useState('Paket');
  const [newRate, setNewRate] = useState(50000000);
  const [newStartDay, setNewStartDay] = useState(1);
  const [newDuration, setNewDuration] = useState(14);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = newActivity.trim();
    if (!cleanTitle) return;

    const prefix = newCategory === 'CAPEX' ? 'CPX' : 'OPX';
    const nextNum = items.filter((i) => i.category === newCategory).length + 1;
    const item: BudgetItem = {
      id: `custom-${Date.now()}`,
      code: `${prefix}-${String(nextNum).padStart(2, '0')}`,
      category: newCategory,
      department: newDepartment,
      region: 'Jakarta Pusat',
      activity: cleanTitle,
      qty: Math.max(0, newQty),
      unit: newUnit.trim() || 'Paket',
      unitRateIdr: Math.max(0, newRate),
      ppnRatePct: assumptions.defaultPpnPct,
      pphRatePct: 2,
      pphLabel: 'PPh 23 (2%)',
      startDay: Math.max(1, Math.min(60, newStartDay)),
      durationDays: Math.max(1, Math.min(60, newDuration)),
      actualSpendIdr: 0,
      status: 'Planned',
      notes: 'Ditambahkan dari panel Data',
    };
    onAddItem(item);
    setNewActivity('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-4">
      {/* Header & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-display font-bold text-slate-900">
            Data Mentah & Input Unit Rate (IDR)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Struktur tabel ternormalisasi: 1 baris judul kolom, tanpa merged cells, format
            tanggal YYYY-MM-DD seragam, edit langsung angka Qty, Unit Rate, Jadwal, dan Aktual.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Tambah Aktivitas</span>
          </button>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download CSV</span>
          </button>

          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset 67 Item Awal</span>
          </button>
        </div>
      </div>

      {/* Inline Add New Row Form */}
      {showAddForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
        >
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Uraian Aktivitas
            </label>
            <input
              type="text"
              required
              value={newActivity}
              onChange={(e) => setNewActivity(e.target.value)}
              placeholder="Contoh: Pengadaan Server Cadangan Jakarta"
              className="w-full h-9 px-3 text-xs border border-slate-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Kategori</label>
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as BudgetCategory)}
              className="w-full h-9 px-2.5 text-xs border border-slate-200 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              <option value="CAPEX">CAPEX</option>
              <option value="OPEX">OPEX</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Departemen</label>
            <select
              value={newDepartment}
              onChange={(e) => setNewDepartment(e.target.value as Department)}
              className="w-full h-9 px-2.5 text-xs border border-slate-200 rounded-md bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Qty</label>
              <input
                type="number"
                min={1}
                value={newQty}
                onChange={(e) => setNewQty(Number(e.target.value))}
                className="w-full h-9 px-2 text-xs font-mono text-right border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Satuan</label>
              <input
                type="text"
                value={newUnit}
                onChange={(e) => setNewUnit(e.target.value)}
                className="w-full h-9 px-2 text-xs border border-slate-200 rounded-md"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">
              Unit Rate (IDR)
            </label>
            <input
              type="number"
              min={0}
              step={500000}
              value={newRate}
              onChange={(e) => setNewRate(Number(e.target.value))}
              className="w-full h-9 px-2.5 text-xs font-mono text-right border border-slate-200 rounded-md"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Mulai (H1-60)
              </label>
              <input
                type="number"
                min={1}
                max={60}
                value={newStartDay}
                onChange={(e) => setNewStartDay(Number(e.target.value))}
                className="w-full h-9 px-2 text-xs font-mono text-right border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Durasi (Hari)
              </label>
              <input
                type="number"
                min={1}
                max={60}
                value={newDuration}
                onChange={(e) => setNewDuration(Number(e.target.value))}
                className="w-full h-9 px-2 text-xs font-mono text-right border border-slate-200 rounded-md"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 lg:col-span-4 justify-end">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="h-9 px-3 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="h-9 px-4 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md cursor-pointer"
            >
              Simpan ke Tabel Data
            </button>
          </div>
        </form>
      )}

      {/* Clean Normalized 1-Header Spreadsheet Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto sheet-scroll max-h-[680px]">
          <table className="w-full text-xs text-left border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200 text-slate-600 font-medium">
              <tr>
                <th className="py-2.5 px-3 whitespace-nowrap">Kode</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Kategori</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Departemen</th>
                <th className="py-2.5 px-3 whitespace-nowrap min-w-[260px]">Uraian Aktivitas</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Tgl Mulai</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">Hari</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">Durasi</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">Qty</th>
                <th className="py-2.5 px-2 whitespace-nowrap">Satuan</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Unit Rate (IDR)</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Subtotal Base</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">PPN %</th>
                <th className="py-2.5 px-2 text-right whitespace-nowrap">PPh %</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">
                  Kontingensi {assumptions.contingencyPct}%
                </th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Grand Total</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Aktual (IDR)</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Status</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={18} className="py-12 text-center text-slate-500">
                    Tidak ada baris data yang cocok dengan filter Slicer.
                  </td>
                </tr>
              ) : (
                items.map((it) => (
                  <tr key={it.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-2 px-3 font-mono text-slate-600 whitespace-nowrap">
                      {it.code}
                    </td>
                    <td className="py-2 px-3 font-medium text-slate-900 whitespace-nowrap">
                      {it.category}
                    </td>
                    <td className="py-2 px-3 text-slate-600 whitespace-nowrap">{it.department}</td>
                    <td className="py-2 px-3 text-slate-900 font-medium">{it.activity}</td>
                    <td className="py-2 px-3 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {it.startDate}
                    </td>
                    <td className="py-2 px-2 text-right">
                      <input
                        type="number"
                        min={1}
                        max={60}
                        aria-label={`Hari mulai ${it.code}`}
                        value={it.startDay}
                        onChange={(e) =>
                          onUpdateItem(it.id, {
                            startDay: Math.max(1, Math.min(60, Number(e.target.value) || 1)),
                          })
                        }
                        className="w-12 h-7 px-1.5 text-right font-mono tabular-nums bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-200 focus:border-blue-700 rounded focus:outline-none"
                      />
                    </td>
                    <td className="py-2 px-2 text-right">
                      <input
                        type="number"
                        min={1}
                        max={60}
                        aria-label={`Durasi ${it.code}`}
                        value={it.durationDays}
                        onChange={(e) =>
                          onUpdateItem(it.id, {
                            durationDays: Math.max(1, Math.min(60, Number(e.target.value) || 1)),
                          })
                        }
                        className="w-12 h-7 px-1.5 text-right font-mono tabular-nums bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-200 focus:border-blue-700 rounded focus:outline-none"
                      />
                    </td>
                    <td className="py-2 px-2 text-right">
                      <input
                        type="number"
                        min={0}
                        step={1}
                        aria-label={`Qty ${it.code}`}
                        value={it.qty}
                        onChange={(e) =>
                          onUpdateItem(it.id, { qty: Math.max(0, Number(e.target.value) || 0) })
                        }
                        className="w-16 h-7 px-1.5 text-right font-mono tabular-nums bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-200 focus:border-blue-700 rounded focus:outline-none"
                      />
                    </td>
                    <td className="py-2 px-2 whitespace-nowrap text-slate-600">{it.unit}</td>
                    <td className="py-2 px-3 text-right">
                      <input
                        type="number"
                        min={0}
                        step={500000}
                        aria-label={`Unit Rate ${it.code}`}
                        value={it.unitRateIdr}
                        onChange={(e) =>
                          onUpdateItem(it.id, {
                            unitRateIdr: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-32 h-7 px-2 text-right font-mono tabular-nums bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-200 focus:border-blue-700 rounded focus:outline-none"
                      />
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                      {formatIdr(it.baseTotalIdr)}
                    </td>
                    <td className="py-2 px-2 text-right">
                      <input
                        type="number"
                        min={0}
                        max={20}
                        step={1}
                        aria-label={`PPN ${it.code}`}
                        value={it.ppnRatePct}
                        onChange={(e) =>
                          onUpdateItem(it.id, {
                            ppnRatePct: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-12 h-7 px-1.5 text-right font-mono tabular-nums bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-200 focus:border-blue-700 rounded focus:outline-none"
                      />
                    </td>
                    <td className="py-2 px-2 text-right">
                      <input
                        type="number"
                        min={0}
                        max={30}
                        step={0.5}
                        aria-label={`PPh ${it.code}`}
                        value={it.pphRatePct}
                        onChange={(e) =>
                          onUpdateItem(it.id, {
                            pphRatePct: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-12 h-7 px-1.5 text-right font-mono tabular-nums bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-200 focus:border-blue-700 rounded focus:outline-none"
                      />
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      {formatIdr(it.contingencyIdr)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                      {formatIdr(it.grandTotalIdr)}
                    </td>
                    <td className="py-2 px-3 text-right">
                      <input
                        type="number"
                        min={0}
                        step={500000}
                        aria-label={`Aktual ${it.code}`}
                        value={it.actualSpendIdr}
                        onChange={(e) =>
                          onUpdateItem(it.id, {
                            actualSpendIdr: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-32 h-7 px-2 text-right font-mono tabular-nums text-blue-700 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-200 focus:border-blue-700 rounded focus:outline-none"
                      />
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <select
                        aria-label={`Status ${it.code}`}
                        value={it.status}
                        onChange={(e) =>
                          onUpdateItem(it.id, { status: e.target.value as BudgetStatus })
                        }
                        className={`h-7 px-2 text-xs font-medium bg-transparent border border-slate-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-700 ${
                          it.status === 'Completed'
                            ? 'text-emerald-700'
                            : it.status === 'Delayed'
                              ? 'text-red-600'
                              : it.status === 'In Progress'
                                ? 'text-blue-700'
                                : 'text-slate-600'
                        }`}
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onInspectItem(it)}
                          title="Edit detail"
                          className="p-1.5 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteItem(it.id)}
                          title="Hapus baris"
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded hover:bg-slate-100 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
