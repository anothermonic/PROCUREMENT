/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { i18n } from '../locales';
import { Material, Language, UserPersona } from '../types';
import {
  Trash,
  Share2,
  AlertCircle,
  Check,
  Search,
  RotateCcw,
  Download,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Coins,
  Layers,
  X,
  Building2,
  Clock,
  CheckCircle2,
  Package
} from 'lucide-react';

interface DeadstockProps {
  materials: Material[];
  lang: Language;
  activePersona: UserPersona;
  userName: string;
  onActionLogged: (details: string) => void;
}

export function DeadstockControl({ materials, lang, activePersona, userName, onActionLogged }: DeadstockProps) {
  const t = i18n[lang];

  // Candidates for aging are those with B (Slow Moving), C (Non Moving), X (Obsolete) classifications
  const allDeadstockCandidates = useMemo(() => {
    return materials.filter(m =>
      ['C (Non Moving)', 'B (Slow Moving)', 'X (Obsolete)'].includes(m.classification)
    );
  }, [materials]);

  // Filtering states
  const [filterClass, setFilterClass] = useState<'ALL' | 'C' | 'B' | 'X'>('ALL');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 180);
    return () => clearTimeout(handler);
  }, [search]);

  // Pagination states (Default 25 baris)
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(25);
  const [jumpPageInput, setJumpPageInput] = useState('');

  // Selected item for disposition panel
  const [selectedMatId, setSelectedMatId] = useState<string | null>(allDeadstockCandidates[0]?.id || null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [confirmedAction, setConfirmedAction] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Filtered list
  const filteredCandidates = useMemo(() => {
    const rawTerms = debouncedSearch.trim().toLowerCase().split(/\s+/).filter(Boolean);

    return allDeadstockCandidates.filter(m => {
      // Classification filter
      if (filterClass === 'C' && m.classification !== 'C (Non Moving)') return false;
      if (filterClass === 'B' && m.classification !== 'B (Slow Moving)') return false;
      if (filterClass === 'X' && m.classification !== 'X (Obsolete)') return false;

      // Text search
      if (rawTerms.length > 0) {
        const blob = [
          m.id,
          m.sapCode,
          m.name,
          m.description,
          m.manufacturer,
          m.partNumber,
          m.category
        ].filter(Boolean).map(v => String(v).toLowerCase()).join(' ');

        if (!rawTerms.every(term => blob.includes(term))) {
          return false;
        }
      }

      return true;
    });
  }, [allDeadstockCandidates, filterClass, debouncedSearch]);

  // Reset page when filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [filterClass, debouncedSearch, pageSize]);

  // Auto-select first item if current selected is not in filtered list
  useEffect(() => {
    if (filteredCandidates.length > 0) {
      const exists = filteredCandidates.some(m => m.id === selectedMatId);
      if (!exists) {
        setSelectedMatId(filteredCandidates[0].id);
      }
    }
  }, [filteredCandidates, selectedMatId]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(filteredCandidates.length / pageSize));
  const paginatedCandidates = useMemo(() => {
    if (pageSize >= 99999) return filteredCandidates;
    const start = (currentPage - 1) * pageSize;
    return filteredCandidates.slice(start, start + pageSize);
  }, [filteredCandidates, currentPage, pageSize]);

  const selectedMat = useMemo(() => {
    return allDeadstockCandidates.find(m => m.id === selectedMatId);
  }, [allDeadstockCandidates, selectedMatId]);

  // Stats aggregate
  const totalDeadVal = useMemo(() => {
    return allDeadstockCandidates.reduce((sum, item) => {
      const qty = (item.stocks || []).reduce((acc, curr) => acc + (curr.onHand || 0), 0);
      const price = item.stocks?.[0]?.unitPrice || 0;
      return sum + (qty * price);
    }, 0);
  }, [allDeadstockCandidates]);

  const carryingCostBurden = totalDeadVal * 0.20; // 20% annual SCM carrying rate

  const handleExecuteDisposition = async (actionType: 'SCRAP' | 'TRANSFER_SELL') => {
    if (!selectedMat) return;
    setBusyAction(actionType);
    setConfirmedAction(null);

    const qtyTotal = (selectedMat.stocks || []).reduce((acc, s) => acc + (s.onHand || 0), 0);
    const unitPrice = selectedMat.stocks?.[0]?.unitPrice || 0;
    const itemTotalVal = qtyTotal * unitPrice;

    try {
      // Post audit log
      const response = await fetch('/api/audit-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user: userName,
          persona: activePersona,
          action: actionType === 'SCRAP' ? 'DEADSTOCK_INVESTMENT_SCRAPPED' : 'DEADSTOCK_INTERNAL_TRANSFER_INITIATED',
          module: 'Deadstock Intelligence',
          status: 'SUCCESS',
          details: `Authorized disinvestment of ${qtyTotal} units of "${selectedMat.name}" (SAP Code ${selectedMat.sapCode}). Value pool Rp ${itemTotalVal.toLocaleString()}. Memo: Relieved Rp ${(itemTotalVal * 0.20).toFixed(0)} SCM carrying burden.`
        }),
      });
      const data = await response.json();
      if (data.success) {
        setConfirmedAction(actionType);
        onActionLogged(`Successfully approved ${actionType === 'SCRAP' ? 'Scrappage' : 'Transfer'} of material ${selectedMat.sapCode}.`);
        showToast(lang === 'id' ? `Disposisi material ${selectedMat.sapCode} berhasil disetujui!` : `Disposition of ${selectedMat.sapCode} approved!`);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportExcel = () => {
    const exportRows: any[] = [];
    filteredCandidates.forEach(m => {
      (m.stocks || []).forEach(st => {
        exportRows.push({
          'SAP Code': m.sapCode,
          'Material Name': m.name,
          'Classification': m.classification,
          'Manufacturer': m.manufacturer,
          'OEM Part No': m.partNumber,
          'Plant ID': st.plantId,
          'Plant Name': st.plantName,
          'Stock On Hand': st.onHand,
          'Unit Price (Rp)': st.unitPrice,
          'Total Valuation (Rp)': st.onHand * st.unitPrice,
          'Est. Annual Carrying Cost (20%)': Math.round(st.onHand * st.unitPrice * 0.2),
          'Last Movement Date': m.lastUsedDate || 'Active'
        });
      });
    });

    const worksheet = XLSX.utils.json_to_sheet(exportRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Non_Moving_Deadstock');
    XLSX.writeFile(workbook, `Pusri_Non_Moving_Obsolescence_${new Date().toISOString().split('T')[0]}.xlsx`);
    showToast(lang === 'id' ? 'Data berhasil diunduh dalam format Excel (.xlsx)' : 'Data exported to Excel (.xlsx)');
  };

  const handleJumpPage = (e: React.FormEvent) => {
    e.preventDefault();
    const pageNum = parseInt(jumpPageInput, 10);
    if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= totalPages) {
      setCurrentPage(pageNum);
      setJumpPageInput('');
    }
  };

  const getPaginationRange = () => {
    const delta = 2;
    const range: (number | string)[] = [];
    for (let i = Math.max(2, currentPage - delta); i <= Math.min(totalPages - 1, currentPage + delta); i++) {
      range.push(i);
    }
    if (currentPage - delta > 2) {
      range.unshift('...');
    }
    if (currentPage + delta < totalPages - 1) {
      range.push('...');
    }
    range.unshift(1);
    if (totalPages > 1) {
      range.push(totalPages);
    }
    return range;
  };

  return (
    <div className="space-y-5">
      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-[#102a43] text-white px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 text-xs font-semibold border border-blue-400/30 animate-in slide-in-from-top-3 duration-200">
          <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-800 tracking-tight">{t.dsTitle}</h2>
            <span className="px-2 py-0.5 bg-amber-100 text-amber-800 font-mono font-bold text-[10px] rounded-full">
              {allDeadstockCandidates.length.toLocaleString()} SKU Teridentifikasi
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">{t.dsSub}</p>
        </div>

        <button
          type="button"
          onClick={handleExportExcel}
          className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-lg text-xs font-bold flex items-center gap-2 shadow-2xs cursor-pointer transition-all hover:border-slate-300 self-start md:self-auto"
        >
          <Download size={14} className="text-emerald-600" />
          <span>{lang === 'id' ? 'Ekspor Non-Moving (.xlsx)' : 'Export Non-Moving (.xlsx)'}</span>
        </button>
      </div>

      {/* Aggregate stats widgets header */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-100 text-amber-600 text-xl shadow-2xs">
            💸
          </div>
          <div>
            <span className="text-[10px] uppercase font-mono text-slate-400 block tracking-wider font-bold">
              {t.kpiDeadstock} (Nilai Aset)
            </span>
            <span className="text-xl font-bold font-sans text-slate-900">
              Rp {totalDeadVal.toLocaleString('id-ID')}
            </span>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 text-xl shadow-2xs">
            ⚖️
          </div>
          <div>
            <span className="text-[10px] uppercase font-mono text-slate-400 block tracking-wider font-bold">
              Beban Biaya Simpan (Carrying Cost 20%/th)
            </span>
            <span className="text-xl font-bold font-sans text-rose-600">
              Rp {carryingCostBurden.toLocaleString('id-ID')} <span className="text-[10px] font-normal text-slate-400">/ th</span>
            </span>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 text-xl shadow-2xs">
            🌱
          </div>
          <div>
            <span className="text-[10px] uppercase font-mono text-slate-400 block tracking-wider font-bold">
              {t.dsActiveConsolidatedSavings}
            </span>
            <span className="text-xl font-bold font-sans text-emerald-700">
              {allDeadstockCandidates.length.toLocaleString()} Item Terpapar
            </span>
          </div>
        </div>
      </div>

      {/* Main workspace layout: Table list on left (2 cols), Details on right (1 col) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Candidates Table List */}
        <div className="lg:col-span-2 space-y-3">
          {/* Controls bar: Classification tabs, Search, and 25 baris dropdown */}
          <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {/* Classification filter tabs */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => setFilterClass('ALL')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                    filterClass === 'ALL'
                      ? 'bg-[#102a43] text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Semua ({allDeadstockCandidates.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterClass('C')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                    filterClass === 'C'
                      ? 'bg-amber-600 text-white shadow-2xs'
                      : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
                  }`}
                >
                  C (Non Moving)
                </button>
                <button
                  type="button"
                  onClick={() => setFilterClass('B')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                    filterClass === 'B'
                      ? 'bg-blue-600 text-white shadow-2xs'
                      : 'bg-blue-50 text-blue-800 hover:bg-blue-100 border border-blue-200'
                  }`}
                >
                  B (Slow Moving)
                </button>
                <button
                  type="button"
                  onClick={() => setFilterClass('X')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                    filterClass === 'X'
                      ? 'bg-rose-600 text-white shadow-2xs'
                      : 'bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200'
                  }`}
                >
                  X (Obsolete)
                </button>
              </div>

              {/* USER REQUEST: Showing 25 baris Dropdown */}
              <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200 self-end sm:self-auto">
                <span className="text-xs font-semibold text-slate-600 whitespace-nowrap">
                  {lang === 'id' ? 'Tampilkan:' : 'Show:'}
                </span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="bg-white border border-slate-300 rounded-md px-2 py-1 text-xs font-bold text-slate-800 focus:outline-none focus:border-blue-500 cursor-pointer shadow-2xs"
                >
                  <option value={10}>{lang === 'id' ? '10 baris' : '10 rows'}</option>
                  <option value={25}>{lang === 'id' ? '25 baris' : '25 rows'}</option>
                  <option value={50}>{lang === 'id' ? '50 baris' : '50 rows'}</option>
                  <option value={100}>{lang === 'id' ? '100 baris' : '100 rows'}</option>
                  <option value={250}>{lang === 'id' ? '250 baris' : '250 rows'}</option>
                  <option value={99999}>{lang === 'id' ? 'Semua baris' : 'All'}</option>
                </select>
              </div>
            </div>

            {/* Search Input */}
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                <Search size={15} />
              </span>
              <input
                type="text"
                placeholder={lang === 'id' ? 'Cari material non-moving, kode SAP, pabrikan, part no...' : 'Search non-moving materials, SAP code, manufacturer...'}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white text-xs text-slate-800 pl-9 pr-8 py-2 rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-2xs"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
                  title="Hapus"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          {/* Table Container */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-[#102a43] text-white text-[11px] uppercase tracking-wider font-semibold font-mono border-b border-[#243b53]">
                  <tr>
                    <th className="py-3 px-3 w-10 text-center text-slate-300">No.</th>
                    <th className="py-3 px-3">Kode SAP</th>
                    <th className="py-3 px-3">Deskripsi Material</th>
                    <th className="py-3 px-3 text-center">Klasifikasi</th>
                    <th className="py-3 px-3 text-center">Tgl Terakhir</th>
                    <th className="py-3 px-3 text-right">Stok Qty</th>
                    <th className="py-3 px-3 text-right">Nilai Aset</th>
                    <th className="py-3 px-3 text-right">Biaya Simpan/Th</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-150 text-xs text-slate-700">
                  {filteredCandidates.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-12 text-slate-400 font-mono">
                        <div className="space-y-1">
                          <p className="font-bold text-slate-600">Tidak ada material yang sesuai kriteria.</p>
                          <p className="text-xs text-slate-400">Silakan ubah filter kategori atau kata kunci pencarian.</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    paginatedCandidates.map((item, idx) => {
                      const itemQty = (item.stocks || []).reduce((sum, s) => sum + (s.onHand || 0), 0);
                      const price = item.stocks?.[0]?.unitPrice || 0;
                      const itemValue = itemQty * price;
                      const carrying = itemValue * 0.20;
                      const curSel = item.id === selectedMatId;
                      const rowNumber = (currentPage - 1) * pageSize + idx + 1;

                      return (
                        <tr
                          key={`ds-candidate-${item.id || item.sapCode}-${idx}`}
                          onClick={() => {
                            setSelectedMatId(item.id);
                            setConfirmedAction(null);
                          }}
                          className={`hover:bg-blue-50/50 cursor-pointer transition-colors ${
                            curSel 
                              ? 'bg-blue-50/80 border-l-4 border-l-amber-500 font-semibold' 
                              : idx % 2 === 0
                              ? 'bg-white'
                              : 'bg-slate-50/40'
                          }`}
                        >
                          {/* Row Number */}
                          <td className="py-2.5 px-3 text-center font-mono text-slate-400 text-[11px]">
                            {rowNumber}
                          </td>

                          {/* SAP Code */}
                          <td className="py-2.5 px-3 font-mono font-bold text-blue-700">
                            {item.sapCode}
                          </td>

                          {/* Name & Manufacturer */}
                          <td className="py-2.5 px-3 max-w-[200px]">
                            <span className="text-slate-800 font-bold block truncate" title={item.name}>
                              {item.name}
                            </span>
                            <span className="text-[10px] text-slate-450 block truncate">
                              {item.manufacturer} {item.partNumber ? `• ${item.partNumber}` : ''}
                            </span>
                          </td>

                          {/* Classification badge */}
                          <td className="py-2.5 px-3 text-center">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                              item.classification === 'X (Obsolete)' 
                                ? 'text-rose-700 bg-rose-50 border-rose-200' 
                                : item.classification === 'C (Non Moving)' 
                                ? 'text-amber-800 bg-amber-50 border-amber-200' 
                                : 'text-blue-700 bg-blue-50 border-blue-200'
                            }`}>
                              {item.classification}
                            </span>
                          </td>

                          {/* Last Used Date */}
                          <td className="py-2.5 px-3 text-center font-mono text-[11px] text-slate-500">
                            {item.lastUsedDate || 'Active'}
                          </td>

                          {/* Quantity */}
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-800">
                            {itemQty.toLocaleString()} {item.uom}
                          </td>

                          {/* Valuation */}
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-amber-700">
                            Rp {itemValue.toLocaleString('id-ID')}
                          </td>

                          {/* Carrying cost */}
                          <td className="py-2.5 px-3 text-right font-mono text-rose-600 text-[11px]">
                            Rp {Math.round(carrying).toLocaleString('id-ID')}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Bottom Pagination Bar */}
            {filteredCandidates.length > 0 && (
              <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
                {/* Info Text */}
                <div className="font-mono">
                  <span>{lang === 'id' ? 'Menampilkan' : 'Showing'} </span>
                  <span className="font-bold text-slate-900">
                    {pageSize >= 99999 ? 1 : (currentPage - 1) * pageSize + 1}
                  </span>
                  <span> - </span>
                  <span className="font-bold text-slate-900">
                    {pageSize >= 99999 ? filteredCandidates.length : Math.min(currentPage * pageSize, filteredCandidates.length)}
                  </span>
                  <span> {lang === 'id' ? 'dari' : 'of'} </span>
                  <span className="font-bold text-blue-700">{filteredCandidates.length.toLocaleString()}</span>
                  <span> {lang === 'id' ? 'baris' : 'rows'}</span>
                </div>

                {/* Navigation controls */}
                <div className="flex items-center gap-3">
                  {/* Quick Jump */}
                  <form onSubmit={handleJumpPage} className="flex items-center gap-1.5 font-mono">
                    <span className="text-slate-500 text-[11px]">{lang === 'id' ? 'Lompat:' : 'Jump:'}</span>
                    <input
                      type="number"
                      min={1}
                      max={totalPages}
                      placeholder={String(currentPage)}
                      value={jumpPageInput}
                      onChange={(e) => setJumpPageInput(e.target.value)}
                      className="w-12 bg-white border border-slate-300 rounded px-1.5 py-0.5 text-xs text-center font-bold text-slate-800 focus:outline-none focus:border-blue-500"
                    />
                    <button
                      type="submit"
                      className="px-2 py-0.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded text-xs font-bold cursor-pointer"
                    >
                      OK
                    </button>
                  </form>

                  {/* Buttons */}
                  {totalPages > 1 && pageSize < 99999 && (
                    <div className="flex items-center gap-1 font-mono">
                      <button
                        type="button"
                        disabled={currentPage <= 1}
                        onClick={() => setCurrentPage(1)}
                        className="p-1 bg-white border border-slate-300 rounded text-xs disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-100 cursor-pointer shadow-2xs"
                        title="Pertama"
                      >
                        <ChevronsLeft size={13} />
                      </button>

                      <button
                        type="button"
                        disabled={currentPage <= 1}
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        className="p-1 bg-white border border-slate-300 rounded text-xs disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-100 cursor-pointer shadow-2xs"
                        title="Sebelumnya"
                      >
                        <ChevronLeft size={13} />
                      </button>

                      <span className="px-2 font-bold text-slate-700 text-xs">
                        {currentPage} / {totalPages}
                      </span>

                      <button
                        type="button"
                        disabled={currentPage >= totalPages}
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        className="p-1 bg-white border border-slate-300 rounded text-xs disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-100 cursor-pointer shadow-2xs"
                        title="Selanjutnya"
                      >
                        <ChevronRight size={13} />
                      </button>

                      <button
                        type="button"
                        disabled={currentPage >= totalPages}
                        onClick={() => setCurrentPage(totalPages)}
                        className="p-1 bg-white border border-slate-300 rounded text-xs disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-100 cursor-pointer shadow-2xs"
                        title="Terakhir"
                      >
                        <ChevronsRight size={13} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Action Panel for selected material */}
        <div className="space-y-4">
          {selectedMat ? (
            <div className="p-5 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-4">
              <div className="border-b border-slate-150 pb-3">
                <span className="text-[10px] font-mono text-slate-400 block uppercase tracking-wider font-bold">
                  Material Terpilih
                </span>
                <h3 className="text-sm font-bold text-slate-900 mt-0.5 leading-snug">
                  {selectedMat.name}
                </h3>
                <span className="text-xs font-mono font-bold text-blue-700 block mt-1">
                  {selectedMat.sapCode}
                </span>
              </div>

              {/* Stats Box */}
              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3.5 rounded-xl font-mono border border-slate-200/80">
                <div>
                  <span className="text-slate-400 block text-[10px]">Total Stok</span>
                  <span className="text-slate-900 font-bold text-sm">
                    {(selectedMat.stocks || []).reduce((s, acc) => s + (acc.onHand || 0), 0)} {selectedMat.uom}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Harga Satuan</span>
                  <span className="text-slate-900 font-bold">
                    Rp {(selectedMat.stocks?.[0]?.unitPrice || 0).toLocaleString('id-ID')}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">{t.dsEstimatedCarryingCost}</span>
                  <span className="text-rose-600 font-bold">
                    Rp {Math.round(((selectedMat.stocks || []).reduce((s, acc) => s + (acc.onHand || 0), 0) * (selectedMat.stocks?.[0]?.unitPrice || 0)) * 0.20).toLocaleString('id-ID')}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Status Kritis</span>
                  <span className={selectedMat.criticalSpare ? 'text-rose-600 font-bold' : 'text-slate-600'}>
                    {selectedMat.criticalSpare ? 'KRITIS (SCP)' : 'STANDAR'}
                  </span>
                </div>
              </div>

              {/* Explanation Note */}
              <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 flex gap-2.5 text-xs text-amber-900 leading-relaxed font-sans">
                <AlertCircle size={16} className="shrink-0 mt-0.5 text-amber-600" />
                <div>
                  {selectedMat.classification === 'X (Obsolete)' ? (
                    <span><strong>Aturan Obsolescence:</strong> Suku cadang ini untuk peralatan/mesin yang telah di-decommission dari pabrik. Mempertahankan stok fisik menambah beban simpan SCM tanpa proyeksi pemakaian.</span>
                  ) : (
                    <span><strong>Aturan Non Moving / Deadstock:</strong> Barang telah mengendap di register SAP MM selama lebih dari 24 bulan tanpa transaksi in/out. Disarankan untuk transfer internal atau pelepasan aset.</span>
                  )}
                </div>
              </div>

              {/* Disposition Action Buttons */}
              <div className="space-y-3 pt-3 border-t border-slate-150">
                <span className="text-[10px] uppercase font-mono text-slate-400 block tracking-widest font-bold">
                  {t.dsDispositionAction}
                </span>
                
                {confirmedAction ? (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2 justify-center">
                    <Check size={16} className="text-emerald-600" />
                    <span>Aksi Berhasil Dijalankan! Pelepasan aset MRO telah diotorisasi.</span>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => handleExecuteDisposition('SCRAP')}
                      disabled={busyAction !== null}
                      className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs py-2.5 rounded-lg cursor-pointer transition-all flex items-center justify-center gap-2 shadow-2xs disabled:opacity-50 active:scale-[0.99]"
                    >
                      <Trash size={14} />
                      <span>{t.dsActionScrap}</span>
                    </button>
                    
                    <button
                      type="button"
                      onClick={() => handleExecuteDisposition('TRANSFER_SELL')}
                      disabled={busyAction !== null}
                      className="w-full bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold text-xs py-2.5 rounded-lg cursor-pointer transition-all flex items-center justify-center gap-2 shadow-2xs disabled:opacity-50 active:scale-[0.99]"
                    >
                      <Share2 size={14} className="text-blue-600" />
                      <span>{t.dsActionSell}</span>
                    </button>
                  </div>
                )}
                <p className="text-[10px] text-slate-400 text-center font-mono">
                  Otorisasi membutuhkan persetujuan Manajemen / Pengendali Inventaris.
                </p>
              </div>

            </div>
          ) : (
            <div className="p-10 rounded-xl border border-slate-200 bg-white text-center text-slate-400 font-mono text-xs">
              Pilih material penuaan untuk mengevaluasi pelepasan aset.
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
