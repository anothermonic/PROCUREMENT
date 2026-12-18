/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo } from 'react';
import { Material, Language } from '../types.ts';
import {
  SAP_OFFICIAL_MATERIAL_TYPES,
  SAP_TOTAL_INVENTORY_SUMMARY,
  generateMonthlyInventorySeries,
  formatRupiah,
  MONTH_NAMES,
  SapMaterialTypeItem,
} from '../utils/inventoryAnalytics.ts';
import {
  X,
  Layers,
  Calendar,
  Table as TableIcon,
  TrendingUp,
  Download,
  CheckCircle2,
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  Boxes,
  PieChart,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  Line,
  ComposedChart,
  Cell,
} from 'recharts';

interface TotalInventoryBreakdownModalProps {
  isOpen: boolean;
  onClose: () => void;
  materials: Material[];
  lang: Language;
  initialType?: string;
}

const TYPE_COLORS: Record<string, string> = {
  ZSP: '#2563eb', // Blue - Spare Part
  ZPM: '#10b981', // Emerald - Packaging Material
  ZSM: '#f59e0b', // Amber - Supporting Material
  ZRM: '#8b5cf6', // Purple - Raw Material
};

export function TotalInventoryBreakdownModal({
  isOpen,
  onClose,
  materials,
  lang,
  initialType = 'ALL',
}: TotalInventoryBreakdownModalProps) {
  const [selectedType, setSelectedType] = useState<string>(initialType);
  const [activeTab, setActiveTab] = useState<'perTypeTable' | 'monthly' | 'composition'>('perTypeTable');

  // Material type list (excluding ZFP Finished Product)
  const activeTypes = SAP_OFFICIAL_MATERIAL_TYPES;

  // Selected item or aggregate
  const activeItem: SapMaterialTypeItem | null = useMemo(() => {
    if (selectedType === 'ALL') return null;
    return activeTypes.find((t) => t.code === selectedType || t.fullName === selectedType) || null;
  }, [selectedType, activeTypes]);

  // Monthly time series for selected type / aggregate
  const monthlyData = useMemo(
    () => generateMonthlyInventorySeries(materials, selectedType, 'ALL'),
    [materials, selectedType]
  );

  // Export exact table to CSV
  const handleExportCSV = () => {
    const headerRow = [
      'Material Type',
      'Stock 30/06/2026 (Rp.)',
      'Nilai In (Rp.)',
      'Nilai Out (Rp.)',
      'Nilai Net (Rp.)',
      'Stock 31/07/2026 (Rp.)',
      'Share (%)',
    ];

    const rows = activeTypes.map((t) => [
      `"${t.fullName}"`,
      t.stockBeginning,
      t.nilaiIn,
      t.nilaiOut,
      t.nilaiNet,
      t.stockEnding,
      `${t.sharePercentage}%`,
    ]);

    const totalRow = [
      '"TOTAL"',
      SAP_TOTAL_INVENTORY_SUMMARY.stockBeginning,
      SAP_TOTAL_INVENTORY_SUMMARY.nilaiIn,
      SAP_TOTAL_INVENTORY_SUMMARY.nilaiOut,
      SAP_TOTAL_INVENTORY_SUMMARY.nilaiNet,
      SAP_TOTAL_INVENTORY_SUMMARY.stockEnding,
      '100%',
    ];

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['1a. Per Material Type (Exclude Finished Product)', headerRow.join(','), ...rows.map((e) => e.join(',')), totalRow.join(',')].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Total_Inventory_Per_Material_Type.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* MODAL HEADER */}
        <div className="p-5 border-b border-slate-200 bg-slate-50/90 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600 text-white rounded-xl shadow-xs">
              <Boxes size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">
                  {lang === 'id' ? 'Total Inventaris per Material Type' : 'Total Inventory per Material Type'}
                </h2>
                <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-blue-100 text-blue-800 rounded-full border border-blue-200">
                  1a. Per Material Type
                </span>
                <span className="px-2 py-0.5 text-[10px] font-medium bg-amber-100 text-amber-800 rounded-full border border-amber-200">
                  {lang === 'id' ? 'Eksklusif Non-Finished Product' : 'Excl. Finished Product'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {lang === 'id'
                  ? 'Data saldo mutasi dan posisi stok per tipe material (ZSP, ZPM, ZSM, ZRM).'
                  : 'Inventory balance, receipts, issues, and ending stock per material type.'}
              </p>
            </div>
          </div>

          {/* CONTROLS: MATERIAL TYPE DROPDOWN + ACTIONS */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* MATERIAL TYPE DROPDOWN */}
            <div className="flex items-center gap-1.5 bg-white border border-slate-300 rounded-lg px-3 py-1.5 shadow-2xs">
              <Layers size={14} className="text-blue-600 shrink-0" />
              <label htmlFor="modal-type-select" className="text-xs font-bold text-slate-600">
                {lang === 'id' ? 'Tipe:' : 'Type:'}
              </label>
              <select
                id="modal-type-select"
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="text-xs font-bold text-slate-900 bg-transparent border-none outline-hidden cursor-pointer"
              >
                <option value="ALL">
                  {lang === 'id' ? '★ Semua Tipe (TOTAL)' : '★ All Types (TOTAL)'}
                </option>
                {activeTypes.map((t) => (
                  <option key={t.code} value={t.code}>
                    {t.fullName}
                  </option>
                ))}
              </select>
            </div>

            {/* EXPORT BUTTON */}
            <button
              onClick={handleExportCSV}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
              title="Download Excel / CSV"
            >
              <Download size={13} />
              <span>Export CSV</span>
            </button>

            {/* CLOSE BUTTON */}
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* SUMMARY STATS TILES */}
        <div className="p-4 bg-slate-50/50 border-b border-slate-200 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          
          {/* Card 1: Stock Beginning */}
          <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-2xs flex flex-col justify-between">
            <span className="text-[10px] font-mono uppercase font-bold text-slate-400 flex items-center gap-1">
              <Calendar size={12} className="text-slate-500" />
              Stock 30/06/2026
            </span>
            <div className="mt-1">
              <h3 className="text-lg font-bold font-sans text-slate-800">
                {activeItem
                  ? formatRupiah(activeItem.stockBeginning, true)
                  : formatRupiah(SAP_TOTAL_INVENTORY_SUMMARY.stockBeginning, true)}
              </h3>
              <p className="text-[10px] text-slate-500 font-mono mt-0.5 truncate">
                {activeItem ? activeItem.code : '4 Material Types'}
              </p>
            </div>
          </div>

          {/* Card 2: Nilai In */}
          <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-2xs flex flex-col justify-between">
            <span className="text-[10px] font-mono uppercase font-bold text-emerald-700 flex items-center gap-1">
              <ArrowUpRight size={13} />
              Nilai In (Receipts)
            </span>
            <div className="mt-1">
              <h3 className="text-lg font-bold font-sans text-emerald-700">
                +{activeItem
                  ? formatRupiah(activeItem.nilaiIn, true)
                  : formatRupiah(SAP_TOTAL_INVENTORY_SUMMARY.nilaiIn, true)}
              </h3>
              <p className="text-[10px] text-emerald-600 font-mono mt-0.5">
                Penerimaan PO / GR
              </p>
            </div>
          </div>

          {/* Card 3: Nilai Out */}
          <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-2xs flex flex-col justify-between">
            <span className="text-[10px] font-mono uppercase font-bold text-rose-700 flex items-center gap-1">
              <ArrowDownRight size={13} />
              Nilai Out (Issues)
            </span>
            <div className="mt-1">
              <h3 className="text-lg font-bold font-sans text-rose-700">
                {activeItem
                  ? formatRupiah(activeItem.nilaiOut, true)
                  : formatRupiah(SAP_TOTAL_INVENTORY_SUMMARY.nilaiOut, true)}
              </h3>
              <p className="text-[10px] text-rose-600 font-mono mt-0.5">
                Pengeluaran GI / Pakai
              </p>
            </div>
          </div>

          {/* Card 4: Nilai Net */}
          <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-2xs flex flex-col justify-between">
            <span className="text-[10px] font-mono uppercase font-bold text-slate-500 flex items-center gap-1">
              <Activity size={12} className="text-indigo-600" />
              Nilai Net Mutasi
            </span>
            <div className="mt-1">
              {(() => {
                const net = activeItem ? activeItem.nilaiNet : SAP_TOTAL_INVENTORY_SUMMARY.nilaiNet;
                const isPos = net >= 0;
                return (
                  <>
                    <h3 className={`text-lg font-bold font-sans ${isPos ? 'text-emerald-700' : 'text-rose-700'}`}>
                      {isPos ? '+' : ''}{formatRupiah(net, true)}
                    </h3>
                    <p className={`text-[10px] font-mono mt-0.5 ${isPos ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {isPos ? 'Net Penambahan' : 'Net Penurunan'}
                    </p>
                  </>
                );
              })()}
            </div>
          </div>

          {/* Card 5: Stock Ending 31/07/2026 */}
          <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl shadow-2xs flex flex-col justify-between">
            <span className="text-[10px] font-mono uppercase font-bold text-blue-800 flex items-center gap-1">
              <DollarSign size={12} className="text-blue-700" />
              Stock 31/07/2026
            </span>
            <div className="mt-1">
              <h3 className="text-lg font-black font-sans text-blue-900">
                {activeItem
                  ? formatRupiah(activeItem.stockEnding, true)
                  : formatRupiah(SAP_TOTAL_INVENTORY_SUMMARY.stockEnding, true)}
              </h3>
              <p className="text-[10px] text-blue-700 font-mono mt-0.5 font-bold">
                {activeItem ? `${activeItem.sharePercentage}% dari total` : '100% Saldo Akhir'}
              </p>
            </div>
          </div>

        </div>

        {/* NAVIGATION TABS */}
        <div className="px-5 pt-3 border-b border-slate-200 flex items-center gap-5 bg-white">
          <button
            onClick={() => setActiveTab('perTypeTable')}
            className={`pb-2.5 text-xs font-bold flex items-center gap-1.5 border-b-2 cursor-pointer transition-colors ${
              activeTab === 'perTypeTable'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <TableIcon size={14} />
            <span>1a. Tabel Saldo per Tipe Material (SAP Table)</span>
          </button>
          <button
            onClick={() => setActiveTab('monthly')}
            className={`pb-2.5 text-xs font-bold flex items-center gap-1.5 border-b-2 cursor-pointer transition-colors ${
              activeTab === 'monthly'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Calendar size={14} />
            <span>Rincian & Tren per Bulan (Monthly Flow)</span>
          </button>
          <button
            onClick={() => setActiveTab('composition')}
            className={`pb-2.5 text-xs font-bold flex items-center gap-1.5 border-b-2 cursor-pointer transition-colors ${
              activeTab === 'composition'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <PieChart size={14} />
            <span>Komposisi & Porsi Nilai Stok</span>
          </button>
        </div>

        {/* MODAL MAIN CONTENT */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6 bg-slate-50/40">
          
          {/* TAB 1: EXACT SAP TABLE "1a. Per Material Type" */}
          {activeTab === 'perTypeTable' && (
            <div className="space-y-6">
              
              <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
                <div className="p-4 bg-slate-100/70 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 font-sans">
                      1a. Per Material Type
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Laporan mutasi persediaan per tipe material (Eksklusif Finished Product / ZFP)
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-mono text-slate-600 bg-white px-2.5 py-1 rounded border border-slate-200">
                    <span>Currency: IDR (Rupiah)</span>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50 text-slate-700 font-bold uppercase text-[11px] border-b border-slate-300">
                      <tr>
                        <th className="p-3.5 border-r border-slate-200">Material Type</th>
                        <th className="p-3.5 text-right border-r border-slate-200">Stock 30/06/2026 (Rp.)</th>
                        <th className="p-3.5 text-right border-r border-slate-200 text-emerald-700">Nilai In (Rp.)</th>
                        <th className="p-3.5 text-right border-r border-slate-200 text-rose-700">Nilai Out (Rp.)</th>
                        <th className="p-3.5 text-right border-r border-slate-200">Nilai Net (Rp.)</th>
                        <th className="p-3.5 text-right font-black text-blue-900 bg-blue-50/60">Stock 31/07/2026 (Rp.)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-sans">
                      {activeTypes.map((row) => {
                        const isSelected = selectedType === row.code || selectedType === row.fullName;
                        return (
                          <tr
                            key={row.code}
                            onClick={() => setSelectedType(isSelected ? 'ALL' : row.code)}
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-blue-50/80 font-bold text-slate-900'
                                : 'hover:bg-slate-50 text-slate-800'
                            }`}
                          >
                            <td className="p-3.5 border-r border-slate-200 flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span
                                  className="w-2.5 h-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: TYPE_COLORS[row.code] || '#3b82f6' }}
                                />
                                <span className="font-bold text-slate-900">{row.fullName}</span>
                              </div>
                              <span className="text-[10px] font-mono text-slate-400 font-normal">
                                {row.sharePercentage.toFixed(1)}%
                              </span>
                            </td>
                            <td className="p-3.5 text-right font-mono border-r border-slate-200">
                              {row.stockBeginning.toLocaleString('id-ID')}
                            </td>
                            <td className="p-3.5 text-right font-mono border-r border-slate-200 text-emerald-700 font-semibold">
                              {row.nilaiIn.toLocaleString('id-ID')}
                            </td>
                            <td className="p-3.5 text-right font-mono border-r border-slate-200 text-rose-700 font-semibold">
                              {row.nilaiOut.toLocaleString('id-ID')}
                            </td>
                            <td className={`p-3.5 text-right font-mono border-r border-slate-200 font-semibold ${
                              row.nilaiNet >= 0 ? 'text-emerald-700' : 'text-rose-700'
                            }`}>
                              {row.nilaiNet.toLocaleString('id-ID')}
                            </td>
                            <td className="p-3.5 text-right font-mono font-bold text-blue-900 bg-blue-50/40">
                              {row.stockEnding.toLocaleString('id-ID')}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot className="bg-slate-100 font-bold text-xs border-t-2 border-slate-300">
                      <tr>
                        <td className="p-3.5 border-r border-slate-300 uppercase tracking-wider font-black text-slate-900">
                          TOTAL
                        </td>
                        <td className="p-3.5 text-right font-mono border-r border-slate-300 text-slate-900">
                          {SAP_TOTAL_INVENTORY_SUMMARY.stockBeginning.toLocaleString('id-ID')}
                        </td>
                        <td className="p-3.5 text-right font-mono border-r border-slate-300 text-emerald-800">
                          {SAP_TOTAL_INVENTORY_SUMMARY.nilaiIn.toLocaleString('id-ID')}
                        </td>
                        <td className="p-3.5 text-right font-mono border-r border-slate-300 text-rose-800">
                          {SAP_TOTAL_INVENTORY_SUMMARY.nilaiOut.toLocaleString('id-ID')}
                        </td>
                        <td className="p-3.5 text-right font-mono border-r border-slate-300 text-slate-900">
                          {SAP_TOTAL_INVENTORY_SUMMARY.nilaiNet.toLocaleString('id-ID')}
                        </td>
                        <td className="p-3.5 text-right font-mono font-black text-blue-950 bg-blue-100">
                          {SAP_TOTAL_INVENTORY_SUMMARY.stockEnding.toLocaleString('id-ID')}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* CARD PREVIEWS OF THE 4 TYPES */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {activeTypes.map((t) => {
                  const isSelected = selectedType === t.code || selectedType === t.fullName;
                  return (
                    <div
                      key={t.code}
                      onClick={() => setSelectedType(isSelected ? 'ALL' : t.code)}
                      className={`p-4 rounded-xl border transition-all cursor-pointer shadow-2xs ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/40 ring-2 ring-blue-500/20'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-slate-100 text-slate-800 rounded border border-slate-200">
                            {t.code}
                          </span>
                          <h4 className="text-sm font-bold text-slate-900 mt-1.5">{t.name}</h4>
                        </div>
                        <span className="text-xs font-mono font-bold text-blue-700 bg-blue-100/80 px-2 py-0.5 rounded-full">
                          {t.sharePercentage.toFixed(1)}%
                        </span>
                      </div>

                      <div className="mt-3">
                        <div className="text-base font-black text-slate-900">
                          {formatRupiah(t.stockEnding, true)}
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5 font-mono">
                          Saldo: Rp {t.stockEnding.toLocaleString('id-ID')}
                        </p>
                      </div>

                      {/* Progress share bar */}
                      <div className="w-full h-1.5 bg-slate-100 rounded-full mt-3 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${t.sharePercentage}%`,
                            backgroundColor: TYPE_COLORS[t.code] || '#3b82f6',
                          }}
                        />
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-slate-100 flex justify-between text-[10px] text-slate-500 font-mono">
                        <span>Net Mutasi:</span>
                        <span className={t.nilaiNet >= 0 ? 'text-emerald-600 font-bold' : 'text-rose-600 font-bold'}>
                          {t.nilaiNet >= 0 ? '+' : ''}{formatRupiah(t.nilaiNet, true)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

            </div>
          )}

          {/* TAB 2: MONTHLY FLOW (PER MONTH) */}
          {activeTab === 'monthly' && (
            <div className="space-y-6">
              
              <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <TrendingUp size={16} className="text-blue-600" />
                      Tren Nilai Inventaris & Arus Mutasi per Bulan (12 Bulan)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Menampilkan pergerakan nilai untuk: <span className="font-bold text-slate-800">{activeItem ? activeItem.fullName : 'Semua Tipe Material (TOTAL)'}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-semibold">
                    <span className="flex items-center gap-1 text-blue-700">
                      <span className="w-3 h-3 rounded-xs bg-blue-600" /> Ending Stock Value (Rp)
                    </span>
                    <span className="flex items-center gap-1 text-emerald-700">
                      <span className="w-3 h-3 rounded-xs bg-emerald-500" /> Inflow (GR)
                    </span>
                    <span className="flex items-center gap-1 text-rose-700">
                      <span className="w-3 h-3 rounded-xs bg-rose-500" /> Outflow (GI)
                    </span>
                  </div>
                </div>

                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={monthlyData} margin={{ top: 10, right: 20, left: 10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="shortMonth" tick={{ fontSize: 11, fill: '#64748b' }} />
                      <YAxis
                        tick={{ fontSize: 10, fill: '#64748b' }}
                        tickFormatter={(val) => formatRupiah(val, true)}
                      />
                      <Tooltip
                        formatter={(val: any) => [formatRupiah(Number(val)), '']}
                        labelFormatter={(label) => `Bulan: ${label} 2026`}
                        contentStyle={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                      <Bar dataKey="totalValue" name="Total Ending Stock (Rp)" fill="#2563eb" radius={[4, 4, 0, 0]} barSize={22} />
                      <Line type="monotone" dataKey="inflowValue" name="Nilai In (Penerimaan)" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} />
                      <Line type="monotone" dataKey="outflowValue" name="Nilai Out (Pengeluaran)" stroke="#f43f5e" strokeWidth={2} dot={{ r: 3 }} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Monthly Table */}
              <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-xs">
                <h3 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
                  <Calendar size={15} className="text-blue-600" />
                  Rincian Nilai per Bulan (Tahun Kalender 2026)
                </h3>

                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px] tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="p-3">Bulan</th>
                        <th className="p-3 text-right text-emerald-700">Nilai In (Rp.)</th>
                        <th className="p-3 text-right text-rose-700">Nilai Out (Rp.)</th>
                        <th className="p-3 text-right">Net Perubahan (Rp.)</th>
                        <th className="p-3 text-right text-blue-900 font-black">Ending Stock (Rp.)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-sans">
                      {monthlyData.map((row) => (
                        <tr key={row.monthKey} className="hover:bg-slate-50 transition-colors">
                          <td className="p-3 font-bold text-slate-900 flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-blue-600" />
                            {row.monthLabel}
                          </td>
                          <td className="p-3 text-right font-mono text-emerald-600 font-semibold">
                            +Rp {row.inflowValue.toLocaleString('id-ID')}
                          </td>
                          <td className="p-3 text-right font-mono text-rose-600 font-semibold">
                            -Rp {row.outflowValue.toLocaleString('id-ID')}
                          </td>
                          <td className={`p-3 text-right font-mono font-semibold ${
                            row.netChange >= 0 ? 'text-emerald-700' : 'text-rose-700'
                          }`}>
                            {row.netChange >= 0 ? '+' : ''}Rp {row.netChange.toLocaleString('id-ID')}
                          </td>
                          <td className="p-3 text-right font-mono font-bold text-blue-800 bg-blue-50/40">
                            Rp {row.totalValue.toLocaleString('id-ID')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* TAB 3: COMPOSITION & VALUE SHARE */}
          {activeTab === 'composition' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-xs flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <PieChart size={16} className="text-blue-600" />
                    Porsi Nilai Persediaan per Material Type
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Komposisi total saldo akhir (Stock 31/07/2026: Rp 662,42 Miliar)
                  </p>
                </div>

                <div className="h-64 w-full my-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={activeTypes} layout="vertical" margin={{ top: 10, right: 30, left: 40, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                      <XAxis type="number" tickFormatter={(v) => `${(v / 1_000_000_000).toFixed(0)} M`} tick={{ fontSize: 10 }} />
                      <YAxis dataKey="code" type="category" tick={{ fontSize: 11, fontWeight: 'bold' }} />
                      <Tooltip
                        formatter={(val: any) => [formatRupiah(Number(val)), 'Stock 31/07/2026']}
                        contentStyle={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                      />
                      <Bar dataKey="stockEnding" radius={[0, 4, 4, 0]} barSize={24}>
                        {activeTypes.map((entry) => (
                          <Cell key={entry.code} fill={TYPE_COLORS[entry.code] || '#2563eb'} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="text-xs text-slate-500 bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <span className="font-bold text-slate-700">Key Insight: </span>
                  <span className="font-medium text-blue-700">ZSP (Spare Part)</span> mendominasi 76.5% dari total nilai persediaan pabrik Pusri dengan saldo Rp 506.44 Miliar.
                </div>
              </div>

              {/* Composition Breakdown List */}
              <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-xs flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-3">
                    Rincian Komparasi Nilai & Porsi
                  </h3>
                  <div className="space-y-3.5">
                    {activeTypes.map((t) => (
                      <div key={t.code} className="p-3 rounded-lg border border-slate-200 bg-slate-50/50">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-slate-900 flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: TYPE_COLORS[t.code] }} />
                            {t.fullName}
                          </span>
                          <span className="font-mono font-bold text-slate-800">{formatRupiah(t.stockEnding, true)}</span>
                        </div>
                        <div className="w-full h-2 bg-slate-200 rounded-full mt-2 overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${t.sharePercentage}%`,
                              backgroundColor: TYPE_COLORS[t.code] || '#2563eb',
                            }}
                          />
                        </div>
                        <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono mt-1">
                          <span>Share: {t.sharePercentage.toFixed(2)}%</span>
                          <span>Net: {formatRupiah(t.nilaiNet, true)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 flex justify-between items-center text-xs font-bold text-slate-800">
                  <span>TOTAL PERSIMPULAN</span>
                  <span className="font-mono text-blue-900">{formatRupiah(SAP_TOTAL_INVENTORY_SUMMARY.stockEnding, true)} (100%)</span>
                </div>
              </div>

            </div>
          )}

        </div>

        {/* MODAL FOOTER */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <CheckCircle2 size={14} className="text-emerald-600" />
            <span>Tersinkronisasi dengan Data Mutasi Material SAP MM PT Pupuk Sriwidjaja Palembang.</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg font-bold text-xs cursor-pointer transition-colors"
          >
            {lang === 'id' ? 'Tutup Rincian' : 'Close Breakdown'}
          </button>
        </div>

      </div>
    </div>
  );
}
