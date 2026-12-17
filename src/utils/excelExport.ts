import * as XLSX from 'xlsx';
import { CalculatedBudgetItem, GlobalAssumptions } from '../types/budget';
import { computeSCurve, DEPARTMENTS } from './calculations';

export function exportWorkbookXlsx(
  items: CalculatedBudgetItem[],
  assumptions: GlobalAssumptions
): void {
  const wb = XLSX.utils.book_new();

  // =========================================================================
  // TAB 1: Data (Clean 1-row header, no merged cells, uniform formats, formulas)
  // =========================================================================
  const dataHeaders = [
    'Kode',
    'Kategori',
    'Departemen',
    'Wilayah',
    'Uraian Aktivitas',
    'Periode',
    'Tanggal Mulai',
    'Hari Mulai',
    'Durasi (Hari)',
    'Tanggal Selesai',
    'Qty',
    'Satuan',
    'Unit Rate (IDR)',
    'Subtotal Base (IDR)',
    'PPN (%)',
    'Nilai PPN (IDR)',
    'PPh (%)',
    'Nilai PPh (IDR)',
    'Kontingensi 15% (IDR)',
    'Total Anggaran (IDR)',
    'Realisasi Aktual (IDR)',
    'Sisa Anggaran Base (IDR)',
    'Serapan (%)',
    'Status',
    'Keterangan',
  ];

  const dataAoA: (string | number | { f: string; t?: string; z?: string })[][] = [dataHeaders];

  items.forEach((it, idx) => {
    const r = idx + 2; // 1-indexed Excel row
    dataAoA.push([
      it.code.trim(),
      it.category,
      it.department,
      it.region,
      it.activity.trim(),
      it.period,
      it.startDate,
      it.startDay,
      it.durationDays,
      it.endDate,
      it.qty,
      it.unit.trim(),
      it.unitRateIdr,
      { f: `K${r}*M${r}`, t: 'n', z: '#,##0' },
      it.ppnRatePct,
      { f: `N${r}*(O${r}/100)`, t: 'n', z: '#,##0' },
      it.pphRatePct,
      {
        f: assumptions.includePphInBudget ? `N${r}*(Q${r}/100)` : '0',
        t: 'n',
        z: '#,##0',
      },
      { f: `N${r}*(${assumptions.contingencyPct}/100)`, t: 'n', z: '#,##0' },
      { f: `N${r}+P${r}+R${r}+S${r}`, t: 'n', z: '#,##0' },
      it.actualSpendIdr,
      { f: `N${r}-U${r}`, t: 'n', z: '#,##0' },
      { f: `IF(N${r}=0,0,U${r}/N${r})`, t: 'n', z: '0.0%' },
      it.status,
      it.notes.trim(),
    ]);
  });

  const wsData = XLSX.utils.aoa_to_sheet(dataAoA);
  wsData['!cols'] = [
    { wch: 10 }, // Kode
    { wch: 10 }, // Kategori
    { wch: 26 }, // Departemen
    { wch: 28 }, // Wilayah
    { wch: 52 }, // Uraian Aktivitas
    { wch: 22 }, // Periode
    { wch: 14 }, // Tanggal Mulai
    { wch: 11 }, // Hari Mulai
    { wch: 12 }, // Durasi
    { wch: 14 }, // Tanggal Selesai
    { wch: 10 }, // Qty
    { wch: 14 }, // Satuan
    { wch: 18 }, // Unit Rate
    { wch: 20 }, // Subtotal Base
    { wch: 10 }, // PPN %
    { wch: 18 }, // Nilai PPN
    { wch: 10 }, // PPh %
    { wch: 18 }, // Nilai PPh
    { wch: 20 }, // Kontingensi
    { wch: 22 }, // Total Anggaran
    { wch: 20 }, // Realisasi Aktual
    { wch: 20 }, // Sisa
    { wch: 12 }, // Serapan %
    { wch: 14 }, // Status
    { wch: 44 }, // Keterangan
  ];

  // Format numeric input cells on Data sheet
  for (let r = 2; r <= items.length + 1; r++) {
    ['M', 'U'].forEach((col) => {
      const cell = wsData[`${col}${r}`];
      if (cell) cell.z = '#,##0';
    });
  }

  const lastDataRow = items.length + 1;

  // =========================================================================
  // TAB 2: Analisis (Pivot SUMIFS / COUNTIFS + S-Curve Mingguan)
  // =========================================================================
  const analisisAoA: (string | number | { f: string; t?: string; z?: string })[][] = [
    ['ERAMARINDO CORPORATION — ANALISIS & PIVOT ANGGARAN 60 HARI (DESEMBER 2026)'],
    [`Tanggal Mulai: ${assumptions.projectStartDate} | Kurs Referensi: Rp ${assumptions.usdIdrRate.toLocaleString('id-ID')}/USD | Kontingensi: ${assumptions.contingencyPct}%`],
    [],
    ['1. RINGKASAN KATEGORI (CAPEX vs OPEX)'],
    [
      'Kategori',
      'Jumlah Item',
      'Subtotal Base (IDR)',
      'Kontingensi 15% (IDR)',
      'PPN (IDR)',
      'PPh (IDR)',
      'Grand Total (IDR)',
      'Realisasi Aktual (IDR)',
      'Sisa Anggaran Base (IDR)',
      'Serapan (%)',
    ],
  ];

  ['CAPEX', 'OPEX'].forEach((cat, i) => {
    const r = 6 + i;
    analisisAoA.push([
      cat,
      { f: `COUNTIF(Data!$B$2:$B$${lastDataRow},A${r})`, t: 'n', z: '#,##0' },
      { f: `SUMIFS(Data!$N$2:$N$${lastDataRow},Data!$B$2:$B$${lastDataRow},A${r})`, t: 'n', z: '#,##0' },
      { f: `SUMIFS(Data!$S$2:$S$${lastDataRow},Data!$B$2:$B$${lastDataRow},A${r})`, t: 'n', z: '#,##0' },
      { f: `SUMIFS(Data!$P$2:$P$${lastDataRow},Data!$B$2:$B$${lastDataRow},A${r})`, t: 'n', z: '#,##0' },
      { f: `SUMIFS(Data!$R$2:$R$${lastDataRow},Data!$B$2:$B$${lastDataRow},A${r})`, t: 'n', z: '#,##0' },
      { f: `SUMIFS(Data!$T$2:$T$${lastDataRow},Data!$B$2:$B$${lastDataRow},A${r})`, t: 'n', z: '#,##0' },
      { f: `SUMIFS(Data!$U$2:$U$${lastDataRow},Data!$B$2:$B$${lastDataRow},A${r})`, t: 'n', z: '#,##0' },
      { f: `C${r}-H${r}`, t: 'n', z: '#,##0' },
      { f: `IF(C${r}=0,0,H${r}/C${r})`, t: 'n', z: '0.0%' },
    ]);
  });

  analisisAoA.push([
    'TOTAL KESELURUHAN',
    { f: 'SUM(B6:B7)', t: 'n', z: '#,##0' },
    { f: 'SUM(C6:C7)', t: 'n', z: '#,##0' },
    { f: 'SUM(D6:D7)', t: 'n', z: '#,##0' },
    { f: 'SUM(E6:E7)', t: 'n', z: '#,##0' },
    { f: 'SUM(F6:F7)', t: 'n', z: '#,##0' },
    { f: 'SUM(G6:G7)', t: 'n', z: '#,##0' },
    { f: 'SUM(H6:H7)', t: 'n', z: '#,##0' },
    { f: 'SUM(I6:I7)', t: 'n', z: '#,##0' },
    { f: 'IF(C8=0,0,H8/C8)', t: 'n', z: '0.0%' },
  ]);

  analisisAoA.push([]);
  analisisAoA.push(['2. PIVOT PER DEPARTEMEN']);
  analisisAoA.push([
    'Departemen',
    'Jumlah Item',
    'Subtotal Base (IDR)',
    'Kontingensi 15% (IDR)',
    'PPN (IDR)',
    'PPh (IDR)',
    'Grand Total (IDR)',
    'Realisasi Aktual (IDR)',
    'Sisa Base (IDR)',
    'Serapan (%)',
  ]);

  const deptStartRow = 12;
  DEPARTMENTS.forEach((dept, idx) => {
    const r = deptStartRow + idx;
    analisisAoA.push([
      dept,
      { f: `COUNTIF(Data!$C$2:$C$${lastDataRow},A${r})`, t: 'n', z: '#,##0' },
      { f: `SUMIFS(Data!$N$2:$N$${lastDataRow},Data!$C$2:$C$${lastDataRow},A${r})`, t: 'n', z: '#,##0' },
      { f: `SUMIFS(Data!$S$2:$S$${lastDataRow},Data!$C$2:$C$${lastDataRow},A${r})`, t: 'n', z: '#,##0' },
      { f: `SUMIFS(Data!$P$2:$P$${lastDataRow},Data!$C$2:$C$${lastDataRow},A${r})`, t: 'n', z: '#,##0' },
      { f: `SUMIFS(Data!$R$2:$R$${lastDataRow},Data!$C$2:$C$${lastDataRow},A${r})`, t: 'n', z: '#,##0' },
      { f: `SUMIFS(Data!$T$2:$T$${lastDataRow},Data!$C$2:$C$${lastDataRow},A${r})`, t: 'n', z: '#,##0' },
      { f: `SUMIFS(Data!$U$2:$U$${lastDataRow},Data!$C$2:$C$${lastDataRow},A${r})`, t: 'n', z: '#,##0' },
      { f: `C${r}-H${r}`, t: 'n', z: '#,##0' },
      { f: `IF(C${r}=0,0,H${r}/C${r})`, t: 'n', z: '0.0%' },
    ]);
  });

  const deptEndRow = deptStartRow + DEPARTMENTS.length - 1;
  const deptTotalRow = deptEndRow + 1;
  analisisAoA.push([
    'TOTAL DEPARTEMEN',
    { f: `SUM(B${deptStartRow}:B${deptEndRow})`, t: 'n', z: '#,##0' },
    { f: `SUM(C${deptStartRow}:C${deptEndRow})`, t: 'n', z: '#,##0' },
    { f: `SUM(D${deptStartRow}:D${deptEndRow})`, t: 'n', z: '#,##0' },
    { f: `SUM(E${deptStartRow}:E${deptEndRow})`, t: 'n', z: '#,##0' },
    { f: `SUM(F${deptStartRow}:F${deptEndRow})`, t: 'n', z: '#,##0' },
    { f: `SUM(G${deptStartRow}:G${deptEndRow})`, t: 'n', z: '#,##0' },
    { f: `SUM(H${deptStartRow}:H${deptEndRow})`, t: 'n', z: '#,##0' },
    { f: `SUM(I${deptStartRow}:I${deptEndRow})`, t: 'n', z: '#,##0' },
    { f: `IF(C${deptTotalRow}=0,0,H${deptTotalRow}/C${deptTotalRow})`, t: 'n', z: '0.0%' },
  ]);

  // Weekly S-Curve Table
  const sCurvePoints = computeSCurve(items, assumptions);
  analisisAoA.push([]);
  analisisAoA.push(['3. JADWAL S-CURVE PLANNING VS ACTUAL (60 HARI)']);
  analisisAoA.push([
    'Hari Ke-',
    'Tanggal',
    'Minggu',
    'Plan Harian (IDR)',
    'Plan Kumulatif Base (IDR)',
    'Plan Kumulatif (%)',
    'Plan Kumulatif Incl. Kontingensi & Pajak (IDR)',
    'Actual Kumulatif (IDR)',
    'Actual Kumulatif (%)',
  ]);

  sCurvePoints.forEach((pt) => {
    analisisAoA.push([
      pt.day,
      pt.date,
      pt.weekLabel,
      Math.round(pt.plannedDailyIdr),
      Math.round(pt.plannedCumIdr),
      Number((pt.plannedCumPct / 100).toFixed(4)),
      Math.round(pt.plannedGrandCumIdr),
      pt.actualCumIdr !== null ? Math.round(pt.actualCumIdr) : '',
      pt.actualCumPct !== null ? Number((pt.actualCumPct / 100).toFixed(4)) : '',
    ]);
  });

  const wsAnalisis = XLSX.utils.aoa_to_sheet(analisisAoA);
  wsAnalisis['!cols'] = [
    { wch: 28 },
    { wch: 14 },
    { wch: 22 },
    { wch: 22 },
    { wch: 20 },
    { wch: 20 },
    { wch: 24 },
    { wch: 22 },
    { wch: 22 },
    { wch: 14 },
  ];

  // =========================================================================
  // TAB 3: Dashboard (Executive KPI Summary + Slicer & Chart Guide)
  // =========================================================================
  const dashboardAoA: (string | number | { f: string; t?: string; z?: string })[][] = [
    ['ERAMARINDO CORPORATION — EXECUTIVE BUDGET DASHBOARD (60 HARI: DESEMBER 2026 - JANUARI 2027)'],
    ['Semua angka KPI di bawah ini terhubung langsung ke tab Analisis & Data melalui rumus dinamis.'],
    [],
    ['RINGKASAN KPI UTAMA', 'NILAI (IDR)', 'PERSENTASE / CATATAN'],
    ['Total Item Aktivitas', { f: 'Analisis!B8', t: 'n', z: '#,##0' }, 'Item CAPEX & OPEX Terjadwal'],
    ['Total Base Cost (Unit Rate x Qty)', { f: 'Analisis!C8', t: 'n', z: '#,##0' }, '100.0% Base Expenditure'],
    [`Kontingensi (${assumptions.contingencyPct}%)`, { f: 'Analisis!D8', t: 'n', z: '#,##0' }, `${assumptions.contingencyPct}% Cadangan Risiko`],
    ['Estimasi PPN (11%)', { f: 'Analisis!E8', t: 'n', z: '#,##0' }, 'Pajak Pertambahan Nilai'],
    ['Estimasi PPh (21 / 23 / 4(2) / 15)', { f: 'Analisis!F8', t: 'n', z: '#,##0' }, 'Pajak Penghasilan Terkait'],
    ['Grand Total Anggaran 60 Hari', { f: 'Analisis!G8', t: 'n', z: '#,##0' }, 'Base + Kontingensi + Pajak'],
    ['Realisasi Aktual s/d Cut-Off', { f: 'Analisis!H8', t: 'n', z: '#,##0' }, { f: 'Analisis!J8', t: 'n', z: '0.0%' }],
    ['Sisa Anggaran Base (Variance)', { f: 'Analisis!I8', t: 'n', z: '#,##0' }, 'Base Plan dikurangi Aktual'],
    [],
    ['PANDUAN SLICER & GRAFIK DI GOOGLE SHEETS / EXCEL'],
    ['1. Buka tab Data -> pilih seluruh tabel (A1:Y' + lastDataRow + ') -> menu Data > Add a Slicer (Google Sheets) atau Insert > Slicer (Excel).'],
    ['2. Buat 3 Slicer untuk kolom: Kategori (B), Departemen (C), dan Periode (F) lalu pindahkan ke tab Dashboard ini.'],
    ['3. Buat Grafik Garis (S-Curve) dari tab Analisis bagian "3. JADWAL S-CURVE" kolom Plan Kumulatif (%) vs Actual Kumulatif (%).'],
    ['4. Buat Grafik Batang & Donat dari tab Analisis bagian "1. RINGKASAN KATEGORI" dan "2. PIVOT PER DEPARTEMEN".'],
  ];

  const wsDashboard = XLSX.utils.aoa_to_sheet(dashboardAoA);
  wsDashboard['!cols'] = [{ wch: 42 }, { wch: 26 }, { wch: 36 }];

  XLSX.utils.book_append_sheet(wb, wsDashboard, 'Dashboard');
  XLSX.utils.book_append_sheet(wb, wsAnalisis, 'Analisis');
  XLSX.utils.book_append_sheet(wb, wsData, 'Data');

  XLSX.writeFile(wb, 'Eramarindo_Preparation_Expenditure_Des2026_60Hari.xlsx');
}

export function exportDataCsv(
  items: CalculatedBudgetItem[],
  assumptions: GlobalAssumptions
): void {
  const headers = [
    'Kode',
    'Kategori',
    'Departemen',
    'Wilayah',
    'Uraian Aktivitas',
    'Periode',
    'Tanggal Mulai',
    'Hari Mulai',
    'Durasi (Hari)',
    'Tanggal Selesai',
    'Qty',
    'Satuan',
    'Unit Rate (IDR)',
    'Subtotal Base (IDR)',
    'PPN (%)',
    'Nilai PPN (IDR)',
    'PPh (%)',
    'Nilai PPh (IDR)',
    `Kontingensi ${assumptions.contingencyPct}% (IDR)`,
    'Total Anggaran (IDR)',
    'Realisasi Aktual (IDR)',
    'Status',
    'Keterangan',
  ];

  const escapeCsv = (val: string | number) => {
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = items.map((it) =>
    [
      it.code,
      it.category,
      it.department,
      it.region,
      it.activity,
      it.period,
      it.startDate,
      it.startDay,
      it.durationDays,
      it.endDate,
      it.qty,
      it.unit,
      Math.round(it.unitRateIdr),
      Math.round(it.baseTotalIdr),
      it.ppnRatePct,
      Math.round(it.ppnIdr),
      it.pphRatePct,
      Math.round(it.pphIdr),
      Math.round(it.contingencyIdr),
      Math.round(it.grandTotalIdr),
      Math.round(it.actualSpendIdr),
      it.status,
      it.notes,
    ]
      .map(escapeCsv)
      .join(',')
  );

  const csvContent = [headers.map(escapeCsv).join(','), ...rows].join('\n');
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Eramarindo_Data_Budget_Des2026.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
