/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import {
  ITO_KOMULATIF_JULY_MATERIAL_TYPES,
  ITO_TOTAL_JULY_SUMMARY,
  ITO_KOMULATIF_JULY_PLANTS,
  ITO_KOMULATIF_JULY_ABC,
} from '../data/itoData';
import { formatRupiah } from '../utils/inventoryAnalytics';
import { Language } from '../types';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from 'recharts';
import {
  TrendingUp,
  PieChart as PieChartIcon,
  BarChart3,
  Calendar,
  Layers,
  Download,
  Building2,
  Boxes,
  ArrowUpRight,
  Calculator,
} from 'lucide-react';

interface ItoAnalyticsProps {
  lang: Language;
  onOpenTotalInventoryBreakdown?: (type?: string) => void;
}

export function ItoAnalyticsSection({ lang, onOpenTotalInventoryBreakdown }: ItoAnalyticsProps) {
  const [viewMode, setViewMode] = useState<'materialType' | 'plant' | 'movement'>('materialType');
  const [pieMode, setPieMode] = useState<'usage' | 'stock'>('usage');
  const [activePieIndex, setActivePieIndex] = useState<number | null>(null);

  // Material types dataset matching official spreadsheet
  const materialTypeData = ITO_KOMULATIF_JULY_MATERIAL_TYPES;
  const plantData = ITO_KOMULATIF_JULY_PLANTS;
  const abcData = ITO_KOMULATIF_JULY_ABC;

  // Active dataset based on view mode
  const currentChartData =
    viewMode === 'materialType'
      ? materialTypeData.map((item) => ({
          name: item.code.toLowerCase(),
          displayName: item.name,
          fullName: item.fullName,
          itoKomulatif: item.itoKomulatifJuly,
          totalUsageValue: item.totalUsageValue,
          meanValStockValue: item.meanValStockValue,
          daysOfInventory: item.daysOfInventory,
          color: item.color,
          share: item.percentageShare,
        }))
      : viewMode === 'plant'
      ? plantData.map((item) => ({
          name: item.shortName,
          displayName: item.plantName,
          fullName: item.plantName,
          itoKomulatif: item.itoKomulatifJuly,
          totalUsageValue: item.totalUsageValue,
          meanValStockValue: item.meanValStockValue,
          daysOfInventory: item.daysOfInventory,
          color: item.color,
          share: item.percentageShare,
        }))
      : abcData.map((item) => ({
          name: item.code,
          displayName: item.name,
          fullName: item.label,
          itoKomulatif: item.itoKomulatifJuly,
          totalUsageValue: item.totalUsageValue,
          meanValStockValue: item.meanValStockValue,
          daysOfInventory: item.itoKomulatifJuly > 0 ? Math.round(210 / item.itoKomulatifJuly) : 999,
          color: item.color,
          share: item.itoKomulatifJuly > 0 ? Math.round(item.itoKomulatifJuly * 7) : 0,
        }));

  // Pie chart dataset
  const pieData =
    viewMode === 'materialType'
      ? materialTypeData.map((item) => ({
          name: item.fullName,
          code: item.code.toLowerCase(),
          value: pieMode === 'usage' ? item.totalUsageValue : item.meanValStockValue,
          ito: item.itoKomulatifJuly,
          color: item.color,
          share:
            pieMode === 'usage'
              ? item.percentageShare
              : Number(((item.meanValStockValue / ITO_TOTAL_JULY_SUMMARY.totalMeanValStockValue) * 100).toFixed(1)),
        }))
      : viewMode === 'plant'
      ? plantData.map((item) => ({
          name: item.plantName,
          code: item.shortName,
          value: pieMode === 'usage' ? item.totalUsageValue : item.meanValStockValue,
          ito: item.itoKomulatifJuly,
          color: item.color,
          share: item.percentageShare,
        }))
      : abcData
          .filter((item) => (pieMode === 'usage' ? item.totalUsageValue > 0 : item.meanValStockValue > 0))
          .map((item) => ({
            name: item.name,
            code: item.code,
            value: pieMode === 'usage' ? item.totalUsageValue : item.meanValStockValue,
            ito: item.itoKomulatifJuly,
            color: item.color,
            share:
              pieMode === 'usage'
                ? Number(((item.totalUsageValue / 2046376385454) * 100).toFixed(1))
                : Number(((item.meanValStockValue / 650986125122) * 100).toFixed(1)),
          }));

  // Export CSV Handler
  const handleExportCsv = () => {
    const headers = [
      'Material / Code',
      'Deskripsi',
      'Mean val.stock value (Rp.)',
      'Total Usage Value (Rp.)',
      'ITO Komulatif (Kali)',
    ];

    const rows = currentChartData.map((r) => [
      `"${r.name}"`,
      `"${r.displayName}"`,
      r.meanValStockValue,
      r.totalUsageValue,
      r.itoKomulatif,
    ]);

    // Total row
    rows.push([
      '"TOTAL"',
      '"Total Inventaris (Ekskl. ZFP)"',
      ITO_TOTAL_JULY_SUMMARY.totalMeanValStockValue,
      ITO_TOTAL_JULY_SUMMARY.totalUsageValue,
      ITO_TOTAL_JULY_SUMMARY.totalItoKomulatif,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [`Laporan ITO Komulatif - Juli 2026`, headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `ITO_Komulatif_Juli_2026_${viewMode}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-5">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="p-2 bg-indigo-600 text-white rounded-lg shadow-xs">
              <TrendingUp size={18} />
            </div>
            <h3 className="text-base font-bold text-slate-800 tracking-tight flex items-center gap-2">
              {lang === 'id' ? 'Data ITO Komulatif (Juli 2026)' : 'Cumulative ITO Data (July 2026)'}
            </h3>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              Periode: Juli 26
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Total ITO: {ITO_TOTAL_JULY_SUMMARY.totalItoKomulatif}x
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {lang === 'id'
              ? 'Rumus ITO = Total Usage Value ÷ Mean val.stock value. Data resmi sinkron dengan master laporan Juli 2026.'
              : 'Formula ITO = Total Usage Value ÷ Mean val.stock value. Synchronized with official July 2026 master data.'}
          </p>
        </div>

        {/* Action Buttons & View Mode Toggles */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold">
            <button
              onClick={() => setViewMode('materialType')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'materialType'
                  ? 'bg-white text-indigo-700 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Boxes size={13} />
              Material Type
            </button>
            <button
              onClick={() => setViewMode('plant')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'plant'
                  ? 'bg-white text-indigo-700 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Building2 size={13} />
              {lang === 'id' ? 'Pabrik (Plant)' : 'Plant Unit'}
            </button>
            <button
              onClick={() => setViewMode('movement')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'movement'
                  ? 'bg-white text-indigo-700 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers size={13} />
              Kategori A-X
            </button>
          </div>

          <button
            onClick={handleExportCsv}
            className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
            title="Download CSV"
          >
            <Download size={13} />
            CSV
          </button>
        </div>
      </div>

      {/* QUICK HIGHLIGHT CARDS FOR THE 4 MATERIAL TYPES IN JULI 26 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {materialTypeData.map((item) => (
          <div
            key={`kpi-ito-${item.code}`}
            onClick={() => onOpenTotalInventoryBreakdown?.(item.code)}
            className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-indigo-50/30 hover:border-indigo-200 transition-all cursor-pointer group space-y-1.5"
            title={`Klik untuk melihat detail ${item.name}`}
          >
            <div className="flex items-center justify-between">
              <span
                className="px-2 py-0.5 rounded text-[10px] font-mono font-bold text-white shadow-2xs"
                style={{ backgroundColor: item.color }}
              >
                {item.code.toLowerCase()}
              </span>
              <span className="text-[10px] font-mono text-slate-400 group-hover:text-indigo-600 font-bold flex items-center gap-0.5">
                DSI: {item.daysOfInventory}h <ArrowUpRight size={11} />
              </span>
            </div>

            <div>
              <div className="text-xl font-bold font-sans text-slate-800 group-hover:text-indigo-700">
                {item.itoKomulatifJuly}x
              </div>
              <p className="text-[11px] font-medium text-slate-500 truncate">{item.name}</p>
            </div>

            <div className="pt-1 border-t border-slate-200/60 flex justify-between items-center text-[10px] font-mono text-slate-500">
              <span>Usage: {formatRupiah(item.totalUsageValue, true)}</span>
            </div>
          </div>
        ))}
      </div>

      {/* MAIN TWO-COLUMN CHARTS: BAR CHART & PIE CHART */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-1">
        
        {/* LEFT: ITO KOMULATIF BAR CHART (7 Cols) */}
        <div className="lg:col-span-7 p-4 rounded-xl border border-slate-200 bg-slate-50/40 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart3 size={16} className="text-indigo-600" />
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide font-mono">
                {lang === 'id' ? 'Bar Chart: ITO Komulatif (Juli 2026)' : 'Bar Chart: Cumulative ITO (July 2026)'}
              </h4>
            </div>
            <span className="text-[10px] font-mono text-slate-400 bg-white px-2 py-0.5 rounded border border-slate-200">
              Satuan: Perputaran (Kali)
            </span>
          </div>

          {/* Bar Chart Container */}
          <div className="h-[280px] w-full pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={currentChartData} margin={{ top: 20, right: 20, left: -10, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#475569', fontWeight: 600 }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#64748b' }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                  unit="x"
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="p-3 bg-slate-900/95 text-white rounded-xl shadow-xl border border-slate-700 text-xs font-sans space-y-1.5 min-w-[220px] backdrop-blur-md">
                          <div className="flex items-center justify-between border-b border-slate-700 pb-1">
                            <span className="font-bold text-indigo-300 font-mono">{data.name}</span>
                            <span className="text-[10px] text-slate-400">Juli 26</span>
                          </div>
                          <p className="text-[11px] font-semibold text-slate-200">{data.fullName}</p>
                          <div className="space-y-1 text-[11px] font-mono pt-1">
                            <div className="flex justify-between">
                              <span className="text-slate-400">ITO Komulatif:</span>
                              <span className="font-bold text-emerald-400">{data.itoKomulatif}x</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Total Usage Value:</span>
                              <span className="text-slate-200">{formatRupiah(data.totalUsageValue, true)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-400">Mean val.stock value:</span>
                              <span className="text-slate-200">{formatRupiah(data.meanValStockValue, true)}</span>
                            </div>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar
                  dataKey="itoKomulatif"
                  name="ITO (Kali)"
                  radius={[6, 6, 0, 0]}
                  barSize={viewMode === 'plant' ? 24 : 36}
                >
                  {currentChartData.map((entry, index) => (
                    <Cell key={`cell-bar-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="text-[10px] text-slate-500 font-mono flex items-center justify-between pt-1 border-t border-slate-200/60">
            <span>* zrm memiliki perputaran tertinggi (111,48x) karena pemakaian bahan baku langsung pabrik.</span>
            <span>Total ITO: 3,14x</span>
          </div>
        </div>

        {/* RIGHT: PIE CHART (5 Cols) */}
        <div className="lg:col-span-5 p-4 rounded-xl border border-slate-200 bg-slate-50/40 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PieChartIcon size={16} className="text-indigo-600" />
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide font-mono">
                {pieMode === 'usage' ? 'Pie Chart: Total Usage Value' : 'Pie Chart: Mean Val. Stock'}
              </h4>
            </div>
            
            {/* Toggle Usage vs Stock */}
            <div className="flex items-center bg-white border border-slate-200 rounded-lg p-0.5 text-[10px] font-mono">
              <button
                onClick={() => setPieMode('usage')}
                className={`px-2 py-0.5 rounded cursor-pointer ${
                  pieMode === 'usage' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Usage
              </button>
              <button
                onClick={() => setPieMode('stock')}
                className={`px-2 py-0.5 rounded cursor-pointer ${
                  pieMode === 'stock' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Stock
              </button>
            </div>
          </div>

          {/* Pie Chart Container */}
          <div className="h-[280px] w-full relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={3}
                  dataKey="value"
                  onMouseEnter={(_, index) => setActivePieIndex(index)}
                  onMouseLeave={() => setActivePieIndex(null)}
                >
                  {pieData.map((entry, index) => (
                    <Cell
                      key={`cell-pie-${index}`}
                      fill={entry.color}
                      stroke="#ffffff"
                      strokeWidth={activePieIndex === index ? 3 : 1}
                      style={{
                        filter: activePieIndex === index ? 'drop-shadow(0 4px 6px rgba(0,0,0,0.15))' : 'none',
                        cursor: 'pointer',
                      }}
                    />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="p-3 bg-slate-900/95 text-white rounded-xl shadow-xl border border-slate-700 text-xs font-sans space-y-1 backdrop-blur-md">
                          <div className="flex items-center justify-between gap-3 border-b border-slate-700 pb-1">
                            <span className="font-bold text-indigo-300">{data.code}</span>
                            <span className="font-mono text-emerald-400 font-bold">{data.share}%</span>
                          </div>
                          <p className="text-[11px] text-slate-300">
                            {pieMode === 'usage' ? 'Total Usage Value:' : 'Mean Stock Value:'}{' '}
                            <strong className="text-white font-mono">{formatRupiah(data.value, true)}</strong>
                          </p>
                          <p className="text-[10px] text-slate-400 font-mono">
                            ITO: <strong className="text-amber-300">{data.ito}x</strong>
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            {/* Inner Ring Center Stat */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
              <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">
                {pieMode === 'usage' ? 'Total Usage' : 'Mean Stock'}
              </span>
              <span className="text-xs sm:text-sm font-bold text-slate-800 font-sans">
                {formatRupiah(
                  pieMode === 'usage'
                    ? ITO_TOTAL_JULY_SUMMARY.totalUsageValue
                    : ITO_TOTAL_JULY_SUMMARY.totalMeanValStockValue,
                  true
                )}
              </span>
              <span className="text-[9px] font-mono text-indigo-600 font-semibold">Juli 26</span>
            </div>
          </div>

          {/* Pie Chart Legend Grid */}
          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200/60 text-[11px]">
            {pieData.slice(0, 4).map((entry, idx) => (
              <div key={`legend-${entry.code}-${idx}`} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
                <span className="text-slate-600 truncate text-[10px] font-medium">
                  {entry.code}: <strong className="text-slate-800 font-mono">{entry.share}%</strong> ({entry.ito}x)
                </span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* EXACT OFFICIAL TABLE FROM USER SPREADSHEET */}
      <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
        <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5 font-mono">
            <Calendar size={14} className="text-indigo-600" />
            Tabel Master Data ITO Juli 26 (Official)
          </span>
          <span className="text-[10px] font-mono text-slate-500 flex items-center gap-1">
            <Calculator size={12} /> Rumus: ITO = Total Usage Value ÷ Mean val.stock value
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse font-sans">
            <thead>
              <tr className="bg-slate-100/70 text-slate-600 text-[10px] font-mono uppercase border-b border-slate-200">
                <th className="p-2.5 border-r border-slate-200 text-center w-24">Bulan</th>
                <th className="p-2.5 border-r border-slate-200 text-center w-20">Type</th>
                <th className="p-2.5 border-r border-slate-200 text-right">Mean val.stock value (Rp.)</th>
                <th className="p-2.5 border-r border-slate-200 text-right text-indigo-700 font-bold">Total Usage Value (Rp.)</th>
                <th className="p-2.5 border-r border-slate-200 text-center font-bold text-emerald-700">ITO (Kali)</th>
                <th className="p-2.5 text-center">Kategori</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-[11px] font-mono">
              {materialTypeData.map((item, idx) => (
                <tr key={`matrix-${item.code}`} className="hover:bg-indigo-50/20 transition-colors">
                  <td className="p-2.5 border-r border-slate-200 text-center font-semibold text-slate-500">
                    {idx === 0 ? 'Juli 26' : ''}
                  </td>
                  <td className="p-2.5 border-r border-slate-200 text-center font-bold" style={{ color: item.color }}>
                    {item.code.toLowerCase()}
                  </td>
                  <td className="p-2.5 border-r border-slate-200 text-right text-slate-700">
                    {item.meanValStockValue.toLocaleString('id-ID')}
                  </td>
                  <td className="p-2.5 border-r border-slate-200 text-right font-bold text-indigo-700">
                    {item.totalUsageValue.toLocaleString('id-ID')}
                  </td>
                  <td className="p-2.5 border-r border-slate-200 text-center font-bold text-emerald-700 bg-emerald-50/30 text-sm">
                    {item.itoKomulatifJuly.toFixed(2).replace('.', ',')}
                  </td>
                  <td className="p-2.5 text-center font-sans font-medium text-slate-600">
                    {item.name}
                  </td>
                </tr>
              ))}
              {/* Total Row matching spreadsheet */}
              <tr className="bg-slate-100/90 font-bold border-t-2 border-slate-300 text-slate-900">
                <td className="p-2.5 border-r border-slate-200 text-center">TOTAL</td>
                <td className="p-2.5 border-r border-slate-200 text-center text-slate-500">-</td>
                <td className="p-2.5 border-r border-slate-200 text-right">
                  {ITO_TOTAL_JULY_SUMMARY.totalMeanValStockValue.toLocaleString('id-ID')}
                </td>
                <td className="p-2.5 border-r border-slate-200 text-right text-indigo-700">
                  {ITO_TOTAL_JULY_SUMMARY.totalUsageValue.toLocaleString('id-ID')}
                </td>
                <td className="p-2.5 border-r border-slate-200 text-center text-emerald-800 bg-emerald-100/60 text-sm font-black">
                  {ITO_TOTAL_JULY_SUMMARY.totalItoKomulatif.toFixed(2).replace('.', ',')}
                </td>
                <td className="p-2.5 text-center font-sans font-semibold text-slate-700">
                  Total Inventaris Gabungan
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
