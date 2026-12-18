/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  SAVINGS_DATA_2025,
  SAVINGS_SUMMARY_2025,
  SAVINGS_DATA_2024,
  SAVINGS_TRIWULAN_2024,
  SAVINGS_SUMMARY_2024,
  SAVINGS_COMBINED_TOTAL,
  formatRupiah,
} from '../utils/inventoryAnalytics';
import { Zap, CheckCircle2, Download, X, Layers, TrendingUp, Calendar, ArrowUpRight, BarChart3, AlertCircle } from 'lucide-react';
import { Language } from '../types';

interface SavingsBreakdownModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  initialYear?: 'ALL' | '2025' | '2024';
}

export function SavingsBreakdownModal({
  isOpen,
  onClose,
  lang,
  initialYear = 'ALL',
}: SavingsBreakdownModalProps) {
  const [activeTab, setActiveTab] = useState<'ALL' | '2025' | '2024'>(initialYear);

  if (!isOpen) return null;

  const handleExportCSV = () => {
    let headers: string[] = [];
    let rows: (string | number)[][] = [];
    let title = '';

    if (activeTab === '2025') {
      title = 'Monitoring Tidak Terbit PR dan Potensi Penghematan Tahun 2025';
      headers = ['No', 'Bulan', 'Tidak Terbit PR', 'Potensi Penghematan (Rp)'];
      rows = SAVINGS_DATA_2025.map((r) => [
        r.no,
        `"${r.bulan}"`,
        r.tidakTerbitPR,
        `"${formatRupiah(r.potensiPenghematan)}"`,
      ]);
      rows.push([
        '',
        '"TOTAL 2025"',
        SAVINGS_SUMMARY_2025.totalTidakTerbitPR,
        `"${formatRupiah(SAVINGS_SUMMARY_2025.totalPotensiPenghematan)}"`,
      ]);
      rows.push([
        '',
        '"TARGET CRP"',
        '-',
        `"${formatRupiah(SAVINGS_SUMMARY_2025.targetCRP)}"`,
      ]);
    } else if (activeTab === '2024') {
      title = 'Rekapitulasi Identifikasi & Evaluasi Permintaan PR Material Stock Periode Tahun 2024';
      headers = [
        'No',
        'Periode (Bulan)',
        'Jumlah Permintaan PR',
        'Terbit PR',
        'Tidak Terbit PR',
        'Potensi Penghematan (Rp)',
        'Triwulan',
      ];
      rows = SAVINGS_DATA_2024.map((r) => [
        r.no,
        `"${r.bulan}"`,
        r.jumlahPermintaanPR,
        r.terbitPR,
        r.tidakTerbitPR,
        `"${formatRupiah(r.potensiPenghematan)}"`,
        r.triwulan,
      ]);
      // Add Triwulan rows
      SAVINGS_TRIWULAN_2024.forEach((tw) => {
        rows.push([
          '',
          `"${tw.triwulan}"`,
          tw.jumlahPermintaanPR,
          tw.terbitPR,
          tw.tidakTerbitPR,
          `"${formatRupiah(tw.potensiPenghematan)}"`,
          `"${tw.triwulan}"`,
        ]);
      });
      rows.push([
        '',
        '"TOTAL 2024"',
        SAVINGS_SUMMARY_2024.jumlahPermintaanPR,
        SAVINGS_SUMMARY_2024.terbitPR,
        SAVINGS_SUMMARY_2024.totalTidakTerbitPR,
        `"${formatRupiah(SAVINGS_SUMMARY_2024.totalPotensiPenghematan)}"`,
        'TAHUN 2024',
      ]);
    } else {
      title = 'Rekapitulasi Total Potensi Penghematan (Tahun 2024 + 2025)';
      headers = ['Tahun / Periode', 'Tidak Terbit PR (Item)', 'Potensi Penghematan (Rp)', 'Keterangan'];
      rows = [
        ['"Tahun 2024"', SAVINGS_SUMMARY_2024.totalTidakTerbitPR, `"${formatRupiah(SAVINGS_SUMMARY_2024.totalPotensiPenghematan)}"`, '"1.174 Total Permintaan, 1.099 Terbit PR, 75 Tidak Terbit PR"'],
        ['"Tahun 2025"', SAVINGS_SUMMARY_2025.totalTidakTerbitPR, `"${formatRupiah(SAVINGS_SUMMARY_2025.totalPotensiPenghematan)}"`, '"Target CRP Rp 1,5 M (Tercapai Rp 3,84 M / 255.93%)"'],
        ['"TOTAL GABUNGAN (2024 + 2025)"', SAVINGS_COMBINED_TOTAL.totalTidakTerbitPR, `"${formatRupiah(SAVINGS_COMBINED_TOTAL.totalPotensiPenghematan)}"`, '"Akumulasi Penghematan dari Evaluasi PR & Deduplikasi Material"'],
      ];
    }

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [title, headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Potensi_Penghematan_${activeTab}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* HEADER */}
        <div className="p-5 border-b border-slate-200 bg-slate-50/90 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-600 text-white rounded-xl shadow-xs">
              <Zap size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">
                  {lang === 'id' ? 'Identified Savings Pool & Potensi Penghematan PR' : 'Identified Savings Pool & PR Savings Monitoring'}
                </h2>
                <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 rounded-full border border-emerald-200">
                  2024 + 2025 Official
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {lang === 'id'
                  ? 'Rekapitulasi evaluasi efisiensi pengadaan dari PR yang tidak diterbitkan melalui pemanfaatan stok eksisting & standardisasi SKU.'
                  : 'Procurement efficiency summary from blocked redundant PRs via existing inventory utilization & catalog standardization.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCSV}
              className="px-3 py-1.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            >
              <Download size={13} />
              <span>Export CSV</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* YEAR NAVIGATION TABS & SUMMARY KPI BAR */}
        <div className="px-5 py-3 border-b border-slate-200 bg-emerald-50/40 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200 shadow-2xs">
            <button
              onClick={() => setActiveTab('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'ALL'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              ★ Total (2024 + 2025)
            </button>
            <button
              onClick={() => setActiveTab('2025')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === '2025'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Tahun 2025 (42 PR)
            </button>
            <button
              onClick={() => setActiveTab('2024')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === '2024'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Tahun 2024 (75 PR)
            </button>
          </div>

          <div className="flex items-center gap-4 text-xs font-sans">
            <div className="text-right">
              <span className="text-[10px] text-slate-500 font-bold block uppercase tracking-wider">
                Total Potensi Penghematan
              </span>
              <span className="text-sm font-black text-emerald-800 font-mono">
                {activeTab === 'ALL'
                  ? formatRupiah(SAVINGS_COMBINED_TOTAL.totalPotensiPenghematan)
                  : activeTab === '2025'
                  ? formatRupiah(SAVINGS_SUMMARY_2025.totalPotensiPenghematan)
                  : formatRupiah(SAVINGS_SUMMARY_2024.totalPotensiPenghematan)}
              </span>
            </div>
            <div className="h-7 w-px bg-slate-300" />
            <div className="text-right">
              <span className="text-[10px] text-slate-500 font-bold block uppercase tracking-wider">
                Item Tidak Terbit PR
              </span>
              <span className="text-sm font-black text-slate-900 font-mono">
                {activeTab === 'ALL'
                  ? `${SAVINGS_COMBINED_TOTAL.totalTidakTerbitPR} Item`
                  : activeTab === '2025'
                  ? `${SAVINGS_SUMMARY_2025.totalTidakTerbitPR} Item`
                  : `${SAVINGS_SUMMARY_2024.totalTidakTerbitPR} Item`}
              </span>
            </div>
          </div>
        </div>

        {/* CONTENT BODY */}
        <div className="p-5 overflow-y-auto flex-1 space-y-5">
          
          {/* TAB 1: ALL / COMBINED SUMMARY (2024 + 2025) */}
          {activeTab === 'ALL' && (
            <div className="space-y-5">
              {/* Highlight Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl border border-emerald-200 bg-linear-to-b from-emerald-50/50 via-white to-white shadow-2xs">
                  <div className="flex items-center justify-between text-emerald-700 mb-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider">Total Akumulasi (2024+2025)</span>
                    <Zap size={16} />
                  </div>
                  <div className="text-2xl font-black text-emerald-950 font-sans mt-1">
                    {formatRupiah(SAVINGS_COMBINED_TOTAL.totalPotensiPenghematan, true)}
                  </div>
                  <p className="text-[11px] text-slate-500 font-mono mt-1">
                    Rp {SAVINGS_COMBINED_TOTAL.totalPotensiPenghematan.toLocaleString('id-ID')}
                  </p>
                  <div className="mt-2.5 pt-2 border-t border-emerald-100 text-[10px] text-emerald-800 font-bold flex items-center gap-1">
                    <CheckCircle2 size={12} className="text-emerald-600" />
                    <span>Total 117 Item Permintaan PR dialihkan ke stok eksisting</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-blue-200 bg-linear-to-b from-blue-50/50 via-white to-white shadow-2xs">
                  <div className="flex items-center justify-between text-blue-700 mb-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider">Tahun 2024</span>
                    <Calendar size={16} />
                  </div>
                  <div className="text-2xl font-black text-blue-950 font-sans mt-1">
                    {formatRupiah(SAVINGS_SUMMARY_2024.totalPotensiPenghematan, true)}
                  </div>
                  <p className="text-[11px] text-slate-500 font-mono mt-1">
                    75 Item Tidak Terbit PR (dari 1.174 Permintaan PR)
                  </p>
                  <div className="mt-2.5 pt-2 border-t border-blue-100 text-[10px] text-blue-800 font-semibold flex items-center gap-1">
                    <span>Share 70.3% dari total penghematan 2 tahun</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-amber-200 bg-linear-to-b from-amber-50/50 via-white to-white shadow-2xs">
                  <div className="flex items-center justify-between text-amber-700 mb-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider">Tahun 2025</span>
                    <TrendingUp size={16} />
                  </div>
                  <div className="text-2xl font-black text-amber-950 font-sans mt-1">
                    {formatRupiah(SAVINGS_SUMMARY_2025.totalPotensiPenghematan, true)}
                  </div>
                  <p className="text-[11px] text-slate-500 font-mono mt-1">
                    42 Item Tidak Terbit PR | Target CRP: Rp 1,50 M
                  </p>
                  <div className="mt-2.5 pt-2 border-t border-amber-100 text-[10px] text-emerald-700 font-bold flex items-center gap-1">
                    <span>Pencapaian Target CRP: 255.93% (Melampaui Target)</span>
                  </div>
                </div>
              </div>

              {/* Comparison Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                <div className="bg-slate-100/80 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-800">
                    Ringkasan Perbandingan Evaluasi PR & Penghematan per Tahun
                  </h4>
                  <span className="text-[10px] text-slate-500 font-mono">2024 vs 2025</span>
                </div>
                <table className="w-full text-left text-xs border-collapse font-sans">
                  <thead>
                    <tr className="bg-slate-50 text-[10px] font-bold text-slate-700 uppercase border-b border-slate-200">
                      <th className="p-3">Periode / Tahun</th>
                      <th className="p-3 text-center">Permintaan PR</th>
                      <th className="p-3 text-center">Terbit PR</th>
                      <th className="p-3 text-center bg-amber-50 text-amber-900">Tidak Terbit PR (Item)</th>
                      <th className="p-3 text-right bg-emerald-50 text-emerald-950 font-black">Potensi Penghematan (Rp)</th>
                      <th className="p-3">Keterangan / Target</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-[11px]">
                    <tr className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3 font-bold text-slate-900 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-blue-500" />
                        Tahun 2024
                      </td>
                      <td className="p-3 text-center font-mono font-semibold text-slate-700">1.174</td>
                      <td className="p-3 text-center font-mono font-semibold text-slate-700">1.099</td>
                      <td className="p-3 text-center font-mono font-bold text-amber-700 bg-amber-50/50">75</td>
                      <td className="p-3 text-right font-mono font-bold text-emerald-800 bg-emerald-50/50">
                        {formatRupiah(SAVINGS_SUMMARY_2024.totalPotensiPenghematan)}
                      </td>
                      <td className="p-3 text-slate-600 text-[10px]">
                        Evaluasi 4 Triwulan (TW-1 s.d TW-4)
                      </td>
                    </tr>
                    <tr className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3 font-bold text-slate-900 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-500" />
                        Tahun 2025
                      </td>
                      <td className="p-3 text-center font-mono text-slate-400">-</td>
                      <td className="p-3 text-center font-mono text-slate-400">-</td>
                      <td className="p-3 text-center font-mono font-bold text-amber-700 bg-amber-50/50">42</td>
                      <td className="p-3 text-right font-mono font-bold text-emerald-800 bg-emerald-50/50">
                        {formatRupiah(SAVINGS_SUMMARY_2025.totalPotensiPenghematan)}
                      </td>
                      <td className="p-3 text-slate-600 text-[10px]">
                        Target CRP: Rp 1,50 M (Tercapai 255.93%)
                      </td>
                    </tr>
                  </tbody>
                  <tfoot>
                    <tr className="bg-emerald-100/70 font-bold border-t-2 border-emerald-300 text-slate-900 text-xs">
                      <td className="p-3 font-black text-emerald-950 uppercase">
                        TOTAL GABUNGAN (2024 + 2025)
                      </td>
                      <td className="p-3 text-center font-mono font-bold text-slate-700">-</td>
                      <td className="p-3 text-center font-mono font-bold text-slate-700">-</td>
                      <td className="p-3 text-center font-mono font-black text-amber-900 bg-amber-100/60">
                        {SAVINGS_COMBINED_TOTAL.totalTidakTerbitPR} Item
                      </td>
                      <td className="p-3 text-right font-mono font-black text-emerald-950 bg-emerald-200/60 text-sm">
                        {formatRupiah(SAVINGS_COMBINED_TOTAL.totalPotensiPenghematan)}
                      </td>
                      <td className="p-3 text-emerald-900 font-semibold text-[10px]">
                        Efisiensi Capex & Opex Terkonsolidasi
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: YEAR 2025 TABLE */}
          {activeTab === '2025' && (
            <div className="space-y-4">
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <AlertCircle size={15} className="text-amber-600 shrink-0" />
                  <span className="font-semibold text-amber-900">
                    Target CRP 2025: <strong className="font-mono text-slate-900">Rp 1.500.000.000,00</strong>
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  Realisasi: Rp 3.838.876.935,00 (255.93%)
                </span>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                <table className="w-full text-left text-xs border-collapse font-sans">
                  <thead>
                    <tr className="bg-slate-50 text-[10px] font-bold text-slate-700 uppercase border-b border-slate-200">
                      <th className="p-2.5 text-center w-12">No</th>
                      <th className="p-2.5">Bulan</th>
                      <th className="p-2.5 text-center bg-amber-50/70 text-amber-900 w-36">Tidak Terbit PR</th>
                      <th className="p-2.5 text-right bg-emerald-50/70 text-emerald-950 font-black">Potensi Penghematan (Rp)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-[11px]">
                    {SAVINGS_DATA_2025.map((row) => (
                      <tr key={`sav-2025-${row.no}`} className="hover:bg-slate-50 transition-colors">
                        <td className="p-2.5 text-center font-mono text-slate-500">{row.no}</td>
                        <td className="p-2.5 font-semibold text-slate-800">{row.bulan}</td>
                        <td className={`p-2.5 text-center font-mono font-bold ${
                          row.tidakTerbitPR > 0 ? 'text-amber-700 bg-amber-50/30' : 'text-slate-400'
                        }`}>
                          {row.tidakTerbitPR > 0 ? row.tidakTerbitPR : '-'}
                        </td>
                        <td className={`p-2.5 text-right font-mono font-bold ${
                          row.potensiPenghematan > 0 ? 'text-emerald-700 bg-emerald-50/30' : 'text-slate-400'
                        }`}>
                          {row.potensiPenghematan > 0 ? `Rp ${row.potensiPenghematan.toLocaleString('id-ID')},00` : 'Rp -'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-emerald-100/70 font-bold border-t-2 border-emerald-300 text-slate-900 text-xs">
                      <td className="p-2.5 text-center font-mono">-</td>
                      <td className="p-2.5 font-black uppercase text-emerald-950">Total Tahun 2025</td>
                      <td className="p-2.5 text-center font-mono font-black text-amber-900 bg-amber-100/60">
                        {SAVINGS_SUMMARY_2025.totalTidakTerbitPR}
                      </td>
                      <td className="p-2.5 text-right font-mono font-black text-emerald-950 bg-emerald-200/60 text-sm">
                        Rp {SAVINGS_SUMMARY_2025.totalPotensiPenghematan.toLocaleString('id-ID')},00
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: YEAR 2024 TABLE */}
          {activeTab === '2024' && (
            <div className="space-y-4">
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                <table className="w-full text-left text-xs border-collapse font-sans">
                  <thead>
                    <tr className="bg-slate-50 text-[10px] font-bold text-slate-700 uppercase border-b border-slate-200">
                      <th className="p-2.5 text-center w-12">No</th>
                      <th className="p-2.5">Periode (Bulan)</th>
                      <th className="p-2.5 text-center">Jumlah Permintaan PR</th>
                      <th className="p-2.5 text-center">Terbit PR</th>
                      <th className="p-2.5 text-center bg-amber-50/70 text-amber-900">Tidak Terbit PR</th>
                      <th className="p-2.5 text-right bg-emerald-50/70 text-emerald-950 font-black">
                        Potensi Penghematan (Tidak Terbit PR)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-[11px]">
                    {SAVINGS_DATA_2024.map((row) => (
                      <React.Fragment key={`sav-2024-${row.no}`}>
                        <tr className="hover:bg-slate-50 transition-colors">
                          <td className="p-2 text-center font-mono text-slate-500">{row.no}</td>
                          <td className="p-2 font-semibold text-slate-800">{row.bulan}</td>
                          <td className="p-2 text-center font-mono text-slate-600">{row.jumlahPermintaanPR}</td>
                          <td className="p-2 text-center font-mono text-slate-600">{row.terbitPR}</td>
                          <td className="p-2 text-center font-mono font-bold text-amber-700 bg-amber-50/30">
                            {row.tidakTerbitPR}
                          </td>
                          <td className="p-2 text-right font-mono font-bold text-emerald-700 bg-emerald-50/30">
                            Rp {row.potensiPenghematan.toLocaleString('id-ID')},00
                          </td>
                        </tr>

                        {/* Triwulan Summary Rows (after March, June, September, December) */}
                        {row.no === 3 && (
                          <tr className="bg-slate-100/90 font-bold border-y border-slate-200 text-slate-800 text-[10px]">
                            <td colSpan={2} className="p-1.5 pl-6 font-mono text-blue-900">TW-1 (Jan - Mar)</td>
                            <td className="p-1.5 text-center font-mono">375</td>
                            <td className="p-1.5 text-center font-mono">359</td>
                            <td className="p-1.5 text-center font-mono text-amber-800">16</td>
                            <td className="p-1.5 text-right font-mono text-emerald-800">Rp 1.219.984.368,00</td>
                          </tr>
                        )}
                        {row.no === 6 && (
                          <tr className="bg-slate-100/90 font-bold border-y border-slate-200 text-slate-800 text-[10px]">
                            <td colSpan={2} className="p-1.5 pl-6 font-mono text-blue-900">TW-2 (Apr - Jun)</td>
                            <td className="p-1.5 text-center font-mono">143</td>
                            <td className="p-1.5 text-center font-mono">127</td>
                            <td className="p-1.5 text-center font-mono text-amber-800">16</td>
                            <td className="p-1.5 text-right font-mono text-emerald-800">Rp 4.213.488.731,00</td>
                          </tr>
                        )}
                        {row.no === 9 && (
                          <tr className="bg-slate-100/90 font-bold border-y border-slate-200 text-slate-800 text-[10px]">
                            <td colSpan={2} className="p-1.5 pl-6 font-mono text-blue-900">TW-3 (Jul - Sep)</td>
                            <td className="p-1.5 text-center font-mono">399</td>
                            <td className="p-1.5 text-center font-mono">371</td>
                            <td className="p-1.5 text-center font-mono text-amber-800">28</td>
                            <td className="p-1.5 text-right font-mono text-emerald-800">Rp 1.529.327.797,00</td>
                          </tr>
                        )}
                        {row.no === 12 && (
                          <tr className="bg-slate-100/90 font-bold border-y border-slate-200 text-slate-800 text-[10px]">
                            <td colSpan={2} className="p-1.5 pl-6 font-mono text-blue-900">TW-4 (Okt - Des)</td>
                            <td className="p-1.5 text-center font-mono">257</td>
                            <td className="p-1.5 text-center font-mono">242</td>
                            <td className="p-1.5 text-center font-mono text-amber-800">15</td>
                            <td className="p-1.5 text-right font-mono text-emerald-800">Rp 2.114.232.714,00</td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-emerald-100/70 font-bold border-t-2 border-emerald-300 text-slate-900 text-xs">
                      <td className="p-2.5 text-center font-mono">-</td>
                      <td className="p-2.5 font-black uppercase text-emerald-950">TOTAL 2024</td>
                      <td className="p-2.5 text-center font-mono font-bold text-slate-700">1.174</td>
                      <td className="p-2.5 text-center font-mono font-bold text-slate-700">1.099</td>
                      <td className="p-2.5 text-center font-mono font-black text-amber-900 bg-amber-100/60">
                        75
                      </td>
                      <td className="p-2.5 text-right font-mono font-black text-emerald-950 bg-emerald-200/60 text-sm">
                        Rp {SAVINGS_SUMMARY_2024.totalPotensiPenghematan.toLocaleString('id-ID')},00
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

        </div>

        {/* FOOTER */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Sumber: Rekapitulasi Evaluasi Permintaan PR & Monitoring CRP Pabrik</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg font-semibold cursor-pointer transition-colors"
          >
            Tutup
          </button>
        </div>

      </div>
    </div>
  );
}
