/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  FAST_MOVING_AVAILABILITY_DATA,
  FastMovingAvailabilitySnapshot,
} from '../utils/inventoryAnalytics';
import { CheckCircle2, Download, X, Layers, TrendingDown, ArrowUpRight, ArrowDownRight, Activity, Calendar, ShieldCheck, AlertTriangle } from 'lucide-react';
import { Language } from '../types';

interface FastMovingAvailabilityModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  selectedDate?: string;
  onSelectDate?: (date: string) => void;
}

export function FastMovingAvailabilityModal({
  isOpen,
  onClose,
  lang,
  selectedDate = '24-Aug-2026',
  onSelectDate,
}: FastMovingAvailabilityModalProps) {
  if (!isOpen) return null;

  const currentSnapshot =
    FAST_MOVING_AVAILABILITY_DATA.find((s) => s.date === selectedDate) ||
    FAST_MOVING_AVAILABILITY_DATA[0];

  const handleExportCSV = () => {
    const headers = [
      'Row ID',
      'Date',
      'Total SKU',
      'Tersedia (Available)',
      'Availability %',
      'Tidak Tersedia (Stockout)',
      'Stockout %',
    ];

    const rows = FAST_MOVING_AVAILABILITY_DATA.map((r) => [
      r.id,
      `"${r.date}"`,
      r.totalSku,
      r.tersedia,
      `"${r.persenTersedia.toFixed(2).replace('.', ',')}%"`,
      r.tidakTersedia,
      `"${r.persenTidakTersedia.toFixed(2).replace('.', ',')}%"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['Laporan Monitoring Availability Fast Moving', headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Availability_Fast_Moving_${selectedDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* HEADER */}
        <div className="p-5 border-b border-slate-200 bg-slate-50/90 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600 text-white rounded-xl shadow-xs">
              <Activity size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">
                  {lang === 'id' ? 'Monitoring Availability Fast Moving' : 'Fast Moving Stock Availability Monitor'}
                </h2>
                <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-blue-100 text-blue-800 rounded-full border border-blue-200">
                  Fast Moving ABC
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {lang === 'id'
                  ? 'Pemantauan berkala ketersediaan fisik material Fast Moving (1.210 SKU Master Catalog).'
                  : 'Periodic stock availability tracking across 1,210 Fast Moving master SKU records.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCSV}
              className="px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg shadow-2xs flex items-center gap-1.5 cursor-pointer transition-colors"
              title="Download CSV"
            >
              <Download size={13} />
              <span>Export CSV</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-200 rounded-lg cursor-pointer transition-colors"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* MODAL BODY */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 bg-slate-50/30">
          
          {/* TOP SUMMARY CARDS FOR SELECTED DATE */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3.5">
            
            {/* Total Fast Moving SKU */}
            <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-tight block">
                Total SKU Fast Moving
              </span>
              <div className="text-2xl font-bold font-sans text-slate-900 mt-1">
                {currentSnapshot.totalSku.toLocaleString('id-ID')}
              </div>
              <span className="text-[10px] text-slate-500 font-mono mt-0.5 block">
                Master Database Catalog
              </span>
            </div>

            {/* Tersedia (Available) */}
            <div className="p-4 rounded-xl border border-blue-200 bg-linear-to-b from-blue-50/50 via-white to-white shadow-2xs">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-bold text-blue-800 uppercase tracking-tight">
                  {lang === 'id' ? 'SKU Tersedia' : 'Available SKUs'}
                </span>
                <span className="p-1 rounded bg-blue-100 text-blue-700">
                  <CheckCircle2 size={12} />
                </span>
              </div>
              <div className="text-2xl font-bold font-sans text-blue-950 mt-1">
                {currentSnapshot.tersedia.toLocaleString('id-ID')}
              </div>
              <span className="text-[11px] text-blue-700 font-mono font-bold mt-0.5 block">
                {currentSnapshot.persenTersedia.toFixed(2).replace('.', ',')}% Availability Rate
              </span>
            </div>

            {/* Tidak Tersedia (Stockout) */}
            <div className="p-4 rounded-xl border border-amber-200 bg-linear-to-b from-amber-50/50 via-white to-white shadow-2xs">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-bold text-amber-900 uppercase tracking-tight">
                  {lang === 'id' ? 'SKU Tidak Tersedia' : 'Stockout SKUs'}
                </span>
                <span className="p-1 rounded bg-amber-100 text-amber-800">
                  <AlertTriangle size={12} />
                </span>
              </div>
              <div className="text-2xl font-bold font-sans text-amber-950 mt-1">
                {currentSnapshot.tidakTersedia.toLocaleString('id-ID')}
              </div>
              <span className="text-[11px] text-amber-800 font-mono font-bold mt-0.5 block">
                {currentSnapshot.persenTidakTersedia.toFixed(2).replace('.', ',')}% Stockout Rate
              </span>
            </div>

            {/* Snapshot Date Picker */}
            <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs flex flex-col justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-tight block">
                {lang === 'id' ? 'Snapshot Terpilih' : 'Selected Snapshot'}
              </span>
              <div className="flex items-center gap-1.5 mt-1">
                <Calendar size={14} className="text-blue-600 shrink-0" />
                <select
                  value={currentSnapshot.date}
                  onChange={(e) => onSelectDate?.(e.target.value)}
                  className="w-full text-xs font-bold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-1.5 outline-hidden cursor-pointer"
                >
                  {FAST_MOVING_AVAILABILITY_DATA.map((s, idx) => (
                    <option key={`fm-opt-${s.date}-${idx}`} value={s.date}>
                      {s.date} ({s.persenTersedia}%)
                    </option>
                  ))}
                </select>
              </div>
              <span className="text-[10px] text-slate-400 font-mono mt-1">
                Data snapshot log SAP MM
              </span>
            </div>

          </div>

          {/* PROGRESS VISUALIZER */}
          <div className="p-4 bg-white border border-slate-200 rounded-xl space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-blue-900 flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" />
                {lang === 'id' ? 'Tersedia di Gudang' : 'In Stock'}: {currentSnapshot.tersedia} SKU ({currentSnapshot.persenTersedia}%)
              </span>
              <span className="text-amber-800 flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
                {lang === 'id' ? 'Stok Habis / Reorder' : 'Stockout / Reorder'}: {currentSnapshot.tidakTersedia} SKU ({currentSnapshot.persenTidakTersedia}%)
              </span>
            </div>
            <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden flex">
              <div
                style={{ width: `${currentSnapshot.persenTersedia}%` }}
                className="bg-blue-600 h-full rounded-l-full transition-all duration-500"
              />
              <div
                style={{ width: `${currentSnapshot.persenTidakTersedia}%` }}
                className="bg-amber-400 h-full rounded-r-full transition-all duration-500"
              />
            </div>
          </div>

          {/* DATA TABLE (FROM USER'S SPREADSHEET IMAGE) */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
            <div className="p-3.5 px-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Layers size={14} className="text-blue-600" />
                <span>Tabel Riwayat Availability Fast Moving (SAP Data)</span>
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                1.210 Fast Moving Items
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100/80 text-slate-600 font-semibold border-b border-slate-200">
                    <th className="py-2.5 px-3 w-16 text-center">Row</th>
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4 text-right">Total SKU</th>
                    <th className="py-2.5 px-4 text-right">Tersedia (Available)</th>
                    <th className="py-2.5 px-4 text-right">Availability (%)</th>
                    <th className="py-2.5 px-4 text-right">Tidak Tersedia (Stockout)</th>
                    <th className="py-2.5 px-4 text-right">Stockout (%)</th>
                    <th className="py-2.5 px-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {FAST_MOVING_AVAILABILITY_DATA.map((row, idx) => {
                    const isSelected = row.date === currentSnapshot.date;
                    return (
                      <tr
                        key={`fm-row-${row.date}-${idx}`}
                        onClick={() => onSelectDate?.(row.date)}
                        className={`hover:bg-blue-50/60 cursor-pointer transition-colors ${
                          isSelected ? 'bg-blue-50/90 font-semibold text-blue-950' : 'text-slate-700'
                        }`}
                      >
                        <td className="py-3 px-3 text-center font-mono text-slate-400">
                          {row.id}
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-slate-900 flex items-center gap-2">
                          <span>{row.date}</span>
                          {row.date === '24-Aug-2026' && (
                            <span className="px-1.5 py-0.5 text-[9px] bg-blue-100 text-blue-700 rounded font-sans font-bold">
                              Latest
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-slate-800">
                          {row.totalSku.toLocaleString('id-ID')}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-blue-700">
                          {row.tersedia.toLocaleString('id-ID')}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-blue-900 bg-blue-50/40">
                          <span className="px-2 py-0.5 rounded bg-blue-100/80 border border-blue-200 text-blue-800">
                            {row.persenTersedia.toFixed(2).replace('.', ',')}%
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-amber-700">
                          {row.tidakTersedia.toLocaleString('id-ID')}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-amber-800 bg-amber-50/40">
                          <span className="px-2 py-0.5 rounded bg-amber-100/80 border border-amber-200 text-amber-800">
                            {row.persenTidakTersedia.toFixed(2).replace('.', ',')}%
                          </span>
                        </td>
                        <td className="py-3 px-3 text-center">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectDate?.(row.date);
                            }}
                            className={`px-2 py-1 text-[10px] rounded font-bold cursor-pointer transition-colors ${
                              isSelected
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {isSelected ? 'Active' : 'Select'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* FOOTER */}
        <div className="p-4 px-6 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
            <span>Katalog Master Fast Moving: 1.210 SKU Tersinkronisasi dengan Database</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-lg cursor-pointer transition-colors"
          >
            {lang === 'id' ? 'Tutup' : 'Close'}
          </button>
        </div>

      </div>
    </div>
  );
}
