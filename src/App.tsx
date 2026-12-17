import { useEffect, useMemo, useState } from 'react';
import { AnalisisTab } from './components/AnalisisTab';
import { DashboardTab } from './components/DashboardTab';
import { DataTab } from './components/DataTab';
import { ItemDetailModal } from './components/ItemDetailModal';
import { SlicerBar } from './components/SlicerBar';
import { TopBar } from './components/TopBar';
import { DEFAULT_ASSUMPTIONS, INITIAL_BUDGET_ITEMS } from './data/initialBudgetData';
import {
  BudgetItem,
  CalculatedBudgetItem,
  FilterState,
  GlobalAssumptions,
  MainTab,
} from './types/budget';
import { calculateItems, filterItems } from './utils/calculations';
import { exportDataCsv, exportWorkbookXlsx } from './utils/excelExport';

const STORAGE_ITEMS_KEY = 'eramarindo_budget_items_v1';
const STORAGE_ASSUMPTIONS_KEY = 'eramarindo_budget_assumptions_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<MainTab>('dashboard');

  const [rawItems, setRawItems] = useState<BudgetItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ITEMS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore invalid storage
    }
    return INITIAL_BUDGET_ITEMS;
  });

  const [assumptions, setAssumptions] = useState<GlobalAssumptions>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ASSUMPTIONS_KEY);
      if (saved) {
        return { ...DEFAULT_ASSUMPTIONS, ...JSON.parse(saved) };
      }
    } catch {
      // ignore
    }
    return DEFAULT_ASSUMPTIONS;
  });

  const [filters, setFilters] = useState<FilterState>({
    category: 'ALL',
    department: 'ALL',
    period: 'ALL',
    status: 'ALL',
    search: '',
  });

  const [inspectedItemId, setInspectedItemId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ITEMS_KEY, JSON.stringify(rawItems));
    } catch {
      // ignore quota error
    }
  }, [rawItems]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ASSUMPTIONS_KEY, JSON.stringify(assumptions));
    } catch {
      // ignore quota error
    }
  }, [assumptions]);

  const calculatedAll = useMemo(
    () => calculateItems(rawItems, assumptions),
    [rawItems, assumptions]
  );

  const filteredItems = useMemo(
    () => filterItems(calculatedAll, filters),
    [calculatedAll, filters]
  );

  const inspectedItem: CalculatedBudgetItem | null = useMemo(
    () => calculatedAll.find((it) => it.id === inspectedItemId) ?? null,
    [calculatedAll, inspectedItemId]
  );

  const handleUpdateItem = (id: string, patch: Partial<BudgetItem>) => {
    setRawItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const handleAddItem = (newItem: BudgetItem) => {
    setRawItems((prev) => [...prev, newItem]);
  };

  const handleDeleteItem = (id: string) => {
    setRawItems((prev) => prev.filter((it) => it.id !== id));
  };

  const handleResetDefaults = () => {
    setRawItems(INITIAL_BUDGET_ITEMS);
    setAssumptions(DEFAULT_ASSUMPTIONS);
    setFilters({
      category: 'ALL',
      department: 'ALL',
      period: 'ALL',
      status: 'ALL',
      search: '',
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onExportXlsx={() => exportWorkbookXlsx(calculatedAll, assumptions)}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 py-6 space-y-6">
        <SlicerBar
          filters={filters}
          onChangeFilters={setFilters}
          assumptions={assumptions}
          onChangeAssumptions={setAssumptions}
          totalMatching={filteredItems.length}
          totalAll={calculatedAll.length}
        />

        {activeTab === 'dashboard' && (
          <DashboardTab
            items={filteredItems}
            assumptions={assumptions}
            onChangeAssumptions={setAssumptions}
            onInspectItem={(it) => setInspectedItemId(it.id)}
            onJumpToData={() => setActiveTab('data')}
          />
        )}

        {activeTab === 'analisis' && (
          <AnalisisTab items={filteredItems} assumptions={assumptions} />
        )}

        {activeTab === 'data' && (
          <DataTab
            items={filteredItems}
            assumptions={assumptions}
            onUpdateItem={handleUpdateItem}
            onAddItem={handleAddItem}
            onDeleteItem={handleDeleteItem}
            onResetDefaults={handleResetDefaults}
            onExportCsv={() => exportDataCsv(calculatedAll, assumptions)}
            onInspectItem={(it) => setInspectedItemId(it.id)}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-[1440px] mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>Eramarindo Corporation — Preparation Expenditure Desember 2026 (60 Hari)</span>
          <span>
            3 Tab Terintegrasi: Dashboard · Analisis & Pivot · Data (Unit Rate IDR)
          </span>
        </div>
      </footer>

      {inspectedItem && (
        <ItemDetailModal
          item={inspectedItem}
          contingencyPct={assumptions.contingencyPct}
          includePphInBudget={assumptions.includePphInBudget}
          onSave={handleUpdateItem}
          onClose={() => setInspectedItemId(null)}
        />
      )}
    </div>
  );
}
