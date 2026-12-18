/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  SAP_SERVICE_LEVEL_ABC_DATA,
  SAP_SERVICE_LEVEL_TOTAL,
  SapServiceLevelItem,
} from '../utils/inventoryAnalytics';
import { Award, CheckCircle2, Download, X, Layers, TrendingUp } from 'lucide-react';
import { Language } from '../types';

interface ServiceLevelBreakdownModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  selectedCode?: string;
  onSelectCode?: (code: string) => void;
}

export function ServiceLevelBreakdownModal({
  isOpen,
  onClose,
  lang,
  selectedCode = 'TOTAL',
  onSelectCode,
}: ServiceLevelBreakdownModalProps) {
  if (!isOpen) return null;

  const handleExportCSV = () => {
    const headers = [
      'No.',
      'ABC Indicator',
      'Item Reservasi',
      'Tersedia 100%',
      'Tersedia <100%',
      'Tidak Tersedia',
      'Service Level',
    ];

    const rows = SAP_SERVICE_LEVEL_ABC_DATA.map((r) => [
      r.no,
      `"${r.indicator}"`,
      r.itemReservasi,
      r.tersedia100,
      r.tersediaKurang100,
      r.tidakTersedia,
      `"${r.serviceLevel.toFixed(2).replace('.', ',')}%"`,
    ]);

    const totalRow = [
      '',
      '"TOTAL"',
      SAP_SERVICE_LEVEL_TOTAL.itemReservasi,
      SAP_SERVICE_LEVEL_TOTAL.tersedia100,
      SAP_SERVICE_LEVEL_TOTAL.tersediaKurang100,
      SAP_SERVICE_LEVEL_TOTAL.tidakTersedia,
      `"${SAP_SERVICE_LEVEL_TOTAL.serviceLevel.toFixed(2).replace('.', ',')}%"`,
    ];

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      ['Laporan Pemenuhan Reservasi & Service Level per ABC Indicator', headers.join(','), ...rows.map((e) => e.join(',')), totalRow.join(',')].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Service_Level_ABC_Indicator.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/65 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* HEADER */}
        <div className="p-5 border-b border-slate-200 bg-slate-50/90 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-600 text-white rounded-xl shadow-xs">
              <Award size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">
                  {lang === 'id' ? 'Tabel Service Level per ABC Indicator' : 'Service Level per ABC Indicator Table'}
                </h2>
                <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 rounded-full border border-emerald-200">
                  SLA Monitoring
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {lang === 'id'
                  ? 'Tingkat pemenuhan reservasi material gudang per klasifikasi ABC Indicator.'
                  : 'Warehouse reservation fulfillment and service level breakdown per ABC Indicator.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportCSV}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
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

        {/* SUMMARY TILES */}
        <div className="p-4 bg-slate-50/50 border-b border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 bg-white border border-slate-200 rounded-xl shadow-2xs">
            <span className="text-[10px] font-mono uppercase font-bold text-slate-400">Total Item Reservasi</span>
            <h3 className="text-xl font-bold font-sans text-slate-900 mt-1">
              {SAP_SERVICE_LEVEL_TOTAL.itemReservasi.toLocaleString('id-ID')}
            </h3>
            <p className="text-[10px] text-slate-500 font-mono">Permintaan reservasi</p>
          </div>

          <div className="p-3 bg-emerald-50/50 border border-emerald-200 rounded-xl shadow-2xs">
            <span className="text-[10px] font-mono uppercase font-bold text-emerald-700">Tersedia 100% (Full)</span>
            <h3 className="text-xl font-bold font-sans text-emerald-700 mt-1">
              {SAP_SERVICE_LEVEL_TOTAL.tersedia100.toLocaleString('id-ID')}
            </h3>
            <p className="text-[10px] text-emerald-600 font-mono">
              {((SAP_SERVICE_LEVEL_TOTAL.tersedia100 / SAP_SERVICE_LEVEL_TOTAL.itemReservasi) * 100).toFixed(1)}% terpenuhi langsung
            </p>
          </div>

          <div className="p-3 bg-amber-50/50 border border-amber-200 rounded-xl shadow-2xs">
            <span className="text-[10px] font-mono uppercase font-bold text-amber-700">Tersedia &lt;100% (Parsial)</span>
            <h3 className="text-xl font-bold font-sans text-amber-700 mt-1">
              {SAP_SERVICE_LEVEL_TOTAL.tersediaKurang100.toLocaleString('id-ID')}
            </h3>
            <p className="text-[10px] text-amber-600 font-mono">Terpenuhi sebagian</p>
          </div>

          <div className="p-3 bg-rose-50/50 border border-rose-200 rounded-xl shadow-2xs">
            <span className="text-[10px] font-mono uppercase font-bold text-rose-700">Tidak Tersedia (Stockout)</span>
            <h3 className="text-xl font-bold font-sans text-rose-700 mt-1">
              {SAP_SERVICE_LEVEL_TOTAL.tidakTersedia.toLocaleString('id-ID')}
            </h3>
            <p className="text-[10px] text-rose-600 font-mono">Permintaan tertunda</p>
          </div>
        </div>

        {/* TABLE BODY */}
        <div className="flex-1 overflow-y-auto p-5 bg-slate-50/40">
          <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[11px] border-b border-slate-300">
                  <tr>
                    <th className="p-3 border-r border-slate-200 text-center w-12">No.</th>
                    <th className="p-3 border-r border-slate-200">ABC Indicator</th>
                    <th className="p-3 text-right border-r border-slate-200">Item Reservasi</th>
                    <th className="p-3 text-right border-r border-slate-200 text-emerald-700">Tersedia 100%</th>
                    <th className="p-3 text-right border-r border-slate-200 text-amber-700">Tersedia &lt;100%</th>
                    <th className="p-3 text-right border-r border-slate-200 text-rose-700">Tidak Tersedia</th>
                    <th className="p-3 text-right font-black text-emerald-900 bg-emerald-50/70">Service Level</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 font-sans">
                  {SAP_SERVICE_LEVEL_ABC_DATA.map((row) => {
                    const isSelected = selectedCode === row.code;
                    return (
                      <tr
                        key={row.code}
                        onClick={() => onSelectCode?.(row.code)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-emerald-50/80 font-bold text-slate-900'
                            : 'hover:bg-slate-50 text-slate-800'
                        }`}
                      >
                        <td className="p-3 text-center font-mono border-r border-slate-200 text-slate-500 font-semibold">
                          {row.no}
                        </td>
                        <td className="p-3 border-r border-slate-200 font-bold text-slate-900 flex items-center justify-between">
                          <span>{row.indicator}</span>
                          <span className="text-[10px] font-mono text-slate-400 font-normal">
                            Code: {row.code}
                          </span>
                        </td>
                        <td className="p-3 text-right font-mono border-r border-slate-200 font-semibold">
                          {row.itemReservasi.toLocaleString('id-ID')}
                        </td>
                        <td className="p-3 text-right font-mono border-r border-slate-200 text-emerald-700 font-semibold">
                          {row.tersedia100.toLocaleString('id-ID')}
                        </td>
                        <td className="p-3 text-right font-mono border-r border-slate-200 text-amber-700 font-semibold">
                          {row.tersediaKurang100.toLocaleString('id-ID')}
                        </td>
                        <td className="p-3 text-right font-mono border-r border-slate-200 text-rose-700 font-semibold">
                          {row.tidakTersedia.toLocaleString('id-ID')}
                        </td>
                        <td className="p-3 text-right font-mono font-black text-emerald-900 bg-emerald-50/40">
                          {row.serviceLevel.toFixed(2).replace('.', ',')}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-slate-100 font-bold text-xs border-t-2 border-slate-300">
                  <tr>
                    <td className="p-3 text-center font-mono border-r border-slate-300"></td>
                    <td className="p-3 border-r border-slate-300 uppercase tracking-wider font-black text-slate-900">
                      TOTAL
                    </td>
                    <td className="p-3 text-right font-mono border-r border-slate-300 text-slate-900 font-bold">
                      {SAP_SERVICE_LEVEL_TOTAL.itemReservasi.toLocaleString('id-ID')}
                    </td>
                    <td className="p-3 text-right font-mono border-r border-slate-300 text-emerald-800 font-bold">
                      {SAP_SERVICE_LEVEL_TOTAL.tersedia100.toLocaleString('id-ID')}
                    </td>
                    <td className="p-3 text-right font-mono border-r border-slate-300 text-amber-800 font-bold">
                      {SAP_SERVICE_LEVEL_TOTAL.tersediaKurang100.toLocaleString('id-ID')}
                    </td>
                    <td className="p-3 text-right font-mono border-r border-slate-300 text-rose-800 font-bold">
                      {SAP_SERVICE_LEVEL_TOTAL.tidakTersedia.toLocaleString('id-ID')}
                    </td>
                    <td className="p-3 text-right font-mono font-black text-emerald-950 bg-emerald-100">
                      {SAP_SERVICE_LEVEL_TOTAL.serviceLevel.toFixed(2).replace('.', ',')}%
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          <div className="mt-4 p-3.5 bg-emerald-50/60 rounded-xl border border-emerald-200 text-xs text-emerald-900 flex items-start gap-2.5">
            <CheckCircle2 size={16} className="text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Keterangan Service Level: </span>
              Kategori <strong>A (Fast Moving)</strong> mencapai Service Level <strong>96,51%</strong> (2.171 dari 2.262 item reservasi tersedia 100%), dan <strong>D (Insurance)</strong> mencapai <strong>100,00%</strong>. Keseluruhan total rata-rata Service Level gudang adalah <strong>91,56%</strong>.
            </div>
          </div>
        </div>

        {/* FOOTER */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <div className="text-xs text-slate-500">
            Sumber: Laporan Reservasi Gudang & SLA Material PT Pupuk Sriwidjaja Palembang
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg font-bold text-xs cursor-pointer transition-colors"
          >
            {lang === 'id' ? 'Tutup' : 'Close'}
          </button>
        </div>

      </div>
    </div>
  );
}
