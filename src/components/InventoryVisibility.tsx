/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import * as XLSX from 'xlsx';
import { i18n } from '../locales';
import { Material, Language, UserPersona } from '../types';
import {
  Search,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  MapPin,
  Info,
  Download,
  RotateCcw,
  ExternalLink,
  Table,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  X,
  HardDrive,
  Upload,
  CheckSquare,
  Square,
  Copy,
  SlidersHorizontal,
  Inbox,
  Sparkles,
  Layers,
  ArrowUpDown,
  Check,
  Package,
  Building2,
  Boxes,
  Eye,
  Plus,
  ArrowRight
} from 'lucide-react';
import { PLANTS } from '../mockData';
import { getAccessToken, googleSignIn } from '../lib/firebaseAuth';
import { exportMaterialsToGoogleSheet } from '../lib/googleSheetsService';

interface VisibilityProps {
  materials: Material[];
  lang: Language;
  searchQuery?: string;
  onSearchQueryChange?: (q: string) => void;
  onOpenGoogleDrive?: () => void;
  onOpenUploadDatabase?: () => void;
  onRefresh?: () => void;
  activePersona?: UserPersona;
  userName?: string;
}

interface EvaluationItem {
  id: string;
  material: Material;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  note: string;
  submittedAt: string;
}

export function InventoryVisibility({
  materials,
  lang,
  searchQuery = '',
  onSearchQueryChange,
  onOpenGoogleDrive,
  onOpenUploadDatabase,
  onRefresh,
  activePersona,
  userName,
}: VisibilityProps) {
  const t = i18n[lang];

  // Active top tab (matches user reference: Master Katalog, Evaluasi Masuk [0], Material Kritis, Deadstock)
  const [activeTab, setActiveTab] = useState<'master' | 'evaluasi' | 'kritis' | 'deadstock'>('master');

  // Search and Filter states
  const [search, setSearch] = useState(searchQuery);
  const [debouncedSearch, setDebouncedSearch] = useState(searchQuery);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 180);
    return () => clearTimeout(handler);
  }, [search]);
  const [selectedPlant, setSelectedPlant] = useState('ALL');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedClass, setSelectedClass] = useState('ALL');
  const [stockAvailabilityFilter, setStockAvailabilityFilter] = useState<'ALL' | 'IN_STOCK' | 'CRITICAL' | 'HAS_PO'>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [resetting, setResetting] = useState(false);

  // Row selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBatchActionMenu, setShowBatchActionMenu] = useState(false);

  // Evaluation Queue Items
  const [evaluationItems, setEvaluationItems] = useState<EvaluationItem[]>([]);

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // Pagination for high performance (Default 25 per page as explicitly requested)
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(25);
  const [jumpPageInput, setJumpPageInput] = useState('');

  // Sync with parent search query if provided
  useEffect(() => {
    if (searchQuery !== undefined && searchQuery !== search) {
      setSearch(searchQuery);
    }
  }, [searchQuery]);

  const handleSearchChange = (val: string) => {
    setSearch(val);
    if (onSearchQueryChange) {
      onSearchQueryChange(val);
    }
  };

  // Google Sheets Export States
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportingToGoogle, setExportingToGoogle] = useState(false);
  const [exportedSheetUrl, setExportedSheetUrl] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  // Unique categories
  const categories = useMemo(() => {
    return ['ALL', ...Array.from(new Set(materials.map(m => m.category || 'General').filter(Boolean)))];
  }, [materials]);

  const classifications = ['ALL', 'A (Fast Moving)', 'B (Slow Moving)', 'C (Non Moving)', 'D (SCP)', 'E (New Item)', 'X (Obsolete)'];

  // Counts for tabs
  const criticalCount = useMemo(() => {
    return materials.filter(m => m.criticalSpare || m.classification === 'D (SCP)').length;
  }, [materials]);

  const deadstockCount = useMemo(() => {
    return materials.filter(m => m.classification === 'B (Slow Moving)' || m.classification === 'C (Non Moving)' || m.classification === 'X (Obsolete)').length;
  }, [materials]);

  // Robust multi-word search filter (debounced for ultra-smooth typing across 33,260 items)
  const filtered = useMemo(() => {
    const rawTerms = (debouncedSearch || '').trim().toLowerCase().split(/\s+/).filter(Boolean);

    return (materials || []).filter(m => {
      if (!m) return false;

      // Filter by top tab
      if (activeTab === 'kritis') {
        if (!m.criticalSpare && m.classification !== 'D (SCP)') return false;
      } else if (activeTab === 'deadstock') {
        if (m.classification !== 'B (Slow Moving)' && m.classification !== 'C (Non Moving)' && m.classification !== 'X (Obsolete)') return false;
      }

      // Safe multi-field search target string
      const searchBlob = [
        m.id,
        m.sapCode,
        m.name,
        m.description,
        m.manufacturer,
        m.partNumber,
        m.category,
        m.classification,
        m.uom,
        ...(Array.isArray(m.stocks) ? m.stocks.map(st => `${st.plantId || ''} ${st.plantName || ''} ${st.location || ''}`) : [])
      ]
        .filter(Boolean)
        .map(v => String(v).toLowerCase())
        .join(' ');

      const matchesSearch = rawTerms.length === 0 || rawTerms.every(term => searchBlob.includes(term));
      const matchesCategory = selectedCategory === 'ALL' || m.category === selectedCategory;
      const matchesClass = selectedClass === 'ALL' || m.classification === selectedClass;

      // Filter by plant
      let matchesPlant = true;
      if (selectedPlant !== 'ALL') {
        matchesPlant = Array.isArray(m.stocks) && m.stocks.some(st => st.plantId === selectedPlant && ((st.onHand || 0) > 0 || (st.openPO || 0) > 0));
      }

      // Filter by stock availability
      let matchesStockAvailability = true;
      if (stockAvailabilityFilter !== 'ALL') {
        const totalOnHand = (m.stocks || []).reduce((acc, s) => acc + (s.onHand || 0), 0);
        const totalOpenPO = (m.stocks || []).reduce((acc, s) => acc + (s.openPO || 0), 0);
        if (stockAvailabilityFilter === 'IN_STOCK') {
          matchesStockAvailability = totalOnHand > 0;
        } else if (stockAvailabilityFilter === 'CRITICAL') {
          matchesStockAvailability = totalOnHand === 0 || m.criticalSpare;
        } else if (stockAvailabilityFilter === 'HAS_PO') {
          matchesStockAvailability = totalOpenPO > 0;
        }
      }

      return matchesSearch && matchesCategory && matchesClass && matchesPlant && matchesStockAvailability;
    });
  }, [materials, debouncedSearch, selectedCategory, selectedClass, selectedPlant, stockAvailabilityFilter, activeTab]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, selectedCategory, selectedClass, selectedPlant, stockAvailabilityFilter, activeTab]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  
  const paginatedMaterials = useMemo(() => {
    if (pageSize >= 99999) return filtered;
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  // Select / Deselect handlers
  const isAllCurrentPageSelected = useMemo(() => {
    if (paginatedMaterials.length === 0) return false;
    return paginatedMaterials.every(item => selectedIds.has(item.id || item.sapCode));
  }, [paginatedMaterials, selectedIds]);

  const handleToggleSelectAll = () => {
    const next = new Set(selectedIds);
    if (isAllCurrentPageSelected) {
      paginatedMaterials.forEach(item => next.delete(item.id || item.sapCode));
    } else {
      paginatedMaterials.forEach(item => next.add(item.id || item.sapCode));
    }
    setSelectedIds(next);
  };

  const handleToggleSelectRow = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = new Set(selectedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedIds(next);
  };

  // Batch actions
  const handleSendSelectedToEvaluation = () => {
    if (selectedIds.size === 0) {
      showToast(lang === 'id' ? 'Pilih minimal satu material terlebih dahulu.' : 'Please select at least one material.');
      return;
    }

    const itemsToAdd = materials.filter(m => selectedIds.has(m.id || m.sapCode));
    const newEvals: EvaluationItem[] = itemsToAdd.map(mat => ({
      id: `eval-${mat.id}-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      material: mat,
      status: 'PENDING',
      note: 'Ditambahkan dari Penjelajah Katalog untuk evaluasi substitusi/transfer',
      submittedAt: new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
    }));

    setEvaluationItems(prev => [...newEvals, ...prev.filter(p => !selectedIds.has(p.material.id || p.material.sapCode))]);
    setSelectedIds(new Set());
    setShowBatchActionMenu(false);
    showToast(lang === 'id' ? `${itemsToAdd.length} item dimasukkan ke Evaluasi Masuk.` : `${itemsToAdd.length} items moved to Evaluation Queue.`);
  };

  const handleCopySelectedSapCodes = () => {
    if (selectedIds.size === 0) {
      showToast(lang === 'id' ? 'Pilih material terlebih dahulu.' : 'Select materials first.');
      return;
    }
    const codes = Array.from(selectedIds).join(', ');
    navigator.clipboard.writeText(codes);
    showToast(lang === 'id' ? `${selectedIds.size} Kode SAP disalin ke papan klip!` : `${selectedIds.size} SAP Codes copied to clipboard!`);
    setShowBatchActionMenu(false);
  };

  const handleCopySingleCode = (code: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(code);
    showToast(lang === 'id' ? `Kode SAP ${code} berhasil disalin!` : `SAP Code ${code} copied!`);
  };

  const handleResetFilters = () => {
    setSearch('');
    if (onSearchQueryChange) onSearchQueryChange('');
    setSelectedPlant('ALL');
    setSelectedCategory('ALL');
    setSelectedClass('ALL');
    setStockAvailabilityFilter('ALL');
    setCurrentPage(1);
    showToast(lang === 'id' ? 'Filter pencarian telah direset.' : 'Filters have been reset.');
  };

  // Export handlers
  const handleExportExcel = () => {
    const targetMaterials = selectedIds.size > 0 
      ? materials.filter(m => selectedIds.has(m.id || m.sapCode))
      : filtered;

    const exportRows: any[] = [];
    targetMaterials.forEach(m => {
      (m.stocks || []).forEach(st => {
        exportRows.push({
          'Kode SAP': m.sapCode,
          'Deskripsi Material': m.name,
          'Kategori': m.category,
          'Pabrikan': m.manufacturer,
          'Nomor Part OEM': m.partNumber,
          'Satuan (UOM)': m.uom,
          'Plant ID': st.plantId,
          'Nama Plant': st.plantName,
          'Lokasi Rak / Bin': st.location,
          'Stok Tersedia (On Hand)': st.onHand,
          'Stok Diblokir': st.blocked,
          'Dalam Transit': st.inTransit,
          'Open PO': st.openPO,
          'Dipesan (Reserved)': st.reserved,
          'Harga Satuan (Rp)': st.unitPrice,
          'Total Nilai (Rp)': st.onHand * st.unitPrice,
          'Klasifikasi ABC': m.classification,
          'Spare Part Kritis': m.criticalSpare ? 'YA' : 'TIDAK',
        });
      });
    });

    const worksheet = XLSX.utils.json_to_sheet(exportRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Katalog_Pusri_MRO');
    XLSX.writeFile(workbook, `Pusri_Global_Catalog_${new Date().toISOString().split('T')[0]}.xlsx`);
    showToast(lang === 'id' ? 'Katalog berhasil diunduh dalam format Excel (.xlsx)' : 'Catalog successfully downloaded as Excel (.xlsx)');
  };

  const handleStartGoogleSheetsExport = async () => {
    setExportError(null);
    setExportedSheetUrl(null);
    setShowExportModal(true);
  };

  const handleConfirmGoogleSheetsExport = async () => {
    setExportingToGoogle(true);
    setExportError(null);

    try {
      let token = getAccessToken();
      if (!token) {
        const signResult = await googleSignIn();
        if (!signResult?.accessToken) {
          throw new Error('Google Sign In diperlukan untuk mengekspor ke Google Drive.');
        }
        token = signResult.accessToken;
      }

      const timestamp = new Date().toISOString().split('T')[0];
      const title = `Pusri MRO Catalog Export - ${timestamp}`;
      const result = await exportMaterialsToGoogleSheet(token, title, filtered);

      setExportedSheetUrl(result.spreadsheetUrl);
    } catch (err: any) {
      console.error('Google Sheets export error:', err);
      setExportError(err.message || 'Gagal mengekspor spreadsheet ke Google Drive.');
    } finally {
      setExportingToGoogle(false);
    }
  };

  const handleResetBenchmark = async () => {
    if (!confirm(lang === 'id' ? 'Kembalikan data ke benchmark standar awal Pusri?' : 'Reset database back to benchmark dataset?')) return;
    setResetting(true);
    try {
      await fetch('/api/materials/reset-default', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ operator: userName, persona: activePersona }),
      });
      if (onRefresh) onRefresh();
      showToast(lang === 'id' ? 'Database berhasil dikembalikan ke data benchmark.' : 'Database reset to benchmark.');
    } catch (e) {
      console.error(e);
    } finally {
      setResetting(false);
    }
  };

  const getClassificationStyles = (cls: string) => {
    switch (cls) {
      case 'A (Fast Moving)':
        return 'text-emerald-700 bg-emerald-50 border-emerald-200';
      case 'B (Slow Moving)':
        return 'text-blue-700 bg-blue-50 border-blue-200';
      case 'C (Non Moving)':
        return 'text-amber-800 bg-amber-50 border-amber-200';
      case 'D (SCP)':
        return 'text-purple-700 bg-purple-50 border-purple-200';
      case 'E (New Item)':
        return 'text-teal-700 bg-teal-50 border-teal-200';
      case 'X (Obsolete)':
        return 'text-rose-700 bg-rose-50 border-rose-200';
      default:
        return 'text-slate-600 bg-slate-50 border-slate-200';
    }
  };

  // Pagination navigation helpers
  const handleJumpPage = (e: React.FormEvent) => {
    e.preventDefault();
    const pageNum = parseInt(jumpPageInput, 10);
    if (!isNaN(pageNum) && pageNum >= 1 && pageNum <= totalPages) {
      setCurrentPage(pageNum);
      setJumpPageInput('');
    }
  };

  // Smart page numbers calculation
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
    <div className="space-y-4">
      {/* TOAST FEEDBACK NOTIFICATION */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-[#102a43] text-white px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 text-xs font-semibold border border-blue-400/30 animate-in slide-in-from-top-3 duration-200">
          <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* TOP MODULE HEADER & TAB NAVIGATION (as in user reference) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        {/* Module Title Bar */}
        <div className="px-5 py-3.5 border-b border-slate-150 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-gradient-to-r from-slate-50 via-white to-blue-50/30">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#102a43] text-white flex items-center justify-center shadow-xs">
              <Boxes size={18} className="text-sky-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 tracking-tight">
                  {lang === 'id' ? 'Penjelajah Katalog Global' : 'Global Catalog Explorer'}
                </h2>
                <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-[10px] font-mono font-bold rounded-full">
                  SAP MM Integrated
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-sans">
                {lang === 'id' 
                  ? 'Katalog inventaris & suku cadang lintas 8 pabrik Pupuk Sriwidjaja Palembang' 
                  : 'Cross-plant MRO inventory & spare part database across 8 fertilizer plants'}
              </p>
            </div>
          </div>

          {/* Secondary integrations toolbar */}
          <div className="flex items-center gap-2 flex-wrap">
            {onOpenUploadDatabase && (
              <button
                type="button"
                onClick={onOpenUploadDatabase}
                className="px-2.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-all hover:border-slate-300"
                title="Unggah Database Excel"
              >
                <Upload size={13} className="text-blue-600" />
                <span>{t.importData}</span>
              </button>
            )}

            {onOpenGoogleDrive && (
              <button
                type="button"
                onClick={onOpenGoogleDrive}
                className="px-2.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-all hover:border-slate-300"
                title="Hubungkan Google Drive"
              >
                <HardDrive size={13} className="text-emerald-600" />
                <span>Google Drive</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleStartGoogleSheetsExport}
              className="px-2.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-all hover:border-slate-300"
              title="Ekspor ke Google Sheets"
            >
              <Table size={13} className="text-teal-600" />
              <span>Google Sheets</span>
            </button>

            <button
              type="button"
              onClick={handleResetBenchmark}
              disabled={resetting}
              className="px-2.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-500 hover:text-slate-800 rounded-lg text-xs font-mono flex items-center gap-1 cursor-pointer transition-all hover:border-slate-300"
              title="Reset ke database benchmark default"
            >
              <RotateCcw size={12} className={resetting ? 'animate-spin text-blue-600' : ''} />
              <span className="text-[11px] font-sans">Reset Data</span>
            </button>
          </div>
        </div>

        {/* TAB BAR (Featuring "Evaluasi Masuk [0]" matching user reference image) */}
        <div className="flex items-center px-4 border-b border-slate-200 bg-white gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('master')}
            className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 cursor-pointer transition-all whitespace-nowrap ${
              activeTab === 'master'
                ? 'border-blue-600 text-blue-700 bg-blue-50/40'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            <Package size={14} className={activeTab === 'master' ? 'text-blue-600' : 'text-slate-400'} />
            <span>{lang === 'id' ? 'Master Katalog Material' : 'Master Catalog'}</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
              activeTab === 'master' ? 'bg-blue-600 text-white' : 'bg-slate-150 text-slate-700'
            }`}>
              {materials.length.toLocaleString()}
            </span>
          </button>

          {/* EVALUASI MASUK TAB WITH COUNTER BADGE */}
          <button
            type="button"
            onClick={() => setActiveTab('evaluasi')}
            className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 cursor-pointer transition-all whitespace-nowrap ${
              activeTab === 'evaluasi'
                ? 'border-blue-600 text-blue-700 bg-blue-50/40'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            <Inbox size={14} className={activeTab === 'evaluasi' ? 'text-blue-600' : 'text-slate-400'} />
            <span>{lang === 'id' ? 'Evaluasi Masuk' : 'Evaluation Queue'}</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
              evaluationItems.length > 0 
                ? 'bg-amber-500 text-white' 
                : 'bg-slate-150 text-slate-600'
            }`}>
              [{evaluationItems.length}]
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('kritis')}
            className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 cursor-pointer transition-all whitespace-nowrap ${
              activeTab === 'kritis'
                ? 'border-blue-600 text-blue-700 bg-blue-50/40'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            <AlertCircle size={14} className={activeTab === 'kritis' ? 'text-rose-500' : 'text-slate-400'} />
            <span>{lang === 'id' ? 'Material Kritis (SCP)' : 'Critical Spares'}</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
              activeTab === 'kritis' ? 'bg-rose-600 text-white' : 'bg-slate-150 text-slate-600'
            }`}>
              [{criticalCount}]
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('deadstock')}
            className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 cursor-pointer transition-all whitespace-nowrap ${
              activeTab === 'deadstock'
                ? 'border-blue-600 text-blue-700 bg-blue-50/40'
                : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
            }`}
          >
            <Layers size={14} className={activeTab === 'deadstock' ? 'text-amber-600' : 'text-slate-400'} />
            <span>{lang === 'id' ? 'Slow Moving & Deadstock' : 'Slow Moving'}</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
              activeTab === 'deadstock' ? 'bg-amber-600 text-white' : 'bg-slate-150 text-slate-600'
            }`}>
              [{deadstockCount}]
            </span>
          </button>
        </div>

        {/* EVALUATION QUEUE VIEW (When tab is 'evaluasi') */}
        {activeTab === 'evaluasi' && (
          <div className="p-6 space-y-4 bg-slate-50/60">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 bg-white rounded-xl border border-slate-200">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Inbox size={16} className="text-blue-600" />
                  <span>{lang === 'id' ? 'Antrean Evaluasi Material Masuk' : 'Incoming Material Evaluation Queue'}</span>
                </h3>
                <p className="text-xs text-slate-500">
                  {lang === 'id'
                    ? 'Daftar material yang diajukan untuk verifikasi ketersediaan alternatif, standardisasi katalog, atau transfer antar pabrik Pusri.'
                    : 'Materials submitted for cross-plant transfer review, catalog standardization, or alternative item verification.'}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('master')}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <Plus size={13} />
                  <span>{lang === 'id' ? 'Pilih Dari Katalog' : 'Select from Catalog'}</span>
                </button>
              </div>
            </div>

            {evaluationItems.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-xl border border-dashed border-slate-300 space-y-3">
                <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto">
                  <Inbox size={24} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-800">
                    {lang === 'id' ? 'Tidak Ada Evaluasi Masuk' : 'No Incoming Evaluations'}
                  </h4>
                  <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                    {lang === 'id'
                      ? 'Gunakan centang pada baris Master Katalog lalu klik tombol "Tindakan" > "Kirim ke Evaluasi Masuk" untuk mengevaluasi material tertentu.'
                      : 'Select items in the Master Catalog table and use "Actions" > "Send to Evaluation Queue" to process items.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('master')}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{lang === 'id' ? 'Kembali ke Master Katalog' : 'Back to Master Catalog'}</span>
                  <ArrowRight size={13} />
                </button>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-[#102a43] text-white font-mono text-[11px] uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4">No.</th>
                      <th className="py-3 px-4">Kode SAP</th>
                      <th className="py-3 px-4">Deskripsi Material</th>
                      <th className="py-3 px-4">Pabrikan &amp; Part No</th>
                      <th className="py-3 px-4 text-center">Stok Total</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Catatan Evaluasi</th>
                      <th className="py-3 px-4 text-right">Tindakan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {evaluationItems.map((item, idx) => {
                      const onHandTotal = (item.material.stocks || []).reduce((acc, s) => acc + (s.onHand || 0), 0);
                      return (
                        <tr key={item.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-mono text-slate-500">{idx + 1}</td>
                          <td className="py-3 px-4 font-mono font-bold text-blue-700">{item.material.sapCode}</td>
                          <td className="py-3 px-4 font-semibold text-slate-800">{item.material.name}</td>
                          <td className="py-3 px-4 text-slate-600">{item.material.manufacturer} ({item.material.partNumber || '-'})</td>
                          <td className="py-3 px-4 text-center font-mono font-bold text-emerald-600">{onHandTotal} {item.material.uom}</td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              item.status === 'ACCEPTED' ? 'bg-emerald-100 text-emerald-800' :
                              item.status === 'REJECTED' ? 'bg-rose-100 text-rose-800' :
                              'bg-amber-100 text-amber-800'
                            }`}>
                              {item.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-500 text-[11px]">{item.note}</td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEvaluationItems(prev => prev.map(p => p.id === item.id ? { ...p, status: 'ACCEPTED' } : p));
                                  showToast('Item evaluasi disetujui untuk transfer/pengadaan.');
                                }}
                                className="px-2.5 py-1 bg-sky-500 hover:bg-sky-600 text-white rounded text-[11px] font-bold cursor-pointer transition-all shadow-2xs"
                                title="Terima Evaluasi"
                              >
                                Terima
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEvaluationItems(prev => prev.map(p => p.id === item.id ? { ...p, status: 'REJECTED' } : p));
                                  showToast('Item evaluasi ditolak.');
                                }}
                                className="px-2.5 py-1 bg-rose-500 hover:bg-rose-600 text-white rounded text-[11px] font-bold cursor-pointer transition-all shadow-2xs"
                                title="Tolak Evaluasi"
                              >
                                Tolak
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEvaluationItems(prev => prev.filter(p => p.id !== item.id));
                                  showToast('Item dihapus dari evaluasi.');
                                }}
                                className="p-1 text-slate-400 hover:text-slate-600 rounded cursor-pointer"
                                title="Hapus"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* TOP ACTION TOOLBAR (Matching user's reference with slate, sky-blue, salmon buttons & 25 per page dropdown) */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* PRIMARY ACTION BUTTONS (Slate, Sky Blue, Salmon Pink) */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* BUTTON 1: SLATE / DARK GREY-NAVY: Tindakan / Batch Actions */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowBatchActionMenu(!showBatchActionMenu)}
                className="px-3.5 py-2 bg-[#2d3748] hover:bg-[#1a202c] text-white rounded-lg text-xs font-bold flex items-center gap-2 shadow-2xs cursor-pointer transition-all active:scale-[0.98]"
              >
                <SlidersHorizontal size={14} className="text-slate-300" />
                <span>{lang === 'id' ? 'Tindakan' : 'Actions'}</span>
                {selectedIds.size > 0 && (
                  <span className="px-1.5 py-0.2 bg-blue-500 text-white text-[10px] rounded-full font-mono font-bold">
                    {selectedIds.size}
                  </span>
                )}
                <ChevronDown size={14} className="text-slate-400" />
              </button>

              {/* Batch Action Dropdown Menu */}
              {showBatchActionMenu && (
                <>
                  <div 
                    className="fixed inset-0 z-20" 
                    onClick={() => setShowBatchActionMenu(false)} 
                  />
                  <div className="absolute left-0 mt-1.5 w-60 bg-white rounded-xl shadow-xl border border-slate-200 z-30 py-1.5 text-xs text-slate-700 animate-in fade-in-50 zoom-in-95 duration-150">
                    <div className="px-3 py-1.5 border-b border-slate-100 text-[10px] font-mono text-slate-400 uppercase tracking-wider font-bold">
                      {lang === 'id' ? `Tindakan (${selectedIds.size} dipilih)` : `Actions (${selectedIds.size} selected)`}
                    </div>

                    <button
                      type="button"
                      onClick={handleSendSelectedToEvaluation}
                      className="w-full text-left px-3.5 py-2 hover:bg-slate-100 flex items-center gap-2 text-slate-800 cursor-pointer"
                    >
                      <Inbox size={14} className="text-amber-600" />
                      <span>{lang === 'id' ? 'Kirim ke Evaluasi Masuk' : 'Send to Evaluation Queue'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCopySelectedSapCodes}
                      className="w-full text-left px-3.5 py-2 hover:bg-slate-100 flex items-center gap-2 text-slate-800 cursor-pointer"
                    >
                      <Copy size={14} className="text-blue-600" />
                      <span>{lang === 'id' ? 'Salin Kode SAP Terpilih' : 'Copy Selected SAP Codes'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        handleExportExcel();
                        setShowBatchActionMenu(false);
                      }}
                      className="w-full text-left px-3.5 py-2 hover:bg-slate-100 flex items-center gap-2 text-slate-800 cursor-pointer"
                    >
                      <Download size={14} className="text-emerald-600" />
                      <span>{lang === 'id' ? 'Ekspor Terpilih ke Excel' : 'Export Selected to Excel'}</span>
                    </button>

                    {selectedIds.size > 0 && (
                      <div className="border-t border-slate-100 mt-1 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedIds(new Set());
                            setShowBatchActionMenu(false);
                          }}
                          className="w-full text-left px-3.5 py-1.5 hover:bg-rose-50 text-rose-600 flex items-center gap-2 cursor-pointer font-medium"
                        >
                          <X size={14} />
                          <span>{lang === 'id' ? 'Kosongkan Pilihan' : 'Clear Selection'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* BUTTON 2: SKY BLUE: Terima / Unduh Excel (.xlsx) */}
            <button
              type="button"
              onClick={handleExportExcel}
              className="px-3.5 py-2 bg-[#0284c7] hover:bg-[#0369a1] text-white rounded-lg text-xs font-bold flex items-center gap-2 shadow-2xs cursor-pointer transition-all active:scale-[0.98]"
              title="Unduh data katalog dalam format Excel (.xlsx)"
            >
              <Download size={14} />
              <span>{lang === 'id' ? 'Terima / Unduh Excel' : 'Accept / Download Excel'}</span>
            </button>

            {/* BUTTON 3: SALMON / CORAL PINK: Reset / Batal Filter */}
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-3.5 py-2 bg-[#f43f5e] hover:bg-[#e11d48] text-white rounded-lg text-xs font-bold flex items-center gap-2 shadow-2xs cursor-pointer transition-all active:scale-[0.98]"
              title="Reset semua filter pencarian dan pilihan"
            >
              <RotateCcw size={14} />
              <span>{lang === 'id' ? 'Batal / Reset Filter' : 'Reset Filters'}</span>
            </button>
          </div>

          {/* RIGHT CONTROLS: PER PAGE SELECTOR (DEFAULT 25) & QUICK JUMP */}
          <div className="flex items-center gap-3 self-end lg:self-center">
            {/* User Request: Menampilkan 25 per page */}
            <div className="flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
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

            {/* Selection info badge if any selected */}
            {selectedIds.size > 0 && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-800 font-semibold">
                <span>{selectedIds.size} {lang === 'id' ? 'dipilih' : 'selected'}</span>
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  className="p-0.5 text-blue-600 hover:text-blue-900 rounded cursor-pointer"
                  title="Hapus pilihan"
                >
                  <X size={12} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* SEARCH BAR & FILTER ROW */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-slate-100">
          {/* Search Input (Takes 5 cols on md) */}
          <div className="md:col-span-5 relative">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
              <Search size={15} />
            </span>
            <input
              type="text"
              placeholder={lang === 'id' ? 'Cari nama material, kode SAP, part OEM, merk...' : 'Search material description, SAP code, OEM part...'}
              value={search}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 focus:border-blue-500 focus:bg-white text-xs text-slate-800 pl-9 pr-8 py-2.5 rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-2xs font-sans"
            />
            {search && (
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
                title="Hapus pencarian"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {/* Plant Filter */}
          <div className="md:col-span-2">
            <select
              value={selectedPlant}
              onChange={(e) => setSelectedPlant(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 focus:border-blue-500 text-xs text-slate-800 px-3 py-2.5 rounded-lg focus:outline-none shadow-2xs"
            >
              <option value="ALL">{lang === 'id' ? 'Semua Pabrik' : 'All Plants'}</option>
              {PLANTS.map((p, idx) => (
                <option key={`plant-select-${p.id}-${idx}`} value={p.id}>{p.id} - {p.name}</option>
              ))}
            </select>
          </div>

          {/* Category Filter */}
          <div className="md:col-span-3">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 focus:border-blue-500 text-xs text-slate-800 px-3 py-2.5 rounded-lg focus:outline-none shadow-2xs truncate"
            >
              {categories.map((cat, idx) => (
                <option key={`cat-select-${cat}-${idx}`} value={cat}>
                  {cat === 'ALL' ? (lang === 'id' ? 'Semua Kategori' : 'All Categories') : cat}
                </option>
              ))}
            </select>
          </div>

          {/* Stock Availability Filter */}
          <div className="md:col-span-2">
            <select
              value={stockAvailabilityFilter}
              onChange={(e) => setStockAvailabilityFilter(e.target.value as any)}
              className="w-full bg-slate-50 border border-slate-200 focus:border-blue-500 text-xs text-slate-800 px-3 py-2.5 rounded-lg focus:outline-none shadow-2xs"
            >
              <option value="ALL">{lang === 'id' ? 'Semua Stok' : 'All Stocks'}</option>
              <option value="IN_STOCK">{lang === 'id' ? 'Tersedia (> 0)' : 'In Stock (> 0)'}</option>
              <option value="CRITICAL">{lang === 'id' ? 'Stok 0 / Kritis' : 'Zero / Critical'}</option>
              <option value="HAS_PO">{lang === 'id' ? 'Ada PO Terbuka' : 'With Open PO'}</option>
            </select>
          </div>
        </div>

        {/* Quick Tag Pills */}
        <div className="flex items-center gap-1.5 flex-wrap pt-1 text-[11px]">
          <span className="text-slate-400 font-mono font-semibold uppercase text-[10px] tracking-wider">
            {lang === 'id' ? 'Filter Cepat:' : 'Quick Tags:'}
          </span>
          {['BEARING', 'VALVE', 'GASKET', 'PUMP', 'SEAL', 'FILTER', 'IMPELLER', 'TRANSMITTER', 'O-RING'].map((keyword) => {
            const isSelected = search.toUpperCase().includes(keyword);
            return (
              <button
                key={keyword}
                type="button"
                onClick={() => handleSearchChange(isSelected ? '' : keyword)}
                className={`px-2 py-0.5 rounded text-[10px] font-mono transition-all cursor-pointer border ${
                  isSelected
                    ? 'bg-[#102a43] text-white border-[#102a43] font-bold shadow-2xs'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-600 border-slate-200'
                }`}
              >
                {keyword}
              </button>
            );
          })}
        </div>
      </div>

      {/* RESULTS SUMMARY BAR */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 px-1 text-xs text-slate-600">
        <div className="font-mono flex items-center gap-2">
          <span>{lang === 'id' ? 'Menampilkan' : 'Showing'}</span>
          <span className="font-bold text-blue-700">
            {filtered.length > 0 ? (currentPage - 1) * pageSize + 1 : 0} - {Math.min(currentPage * pageSize, filtered.length)}
          </span>
          <span>{lang === 'id' ? 'dari' : 'of'}</span>
          <span className="font-bold text-slate-900">{filtered.length.toLocaleString()}</span>
          <span>{lang === 'id' ? 'data material' : 'materials'}</span>
          {search && (
            <span className="text-slate-400">
              (filter: <strong className="text-slate-700 font-sans">"{search}"</strong>)
            </span>
          )}
        </div>

        <div className="text-[11px] text-slate-400 font-mono flex items-center gap-2">
          <span>{lang === 'id' ? 'Klik baris untuk melihat rincian stok per pabrik' : 'Click row to view cross-plant stock details'}</span>
        </div>
      </div>

      {/* ENTERPRISE CATALOG DATA TABLE WITH NAVY BLUE HEADER */}
      <div className="rounded-xl border border-slate-250 bg-white overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            {/* AUTHENTIC NAVY BLUE TABLE HEADER */}
            <thead>
              <tr className="bg-[#102a43] text-white text-[11px] uppercase tracking-wider font-semibold font-mono border-b border-[#243b53]">
                {/* Checkbox column */}
                <th className="py-3 px-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={isAllCurrentPageSelected}
                    onChange={handleToggleSelectAll}
                    className="rounded border-slate-400 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    title={isAllCurrentPageSelected ? 'Batal pilih semua di halaman ini' : 'Pilih semua di halaman ini'}
                  />
                </th>
                <th className="py-3 px-3 w-12 text-center text-slate-300">No.</th>
                <th className="py-3 px-4 min-w-[130px]">{t.ivTableSapCode}</th>
                <th className="py-3 px-4 min-w-[280px]">{t.ivTableDescription}</th>
                <th className="py-3 px-4 min-w-[150px]">{t.ivTableManufacturer}</th>
                <th className="py-3 px-4 min-w-[120px]">{t.ivTablePartNo}</th>
                <th className="py-3 px-3 text-center">Satuan</th>
                <th className="py-3 px-4 text-center">{t.ivStockOnHand}</th>
                <th className="py-3 px-4 text-center min-w-[140px]">Distribusi Pabrik</th>
                <th className="py-3 px-4 text-right min-w-[120px]">Harga Satuan</th>
                <th className="py-3 px-4 text-right min-w-[130px]">Total Nilai</th>
                <th className="py-3 px-4 text-center min-w-[120px]">Klasifikasi</th>
                <th className="py-3 px-3 text-center w-12">Aksi</th>
              </tr>
            </thead>

            {/* TABLE BODY WITH ALTERNATING STRIPES AND CRISP ENTERPRISE STYLING */}
            <tbody className="divide-y divide-slate-150 text-xs text-slate-700">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={13} className="text-center py-16 text-slate-400 font-mono">
                    <div className="space-y-2 max-w-sm mx-auto">
                      <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                        <Search size={20} />
                      </div>
                      <p className="font-bold text-slate-700 text-sm">
                        {lang === 'id' ? 'Tidak ada material yang sesuai' : 'No matching materials found'}
                      </p>
                      <p className="text-xs text-slate-400 font-sans">
                        {lang === 'id' 
                          ? 'Periksa kembali kata kunci pencarian atau ubah pengaturan filter pabrik dan kategori.' 
                          : 'Try adjusting your search criteria or resetting filters.'}
                      </p>
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="px-3.5 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg text-xs font-bold font-sans cursor-pointer mt-2 inline-flex items-center gap-1.5"
                      >
                        <RotateCcw size={13} />
                        <span>{lang === 'id' ? 'Reset Semua Filter' : 'Reset All Filters'}</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedMaterials.map((item, idx) => {
                  const itemKey = item.id || item.sapCode;
                  const isExpanded = expandedId === itemKey;
                  const isSelected = selectedIds.has(itemKey);
                  const rowNumber = (currentPage - 1) * pageSize + idx + 1;

                  // Aggregate totals across all plants
                  const onHandTotal = (item.stocks || []).reduce((sum, s) => sum + (s.onHand || 0), 0);
                  const reservedTotal = (item.stocks || []).reduce((sum, s) => sum + (s.reserved || 0), 0);
                  const blockedTotal = (item.stocks || []).reduce((sum, s) => sum + (s.blocked || 0), 0);
                  const avgPrice = item.stocks?.[0]?.unitPrice || 150000;
                  const totalEstVal = onHandTotal * avgPrice;

                  // Plants with stock
                  const plantsWithStock = (item.stocks || []).filter(s => (s.onHand || 0) > 0);

                  return (
                    <React.Fragment key={`catalog-row-${itemKey}-${idx}`}>
                      <tr
                        onClick={() => setExpandedId(isExpanded ? null : itemKey)}
                        className={`transition-colors cursor-pointer ${
                          isSelected 
                            ? 'bg-blue-50/80 hover:bg-blue-100/70 border-l-4 border-l-blue-600' 
                            : isExpanded
                            ? 'bg-slate-50'
                            : idx % 2 === 0
                            ? 'bg-white hover:bg-blue-50/40'
                            : 'bg-slate-50/40 hover:bg-blue-50/40'
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="py-3 px-3 text-center" onClick={(e) => handleToggleSelectRow(itemKey, e)}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}} // handled by td onClick
                            className="rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                          />
                        </td>

                        {/* Sequential Number */}
                        <td className="py-3 px-3 text-center font-mono text-slate-400 text-[11px]">
                          {rowNumber}
                        </td>

                        {/* SAP Code with quick copy */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-blue-700 hover:text-blue-900 tracking-tight">
                              {item.sapCode}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => handleCopySingleCode(item.sapCode, e)}
                              className="p-1 text-slate-400 hover:text-blue-600 rounded cursor-pointer opacity-70 hover:opacity-100 transition-opacity"
                              title="Salin Kode SAP"
                            >
                              <Copy size={12} />
                            </button>
                          </div>
                        </td>

                        {/* Material Description & Category */}
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900 leading-tight">
                            {item.name}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] text-slate-500 font-mono bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                              {item.category || 'General'}
                            </span>
                            {item.criticalSpare && (
                              <span className="text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-pulse" />
                                SCP
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Manufacturer */}
                        <td className="py-3 px-4 font-medium text-slate-700">
                          {item.manufacturer || '-'}
                        </td>

                        {/* OEM Part Number */}
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                          {item.partNumber || '-'}
                        </td>

                        {/* UoM */}
                        <td className="py-3 px-3 text-center font-mono font-semibold text-slate-600 text-[11px]">
                          {item.uom || 'EA'}
                        </td>

                        {/* Stock On Hand Total with badge indicator */}
                        <td className="py-3 px-4 text-center">
                          <span className={`inline-block px-2.5 py-1 rounded-full font-mono font-extrabold text-xs ${
                            onHandTotal > 10 
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                              : onHandTotal > 0
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}>
                            {onHandTotal.toLocaleString()}
                          </span>
                        </td>

                        {/* Plant Distribution mini badges */}
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-center gap-1 flex-wrap">
                            {plantsWithStock.length === 0 ? (
                              <span className="text-[10px] text-slate-400 font-mono">Kosong</span>
                            ) : (
                              plantsWithStock.slice(0, 3).map((st, sIdx) => (
                                <span 
                                  key={`badge-${st.plantId}-${sIdx}`}
                                  className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200"
                                  title={`${st.plantId}: ${st.onHand} ${item.uom}`}
                                >
                                  {st.plantId}:{st.onHand}
                                </span>
                              ))
                            )}
                            {plantsWithStock.length > 3 && (
                              <span className="text-[9px] font-mono text-slate-400 font-bold">
                                +{plantsWithStock.length - 3}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Unit Price (Rp) */}
                        <td className="py-3 px-4 font-mono text-right font-medium text-slate-700">
                          Rp {avgPrice.toLocaleString('id-ID')}
                        </td>

                        {/* Total Value (Rp) */}
                        <td className="py-3 px-4 font-mono text-right font-bold text-slate-900">
                          Rp {totalEstVal.toLocaleString('id-ID')}
                        </td>

                        {/* Classification */}
                        <td className="py-3 px-4 text-center">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${getClassificationStyles(item.classification)}`}>
                            {item.classification ? item.classification.split(' ')[0] : 'C'}
                          </span>
                        </td>

                        {/* Action / Expand */}
                        <td className="py-3 px-3 text-center">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpandedId(isExpanded ? null : itemKey);
                            }}
                            className="p-1 rounded text-slate-400 hover:text-blue-600 hover:bg-blue-50 cursor-pointer transition-colors"
                            title={isExpanded ? 'Tutup rincian' : 'Buka rincian pabrik'}
                          >
                            {isExpanded ? <ChevronUp size={16} className="text-blue-600" /> : <ChevronDown size={16} />}
                          </button>
                        </td>
                      </tr>

                      {/* EXPANDED ROW: DETAILED CROSS-PLANT INVENTORY MATRIX */}
                      {isExpanded && (
                        <tr className="bg-slate-50/80 border-y border-slate-200">
                          <td colSpan={13} className="p-5">
                            <div className="max-w-5xl mx-auto space-y-4">
                              {/* Top Specification Banner */}
                              <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-2xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2">
                                    <h4 className="text-sm font-bold text-slate-900">{item.name}</h4>
                                    <span className="font-mono text-xs px-2 py-0.5 bg-blue-50 text-blue-700 font-bold rounded">
                                      {item.sapCode}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
                                    {item.description || 'Tidak ada deskripsi spesifikasi tambahan terdaftar.'}
                                  </p>
                                  <div className="flex items-center gap-4 pt-1 font-mono text-[11px] text-slate-500">
                                    <span>Pabrikan: <strong className="text-slate-800 font-sans">{item.manufacturer}</strong></span>
                                    <span>Part Number: <strong className="text-slate-800">{item.partNumber || '-'}</strong></span>
                                    <span>Satuan: <strong className="text-slate-800">{item.uom}</strong></span>
                                    <span>Klasifikasi: <strong className="text-slate-800">{item.classification}</strong></span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEvaluationItems(prev => [
                                        {
                                          id: `eval-${item.id}-${Date.now()}`,
                                          material: item,
                                          status: 'PENDING',
                                          note: 'Diajukan untuk verifikasi transfer stok / evaluasi teknis',
                                          submittedAt: new Date().toLocaleDateString('id-ID')
                                        },
                                        ...prev
                                      ]);
                                      showToast(`Material ${item.sapCode} ditambahkan ke Evaluasi Masuk.`);
                                    }}
                                    className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                                  >
                                    <Inbox size={13} />
                                    <span>Ajukan Evaluasi</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={(e) => handleCopySingleCode(item.sapCode, e)}
                                    className="px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                                  >
                                    <Copy size={13} />
                                    <span>Salin SAP</span>
                                  </button>
                                </div>
                              </div>

                              {/* Cross-Plant Stock Matrix */}
                              <div>
                                <div className="flex items-center justify-between mb-2">
                                  <h5 className="text-xs font-bold text-slate-800 uppercase font-mono tracking-wider flex items-center gap-1.5">
                                    <Building2 size={14} className="text-blue-600" />
                                    <span>{t.ivCrossPlantSummary}</span>
                                  </h5>
                                  <span className="text-[11px] font-mono text-slate-400">
                                    Total On-Hand: <strong className="text-emerald-600">{onHandTotal} {item.uom}</strong>
                                  </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                                  {(item.stocks || []).map((st, sIdx) => (
                                    <div 
                                      key={`plant-grid-${st.plantId}-${sIdx}`}
                                      className={`p-3 rounded-xl border bg-white shadow-2xs space-y-2.5 ${
                                        (st.onHand || 0) > 0 
                                          ? 'border-blue-200 ring-1 ring-blue-50' 
                                          : 'border-slate-200 opacity-80'
                                      }`}
                                    >
                                      <div className="flex items-start justify-between">
                                        <div>
                                          <span className="text-xs font-bold text-slate-900 block truncate max-w-[130px]">
                                            {st.plantId} - {st.plantName}
                                          </span>
                                          <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1 mt-0.5">
                                            <MapPin size={10} />
                                            {st.location || 'Warehouse Central'}
                                          </span>
                                        </div>
                                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold ${
                                          (st.onHand || 0) > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                                        }`}>
                                          {st.onHand || 0} {item.uom}
                                        </span>
                                      </div>

                                      {/* Mini breakdown: On Hand, Reserved, Blocked */}
                                      <div className="grid grid-cols-3 gap-1 pt-1 text-center font-mono text-[10px]">
                                        <div className="p-1 bg-emerald-50/60 rounded border border-emerald-100">
                                          <div className="text-slate-400 text-[9px]">Tersedia</div>
                                          <div className="font-extrabold text-emerald-700">{st.onHand}</div>
                                        </div>
                                        <div className="p-1 bg-indigo-50/60 rounded border border-indigo-100">
                                          <div className="text-slate-400 text-[9px]">Dipesan</div>
                                          <div className="font-extrabold text-indigo-700">{st.reserved}</div>
                                        </div>
                                        <div className="p-1 bg-amber-50/60 rounded border border-amber-100">
                                          <div className="text-slate-400 text-[9px]">Diblokir</div>
                                          <div className="font-extrabold text-amber-700">{st.blocked}</div>
                                        </div>
                                      </div>

                                      {/* In Transit or Open PO note */}
                                      {((st.inTransit || 0) > 0 || (st.openPO || 0) > 0) && (
                                        <div className="pt-1 border-t border-slate-100 flex items-center justify-between text-[10px] font-mono text-slate-600">
                                          <span>Transit: <strong className="text-blue-600">{st.inTransit || 0}</strong></span>
                                          <span>PO Open: <strong className="text-indigo-600">{st.openPO || 0}</strong></span>
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* BOTTOM PAGINATION CONTROLS (Featuring 25 per page and page navigation) */}
        {filtered.length > 0 && (
          <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-600">
            {/* Left info */}
            <div className="flex items-center gap-3 font-mono">
              <div>
                <span>{lang === 'id' ? 'Menampilkan' : 'Showing'} </span>
                <span className="font-bold text-slate-900">
                  {pageSize >= 99999 ? 1 : (currentPage - 1) * pageSize + 1}
                </span>
                <span> - </span>
                <span className="font-bold text-slate-900">
                  {pageSize >= 99999 ? filtered.length : Math.min(currentPage * pageSize, filtered.length)}
                </span>
                <span> {lang === 'id' ? 'dari' : 'of'} </span>
                <span className="font-bold text-blue-700">{filtered.length.toLocaleString()}</span>
                <span> {lang === 'id' ? 'item' : 'items'}</span>
              </div>

              <span className="text-slate-300">|</span>

              <span className="text-slate-500">
                {lang === 'id' ? 'Halaman' : 'Page'} <strong className="text-slate-800">{currentPage}</strong> / <strong className="text-slate-800">{totalPages}</strong>
              </span>
            </div>

            {/* Right pagination controls */}
            <div className="flex items-center gap-3 flex-wrap">
              {/* Jump to Page Form */}
              <form onSubmit={handleJumpPage} className="flex items-center gap-1.5 font-mono">
                <span className="text-slate-500 text-[11px]">{lang === 'id' ? 'Lompat:' : 'Jump:'}</span>
                <input
                  type="number"
                  min={1}
                  max={totalPages}
                  placeholder={String(currentPage)}
                  value={jumpPageInput}
                  onChange={(e) => setJumpPageInput(e.target.value)}
                  className="w-14 bg-white border border-slate-300 rounded px-2 py-1 text-xs text-center font-bold text-slate-800 focus:outline-none focus:border-blue-500 shadow-2xs"
                />
                <button
                  type="submit"
                  className="px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded text-xs font-bold cursor-pointer"
                >
                  OK
                </button>
              </form>

              {/* Page navigation buttons */}
              {totalPages > 1 && pageSize < 99999 && (
                <div className="flex items-center gap-1 font-mono">
                  {/* First Page */}
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage(1)}
                    className="p-1.5 bg-white border border-slate-300 rounded-md text-xs disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-100 cursor-pointer shadow-2xs transition-colors"
                    title={lang === 'id' ? 'Halaman Pertama' : 'First Page'}
                  >
                    <ChevronsLeft size={14} />
                  </button>

                  {/* Previous Page */}
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 bg-white border border-slate-300 rounded-md text-xs disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-100 cursor-pointer shadow-2xs transition-colors"
                    title={lang === 'id' ? 'Sebelumnya' : 'Previous'}
                  >
                    <ChevronLeft size={14} />
                  </button>

                  {/* Numbered Page Buttons with Ellipsis */}
                  <div className="flex items-center gap-1">
                    {getPaginationRange().map((p, pIdx) => {
                      if (p === '...') {
                        return (
                          <span key={`page-ellipsis-${pIdx}`} className="px-2 text-slate-400">
                            ...
                          </span>
                        );
                      }
                      const isAct = currentPage === p;
                      return (
                        <button
                          key={`page-btn-${p}`}
                          type="button"
                          onClick={() => setCurrentPage(Number(p))}
                          className={`min-w-[28px] h-7 rounded-md text-xs font-bold transition-all cursor-pointer shadow-2xs ${
                            isAct
                              ? 'bg-[#102a43] text-white'
                              : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {p}
                        </button>
                      );
                    })}
                  </div>

                  {/* Next Page */}
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="p-1.5 bg-white border border-slate-300 rounded-md text-xs disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-100 cursor-pointer shadow-2xs transition-colors"
                    title={lang === 'id' ? 'Selanjutnya' : 'Next'}
                  >
                    <ChevronRight size={14} />
                  </button>

                  {/* Last Page */}
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage(totalPages)}
                    className="p-1.5 bg-white border border-slate-300 rounded-md text-xs disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-100 cursor-pointer shadow-2xs transition-colors"
                    title={lang === 'id' ? 'Halaman Terakhir' : 'Last Page'}
                  >
                    <ChevronsRight size={14} />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Google Sheets Export Modal */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-5">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center shadow-2xs">
                  <Table size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800">{t.exportToSheets}</h3>
                  <p className="text-xs text-slate-500">Google Drive &amp; Sheets Integration</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowExportModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {exportedSheetUrl ? (
              <div className="space-y-4">
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2.5 text-xs text-emerald-900">
                  <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
                  <div>
                    <p className="font-bold">{t.exportSuccess}</p>
                    <p className="text-[11px] text-emerald-700 mt-0.5">{filtered.length} material records exported with live stock &amp; valuations.</p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowExportModal(false)}
                    className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 cursor-pointer"
                  >
                    {t.cancel}
                  </button>
                  <a
                    href={exportedSheetUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-all"
                  >
                    <span>{t.openInGoogleSheets}</span>
                    <ExternalLink size={13} />
                  </a>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-xs text-slate-600 leading-relaxed">
                  {t.exportToSheetsConfirm}
                </p>

                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1 text-xs font-mono">
                  <div className="flex justify-between text-slate-500">
                    <span>Records to Export:</span>
                    <span className="font-bold text-slate-800">{filtered.length} Materials</span>
                  </div>
                  <div className="flex justify-between text-slate-500">
                    <span>Target Destination:</span>
                    <span className="font-bold text-slate-800">Connected Google Drive</span>
                  </div>
                </div>

                {exportError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-xs text-rose-800">
                    <AlertCircle size={15} className="shrink-0 mt-0.5 text-rose-600" />
                    <span>{exportError}</span>
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowExportModal(false)}
                    disabled={exportingToGoogle}
                    className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 cursor-pointer"
                  >
                    {t.cancel}
                  </button>

                  <button
                    type="button"
                    onClick={handleConfirmGoogleSheetsExport}
                    disabled={exportingToGoogle}
                    className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-2xs cursor-pointer transition-all active:scale-[0.99]"
                  >
                    {exportingToGoogle ? (
                      <>
                        <RefreshCw size={13} className="animate-spin" />
                        <span>{t.exportingToSheets}</span>
                      </>
                    ) : (
                      <>
                        <Table size={13} />
                        <span>{t.confirm} &amp; Export</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
