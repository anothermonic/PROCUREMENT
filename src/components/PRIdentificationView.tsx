/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Sparkles,
  Package,
  CheckCircle2,
  AlertTriangle,
  Layers,
  ArrowRight,
  Copy,
  Check,
  RotateCcw,
  FileText,
  Building2,
  Calendar,
  Tag,
  Filter,
  ExternalLink,
  ShieldCheck,
  Box,
  Info,
  ChevronRight,
  Plus,
  Sliders,
  X,
  FileSpreadsheet,
  Upload,
  Printer,
  Download,
  Database
} from 'lucide-react';
import {
  PRIdentificationRecord,
  INITIAL_PR_IDENTIFICATION_RECORDS,
  PLANT_OPTIONS,
} from '../data/procurementRecords';
import { Material, Language, UserPersona } from '../types';
import { generateSuggestionDetails, generateAnalysisPoints } from '../utils/procurementSuggestions';
import { exportSuratIdentifikasiPdf } from '../utils/transmittalPdfExport';
import { applySapExtractionRules } from '../lib/sapExtractionEngine';
import { SapDataUpdateModal, SapDatasetsState, SapTabKey } from './SapDataUpdateModal';

interface PRIdentificationViewProps {
  materials?: Material[];
  lang: Language;
  activePersona?: UserPersona;
  userName?: string;
  records?: PRIdentificationRecord[];
  onUpdateRecords?: (records: PRIdentificationRecord[]) => void;
  initialSelectedMatcode?: string;
  onNavigateToTransmittal?: (matcode?: string) => void;
  onOpenUploadDatabase?: () => void;
  sapDatasets?: SapDatasetsState;
  onUpdateSapDatasets?: (next: SapDatasetsState) => void;
}

export function PRIdentificationView({
  materials = [],
  lang,
  activePersona,
  userName = 'Ing. Candra F.',
  records: externalRecords,
  onUpdateRecords,
  initialSelectedMatcode,
  onNavigateToTransmittal,
  onOpenUploadDatabase,
  sapDatasets: externalSapDatasets,
  onUpdateSapDatasets,
}: PRIdentificationViewProps) {
  // Master records (shared with transmittal working sheet or local state fallback)
  const [internalRecords, setInternalRecords] = useState<PRIdentificationRecord[]>([]);
  const records = externalRecords !== undefined ? externalRecords : internalRecords;

  const setRecords = (newRecords: PRIdentificationRecord[] | ((prev: PRIdentificationRecord[]) => PRIdentificationRecord[])) => {
    if (typeof newRecords === 'function') {
      const updated = newRecords(records);
      if (onUpdateRecords) {
        onUpdateRecords(updated);
      } else {
        setInternalRecords(updated);
      }
    } else {
      if (onUpdateRecords) {
        onUpdateRecords(newRecords);
      } else {
        setInternalRecords(newRecords);
      }
    }
  };

  // Search and filter states
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedMatcode, setSelectedMatcode] = useState<string>(initialSelectedMatcode || '');
  const [plantFilter, setPlantFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'WITH_QOH' | 'WITH_PR_PO' | 'PR_ZERO'>('ALL');
  const [isSearchFocused, setIsSearchFocused] = useState<boolean>(false);
  const [copiedToast, setCopiedToast] = useState<string | null>(null);

  // Pagination for heavy table rendering
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);

  // SAP Datasets update modal & extraction state
  const [internalSapDatasets, setInternalSapDatasets] = useState<SapDatasetsState>({
    mb52: [],
    me54: [],
    me2n: [],
    mb25: [],
  });
  const sapDatasets = externalSapDatasets ?? internalSapDatasets;
  const setSapDatasets = (next: SapDatasetsState) => {
    setInternalSapDatasets(next);
    if (onUpdateSapDatasets) onUpdateSapDatasets(next);
  };
  const [showSapUpdateModal, setShowSapUpdateModal] = useState<boolean>(false);
  const [sapModalInitialTab, setSapModalInitialTab] = useState<SapTabKey>('mb25');
  const [sapApplyBanner, setSapApplyBanner] = useState<string | null>(null);

  // Sync when initialSelectedMatcode changes from parent navigation
  React.useEffect(() => {
    if (initialSelectedMatcode) {
      setSelectedMatcode(initialSelectedMatcode);
    }
  }, [initialSelectedMatcode]);

  const handleApplySapDatasets = (dsToUse?: SapDatasetsState) => {
    const activeDs = dsToUse || sapDatasets;
    const result = applySapExtractionRules(
      records,
      activeDs.mb52,
      activeDs.me54,
      activeDs.me2n,
      activeDs.mb25
    );
    setRecords(result.records);
    setSapApplyBanner(
      `Penarikan SAP selesai: ${result.totalUpdated} baris diperbarui (MB52: ${result.mb52Matches}, ME54: ${result.me5aMatches}, ME2N: ${result.me2nMatches}, MB25 Reservasi: ${result.mb25Matches}).`
    );
    setTimeout(() => setSapApplyBanner(null), 7000);
  };

  // Handle editing any record field (e.g. noPr, qtyPr, noPo, qtyPo, noReservasi) with auto-regeneration of analysis points
  const handleUpdateRecordField = (id: string, field: keyof PRIdentificationRecord, value: any) => {
    setRecords((prev) =>
      prev.map((r) => {
        if (r.id === id) {
          const updated = { ...r, [field]: value };
          const newAnalysis = generateAnalysisPoints(
            updated.revisi,
            updated.noDof,
            updated.kodeDof,
            updated.tanggalSurat,
            updated.qor,
            updated.uom,
            updated.qoh,
            updated.agreement,
            updated.qtyPr,
            updated.qtyPo,
            updated.noPr,
            updated.noPo,
            updated.noReservasi
          );
          return {
            ...updated,
            hasilIdentifikasi: newAnalysis,
          };
        }
        return r;
      })
    );
  };

  // Interactive custom simulation state
  const [showCustomSimModal, setShowCustomSimModal] = useState<boolean>(false);
  const [simMatcode, setSimMatcode] = useState<string>('9900123');
  const [simDesc, setSimDesc] = useState<string>('MECHANICAL SEAL CARTRIDGE DUAL 75MM');
  const [simPlant, setSimPlant] = useState<string>('MEKANIK AL UREA P-II');
  const [simQor, setSimQor] = useState<number>(4);
  const [simQoh, setSimQoh] = useState<number>(2);
  const [simQtyPr, setSimQtyPr] = useState<number>(1);
  const [simQtyPo, setSimQtyPo] = useState<number>(0);
  const [simUom, setSimUom] = useState<string>('EA');

  // Extract all unique No Surat / No DOF from Transmittal records
  const availableLetters = useMemo(() => {
    const map = new Map<string, {
      noSurat: string;
      noDof: string;
      kodeDof: string;
      tanggalSurat: string;
      requestor: string;
      plant: string;
      count: number;
      matcodes: string[];
    }>();

    records.forEach((r) => {
      const letterNo = r.noSurat?.trim() || r.noDof?.trim() || (r.noMr?.trim() ? `MR-${r.noMr.trim()}` : '') || 'Tanpa No Surat';
      const existing = map.get(letterNo) || {
        noSurat: letterNo,
        noDof: r.noDof || '',
        kodeDof: r.kodeDof || '',
        tanggalSurat: r.tanggalSurat || '',
        requestor: r.requestor || 'RENHAR',
        plant: r.plant || 'Pusri PIIB',
        count: 0,
        matcodes: [],
      };
      existing.count += 1;
      if (!existing.matcodes.includes(r.matcode)) {
        existing.matcodes.push(r.matcode);
      }
      map.set(letterNo, existing);
    });

    return Array.from(map.values());
  }, [records]);

  // Extract all unique Tanggal Surat from Transmittal records
  const availableDates = useMemo(() => {
    const map = new Map<string, { count: number; matcodes: string[] }>();
    records.forEach((r) => {
      const d = r.tanggalSurat?.trim() || 'Tanpa Tanggal';
      const existing = map.get(d) || { count: 0, matcodes: [] };
      existing.count += 1;
      if (!existing.matcodes.includes(r.matcode)) {
        existing.matcodes.push(r.matcode);
      }
      map.set(d, existing);
    });
    return Array.from(map.entries()).map(([date, data]) => ({
      date,
      count: data.count,
      matcodes: data.matcodes,
    }));
  }, [records]);

  // Plants list
  const plantOptions = useMemo(() => {
    return ['ALL', ...PLANT_OPTIONS];
  }, []);

  /**
   * Smart matching for No Surat Permintaan PR (e.g. '11983', '02680', '02972', 'PSP/MR/2026')
   * or Tanggal Surat, Matcode, Deskripsi, and Plant.
   */
  const matchesSearch = (record: PRIdentificationRecord, query: string): boolean => {
    if (!query) return true;
    const q = query.trim().toLowerCase();
    const noSurat = (record.noSurat || '').toLowerCase();
    const noDof = (record.noDof || '').toLowerCase();
    const kodeDof = (record.kodeDof || '').toLowerCase();
    const noMr = (record.noMr || '').toLowerCase();
    const kodeMr = (record.kodeMr || '').toLowerCase();
    const combinedNoSurat = `${noDof}/${kodeDof}`.toLowerCase();
    const dateStr = (record.tanggalSurat || '').toLowerCase();
    const matcode = (record.matcode || '').toLowerCase();
    const desc = (record.desc || '').toLowerCase();
    const plant = (record.plant || '').toLowerCase();
    const requestor = (record.requestor || '').toLowerCase();

    // Direct substring matches - No Surat, No DOF, Kode DOF, etc.
    if (
      noSurat.includes(q) ||
      noDof.includes(q) ||
      kodeDof.includes(q) ||
      combinedNoSurat.includes(q) ||
      noMr.includes(q) ||
      kodeMr.includes(q) ||
      dateStr.includes(q) ||
      matcode.includes(q) ||
      desc.includes(q) ||
      plant.includes(q) ||
      requestor.includes(q)
    ) {
      return true;
    }

    // Indonesian month aliases map if query is formatted as date
    const monthMap: Record<string, string[]> = {
      '01': ['jan', 'januari', 'january', '1'],
      '02': ['feb', 'februari', 'february', '2'],
      '03': ['mar', 'maret', 'march', '3'],
      '04': ['apr', 'april', '4'],
      '05': ['mei', 'may', '5'],
      '06': ['jun', 'juni', 'june', '6'],
      '07': ['jul', 'juli', 'july', '7'],
      '08': ['agu', 'agustus', 'aug', 'august', '8'],
      '09': ['sep', 'september', '9'],
      '10': ['okt', 'oktober', 'oct', 'october', '10'],
      '11': ['nov', 'november', '11'],
      '12': ['des', 'desember', 'dec', 'december', '12'],
    };

    // Convert numerical patterns like 26/08/2026 or 26-08-26 or 2026-08-26
    const parts = q.split(/[-/\s]/).filter(Boolean);
    if (parts.length >= 2) {
      let day = parts[0];
      let month = parts[1];
      if (day.length === 4) {
        month = parts[1];
        day = parts[2];
      }
      const padMonth = month.padStart(2, '0');
      const aliases = monthMap[padMonth] || [];
      const dayNum = parseInt(day, 10);
      for (const alias of aliases) {
        if (dateStr.includes(`${dayNum}-${alias}`) || dateStr.includes(`${day}-${alias}`)) {
          return true;
        }
      }
    }

    return false;
  };

  // Filtered records by No Surat or query (obtained from user input in Transmittal Permintaan PR)
  const searchResults = useMemo(() => {
    return records.filter(r => {
      const matchSearch = matchesSearch(r, searchQuery);
      const matchPlant = plantFilter === 'ALL' || r.plant === plantFilter;

      let matchStatus = true;
      if (statusFilter === 'WITH_QOH') matchStatus = r.qoh > 0;
      if (statusFilter === 'WITH_PR_PO') matchStatus = (r.qtyPr > 0 || r.qtyPo > 0);
      if (statusFilter === 'PR_ZERO') matchStatus = (r.qoh >= r.qor);

      return matchSearch && matchPlant && matchStatus;
    });
  }, [records, searchQuery, plantFilter, statusFilter]);

  // Reset page when search or filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, plantFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(searchResults.length / pageSize));
  const paginatedResults = useMemo(() => {
    if (pageSize >= 9999) return searchResults;
    const start = (currentPage - 1) * pageSize;
    return searchResults.slice(start, start + pageSize);
  }, [searchResults, currentPage, pageSize]);

  // When searchResults changes (e.g. user enters a Tanggal Surat), auto-select first record in searchResults
  useEffect(() => {
    if (searchResults.length > 0) {
      const exists = searchResults.some(r => r.matcode === selectedMatcode);
      if (!exists) {
        setSelectedMatcode(searchResults[0].matcode);
      }
    } else if (records.length > 0) {
      const exists = records.some(r => r.matcode === selectedMatcode);
      if (!exists) {
        setSelectedMatcode(records[0].matcode);
      }
    }
  }, [searchResults, records, selectedMatcode]);

  // Currently inspected record
  const currentRecord = useMemo(() => {
    const found = records.find(r => r.matcode === selectedMatcode);
    return found || records[0];
  }, [records, selectedMatcode]);

  // Calculated suggestion for current record
  const currentSuggestion = useMemo(() => {
    if (!currentRecord) return null;
    return generateSuggestionDetails(
      currentRecord.qor,
      currentRecord.qoh,
      currentRecord.qtyPr,
      currentRecord.qtyPo,
      currentRecord.uom
    );
  }, [currentRecord]);

  // Check cross-plant availability in master materials catalog
  const crossPlantStocks = useMemo(() => {
    if (!currentRecord) return [];
    const matchedMaterial = materials.find(
      m => m.sapCode === currentRecord.matcode ||
           m.id === currentRecord.matcode ||
           m.name.toLowerCase().includes(currentRecord.desc.slice(0, 8).toLowerCase())
    );
    if (!matchedMaterial) return [];
    return matchedMaterial.stocks.filter(s => s.onHand > 0);
  }, [materials, currentRecord]);

  const handleCopyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedToast(label);
    setTimeout(() => setCopiedToast(null), 2500);
  };

  const handleExportSuratPdf = () => {
    if (searchResults.length === 0) return;
    const activeDate = searchResults[0]?.tanggalSurat || 'Surat';
    const activeNoSurat = searchResults[0]?.noSurat || searchResults[0]?.noDof || searchQuery.trim() || '-';
    exportSuratIdentifikasiPdf(searchResults, {
      tanggalSurat: activeDate,
      noSurat: activeNoSurat,
      noDof: searchResults[0]?.noDof || activeNoSurat,
      kodeDof: searchResults[0]?.kodeDof || '-',
      plant: searchResults[0]?.plant || 'Pusri PIIB',
      requestor: searchResults[0]?.requestor || 'RENHAR',
      userName: userName || 'Ing. Candra F.',
    });
  };

  // Sample quick-pick matcodes
  const quickMatcodes = [
    { code: '6215326', label: '6215326 (QOH: 0)', note: 'Stok Habis' },
    { code: '6093115', label: '6093115 (QOH: 2)', note: 'QOH Cukup (PR 0)' },
    { code: '4002470', label: '4002470 (QOH: 3)', note: 'Sebagian QOH' },
    { code: '20110444', label: '20110444 (PR Jalan: 2)', note: 'Ada PR Jalan' },
    { code: '20015521', label: '20015521 (QOH: 1)', note: 'QOH Terpenuhi' },
    { code: '10042099', label: '10042099 (PO Jalan: 1)', note: 'Ada PO Jalan' },
  ];

  return (
    <div className="space-y-6 pb-12 font-sans">
      {/* HEADER BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-xs">
              <Sparkles size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-black text-slate-800 tracking-tight">
                  Identifikasi Permintaan PR
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10.5px] font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                  Engine Kaidah Pengadaan Baku
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Cari MATCODE untuk verifikasi saldo fisik gudang (QOH MB52), PR berjalan (ME5A), PO berjalan (ME2N), serta kalkulasi kuantitas usulan PR secara otomatis.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSapModalInitialTab('mb25');
              setShowSapUpdateModal(true);
            }}
            className="px-3.5 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
            title="Update / Upload data SAP MB52, ME54, ME2N, dan MB25 (No Reservasi)"
          >
            <Database size={14} />
            <span>Update SAP (MB52/ME54/ME2N/MB25)</span>
          </button>
          <button
            type="button"
            onClick={() => handleApplySapDatasets()}
            disabled={records.length === 0}
            className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
            title="Tarik otomatis QOH (MB52), No/Qty PR (ME54), No/Qty PO (ME2N), dan No Reservasi (MB25) ke tabel"
          >
            <Sparkles size={14} />
            <span>Tarik Data SAP</span>
          </button>
          <button
            onClick={() => setShowCustomSimModal(true)}
            className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-2xs transition-colors"
            title="Simulasi perhitungan Matcode kustom"
          >
            <Sliders size={14} className="text-slate-500" />
            Simulasi Kustom
          </button>
          {onNavigateToTransmittal && (
            <button
              onClick={() => onNavigateToTransmittal(selectedMatcode)}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
              title="Buka lembar lengkap Transmittal Permintaan PR"
            >
              <FileSpreadsheet size={14} />
              Buka Transmittal PR
            </button>
          )}
          {onOpenUploadDatabase && (
            <button
              onClick={onOpenUploadDatabase}
              className="w-8.5 h-8.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 flex items-center justify-center shadow-2xs transition-all active:scale-95 cursor-pointer"
              title="Upload Data (Excel, CSV, SAP)"
              aria-label="Upload Data"
            >
              <Upload size={15} />
            </button>
          )}
        </div>
      </div>

      {sapApplyBanner && (
        <div className="p-3 bg-emerald-900 text-white rounded-xl flex items-center justify-between text-xs font-mono shadow-md">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="text-emerald-300 shrink-0" />
            <span>{sapApplyBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setSapApplyBanner(null)}
            className="text-emerald-200 hover:text-white cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* SEARCH BAR NO SURAT & TANGGAL SURAT HERO SECTION */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-850 to-emerald-950 p-6 rounded-2xl border border-slate-800 shadow-md text-white space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-mono font-bold tracking-widest text-emerald-400 uppercase block mb-1 flex items-center gap-1.5">
              <FileText size={13} />
              • PENCARIAN BERDASARKAN NO SURAT PERMINTAAN PR
            </span>
            <h3 className="text-base font-bold text-slate-100">
              Cari & Filter Permintaan PR Berdasarkan Nomor Surat
            </h3>
            <p className="text-xs text-slate-300 font-sans mt-0.5">
              Masukkan Nomor Surat Permintaan PR (No DOF / No MR seperti 11983, 02680, 02972, PSP/MR/2026) atau Tanggal Surat untuk menampilkan dokumen resmi hasil identifikasi seluruh permintaan PR pada surat tersebut.
            </p>
          </div>
          <div className="text-left md:text-right">
            <span className="text-[11px] text-slate-400 font-mono block">
              {availableLetters.length} No Surat terdaftar ({records.length} Item PR)
            </span>
            {searchQuery && (
              <span className="text-[10.5px] text-emerald-300 font-mono font-semibold bg-emerald-900/60 px-2 py-0.5 rounded border border-emerald-500/30 inline-block mt-0.5">
                Surat: "{searchQuery}" ({searchResults.length} Permintaan PR)
              </span>
            )}
          </div>
        </div>

        {/* Big Search Input with Autocomplete Dropdown for No Surat */}
        <div className="relative">
          <div className="relative flex items-center">
            <span className="absolute left-4 text-emerald-400 pointer-events-none">
              <FileText size={19} />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setIsSearchFocused(true)}
              placeholder="Masukkan No Surat Permintaan PR (contoh: 11983, 02680, 02972, PSP/MR/2026)..."
              className="w-full bg-white text-slate-900 text-sm pl-12 pr-28 py-3.5 rounded-xl border-2 border-emerald-500/80 focus:border-emerald-400 focus:outline-none focus:ring-4 focus:ring-emerald-500/20 font-mono placeholder:text-slate-400 shadow-inner"
            />
            <div className="absolute right-3 flex items-center gap-1.5">
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setIsSearchFocused(false);
                  }}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600 cursor-pointer"
                  title="Bersihkan Pencarian No Surat"
                >
                  <X size={16} />
                </button>
              )}
              <span className="px-2 py-1 bg-emerald-50 text-emerald-800 rounded text-[10px] font-mono font-bold border border-emerald-300 hidden sm:inline-block">
                NO SURAT
              </span>
            </div>
          </div>

          {/* Autocomplete suggestions dropdown when focused */}
          {isSearchFocused && availableLetters.length > 0 && (
            <div className="absolute top-full left-0 right-0 mt-1.5 bg-white text-slate-800 rounded-xl border border-slate-200 shadow-2xl z-40 max-h-72 overflow-y-auto divide-y divide-slate-100">
              <div className="px-3 py-2 bg-slate-50 text-[10.5px] font-mono text-slate-500 flex justify-between items-center">
                <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                  <FileText size={13} className="text-emerald-600" />
                  Daftar Nomor Surat dari Transmittal:
                </span>
                <button
                  type="button"
                  onClick={() => setIsSearchFocused(false)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer text-[10px]"
                >
                  Tutup [ESC]
                </button>
              </div>

              {/* Reset to all letters option */}
              <div
                onClick={() => {
                  setSearchQuery('');
                  setIsSearchFocused(false);
                }}
                className="px-4 py-2 hover:bg-slate-50 cursor-pointer flex items-center justify-between text-xs font-semibold text-emerald-700"
              >
                <span>Tampilkan Seluruh Surat ({records.length} item)</span>
                <span className="text-[10px] font-mono text-slate-400">Reset</span>
              </div>

              {availableLetters
                .filter((l) =>
                  !searchQuery ||
                  l.noSurat.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
                  l.kodeDof.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
                  l.tanggalSurat.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
                  l.matcodes.some(m => m.toLowerCase().includes(searchQuery.trim().toLowerCase()))
                )
                .map((l) => (
                  <div
                    key={`dropdown-letter-${l.noSurat}`}
                    onClick={() => {
                      setSearchQuery(l.noSurat);
                      setIsSearchFocused(false);
                    }}
                    className={`px-4 py-2.5 hover:bg-emerald-50/80 cursor-pointer flex items-center justify-between transition-colors ${
                      searchQuery.trim().toLowerCase() === l.noSurat.toLowerCase()
                        ? 'bg-emerald-50 border-l-4 border-emerald-500 font-bold'
                        : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 pr-2">
                      <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                        <FileText size={14} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-slate-900 text-xs">
                            No. Surat: {l.noSurat}
                          </span>
                          {l.kodeDof && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 font-mono">
                              {l.kodeDof}
                            </span>
                          )}
                        </div>
                        <span className="text-[10.5px] text-slate-500 font-mono truncate block">
                          Tgl: {l.tanggalSurat || '-'} • Req: {l.requestor} ({l.plant}) • Matcode: {l.matcodes.join(', ')}
                        </span>
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-mono font-bold bg-blue-50 text-blue-800 border border-blue-200 shrink-0">
                      {l.count} Permintaan
                    </span>
                  </div>
                ))}
            </div>
          )}
        </div>

        {/* Quick Selection Chips from Transmittal */}
        <div className="space-y-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-slate-300 font-mono flex items-center gap-1 mr-1">
              <FileText size={12} className="text-emerald-400" />
              Pilih No Surat:
            </span>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className={`px-2.5 py-1 rounded-lg text-xs font-mono font-medium border transition-all cursor-pointer flex items-center gap-1 ${
                !searchQuery
                  ? 'bg-emerald-500 text-white border-emerald-400 shadow-sm font-bold'
                  : 'bg-white/10 hover:bg-white/20 text-slate-200 border-white/10'
              }`}
            >
              <span>Semua Surat</span>
              <span className="text-[10px] opacity-75">({records.length})</span>
            </button>
            {availableLetters.map((l) => (
              <button
                key={`chip-letter-${l.noSurat}`}
                type="button"
                onClick={() => setSearchQuery(l.noSurat)}
                title={`No Surat: ${l.noSurat} | Tanggal: ${l.tanggalSurat} | Kode: ${l.kodeDof || '-'}`}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono font-medium border transition-all cursor-pointer flex items-center gap-1.5 ${
                  searchQuery.trim().toLowerCase() === l.noSurat.toLowerCase()
                    ? 'bg-emerald-500 text-white border-emerald-400 shadow-sm font-bold ring-2 ring-emerald-300/40'
                    : 'bg-white/10 hover:bg-white/20 text-slate-200 border-white/10'
                }`}
              >
                <FileText size={11} className="text-emerald-300" />
                <span>No. {l.noSurat}</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-black/25 font-bold">
                  {l.count}
                </span>
              </button>
            ))}
          </div>

          {/* Optional secondary filter chips by Tanggal Surat */}
          {availableDates.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
              <span className="text-slate-400 font-mono flex items-center gap-1 mr-1 text-[10.5px]">
                <Calendar size={11} className="text-slate-400" />
                Filter Tanggal:
              </span>
              {availableDates.map((d) => (
                <button
                  key={`chip-date-${d.date}`}
                  type="button"
                  onClick={() => setSearchQuery(d.date)}
                  className={`px-2 py-0.5 rounded text-[10.5px] font-mono border transition-all cursor-pointer flex items-center gap-1 ${
                    searchQuery.trim().toLowerCase() === d.date.toLowerCase()
                      ? 'bg-blue-600 text-white border-blue-500 font-bold'
                      : 'bg-white/5 hover:bg-white/15 text-slate-300 border-white/10'
                  }`}
                >
                  <span>📅 {d.date}</span>
                  <span className="text-[9.5px] opacity-75">({d.count})</span>
                </button>
              ))}
            </div>
          )}

          {/* Quick-Click Pills for Fast Switching between Matcodes of the Active Search / Filter */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-700/60">
            <span className="text-[11px] text-slate-300 font-mono flex items-center gap-1 mr-1">
              <Tag size={12} className="text-emerald-400" />
              Permintaan PR {searchQuery ? `pada Surat ${searchQuery}` : 'Transmittal'} ({searchResults.length}):
            </span>
            {searchResults.length === 0 ? (
              <span className="text-[11px] text-amber-300 font-mono italic">
                Tidak ada permintaan PR yang cocok dengan no surat / filter "{searchQuery}"
              </span>
            ) : (
              searchResults.map((r) => (
                <button
                  key={`pill-${r.id}-${r.matcode}`}
                  onClick={() => {
                    setSelectedMatcode(r.matcode);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono font-medium border transition-all cursor-pointer flex items-center gap-1.5 ${
                    selectedMatcode === r.matcode
                      ? 'bg-emerald-500 text-white border-emerald-400 shadow-sm font-bold'
                      : 'bg-white/10 hover:bg-white/20 text-slate-200 border-white/10'
                  }`}
                >
                  <span>{r.matcode}</span>
                  <span className="text-[10px] opacity-75">({r.plant})</span>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      {/* CONDITION 1: SEARCH NO SURAT ENTERED BUT NO MATCHING RECORDS IN TRANSMITTAL */}
      {searchQuery.trim().length > 0 && searchResults.length === 0 && (
        <div className="bg-amber-50/90 border border-amber-300 rounded-2xl p-6 text-center space-y-3 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
            <AlertTriangle size={24} />
          </div>
          <div className="space-y-1">
            <h3 className="font-bold text-slate-800 text-base">
              Permintaan PR Tidak Ditemukan untuk No Surat / Filter "{searchQuery}"
            </h3>
            <p className="text-xs text-slate-600 max-w-lg mx-auto">
              Kertas Kerja Transmittal belum memiliki catatan permintaan material dengan Nomor Surat tersebut. Silakan periksa kembali nomor surat atau buat permintaan baru melalui Kertas Kerja Transmittal.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            {onNavigateToTransmittal && (
              <button
                onClick={() => onNavigateToTransmittal()}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors"
              >
                <FileSpreadsheet size={14} />
                Buka Kertas Kerja Transmittal untuk Mengisi Permintaan Baru
              </button>
            )}
            <button
              onClick={() => setSearchQuery('')}
              className="px-4 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
            >
              Tampilkan Semua Surat
            </button>
          </div>
        </div>
      )}

      {/* CONDITION 2: OFFICIAL SURAT HASIL IDENTIFIKASI PR (DISPLAYED WHEN NO SURAT / SEARCH IS ACTIVE) */}
      {searchQuery.trim().length > 0 && searchResults.length > 0 && (
        <div className="bg-white rounded-2xl border-2 border-emerald-600/40 shadow-sm overflow-hidden space-y-0">
          {/* Kop Surat Header */}
          <div className="bg-gradient-to-r from-emerald-900 via-teal-900 to-slate-900 text-white p-5 border-b border-emerald-700/50">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-mono font-bold bg-emerald-400 text-emerald-950">
                    DOKUMEN SURAT RESMI IDENTIFIKASI PR
                  </span>
                  <span className="text-[11px] text-emerald-200 font-mono flex items-center gap-1">
                    <ShieldCheck size={13} className="text-emerald-400" />
                    Sumber: Kertas Kerja Transmittal User
                  </span>
                </div>
                <h2 className="text-lg font-black tracking-tight text-white">
                  SURAT HASIL IDENTIFIKASI PERMINTAAN PURCHASE REQUISITION (PR)
                </h2>
                <p className="text-xs text-emerald-100/90 font-sans">
                  Menampilkan seluruh permintaan material dari Kertas Kerja Transmittal untuk No. Surat <strong className="text-white font-mono underline">{searchResults[0]?.noSurat || searchResults[0]?.noDof || searchQuery}</strong> (Surat Tanggal: {searchResults[0]?.tanggalSurat || '-'})
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  onClick={handleExportSuratPdf}
                  className="px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                  title="Unduh Lembar Dokumen Surat Identifikasi PR ke PDF"
                >
                  <Printer size={15} />
                  <span>Cetak / Ekspor PDF Surat</span>
                </button>
                {onNavigateToTransmittal && (
                  <button
                    onClick={() => onNavigateToTransmittal(selectedMatcode)}
                    className="px-3.5 py-2 bg-white/15 hover:bg-white/25 text-white border border-white/20 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    title="Buka Kertas Kerja Transmittal untuk mengedit data"
                  >
                    <FileSpreadsheet size={15} className="text-emerald-300" />
                    <span>Kertas Kerja Transmittal</span>
                  </button>
                )}
                <button
                  onClick={() => setSearchQuery('')}
                  className="px-2.5 py-2 bg-white/10 hover:bg-white/20 text-slate-300 rounded-xl text-xs font-mono transition-colors cursor-pointer"
                  title="Tampilkan semua surat"
                >
                  <X size={14} />
                </button>
              </div>
            </div>

            {/* Grid Informasi Dokumen Surat */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4 pt-3.5 border-t border-emerald-700/40 text-xs">
              <div className="bg-black/25 p-2.5 rounded-lg">
                <span className="text-[10px] font-mono text-emerald-300 uppercase block">No. Surat Permintaan:</span>
                <span className="font-mono font-bold text-white text-sm">
                  {searchResults[0]?.noSurat || searchResults[0]?.noDof || '-'} ({searchResults[0]?.kodeDof || '-'})
                </span>
              </div>
              <div className="bg-black/25 p-2.5 rounded-lg">
                <span className="text-[10px] font-mono text-emerald-300 uppercase block">Tanggal Surat:</span>
                <span className="font-mono font-bold text-white text-sm">
                  {searchResults[0]?.tanggalSurat || '-'}
                </span>
              </div>
              <div className="bg-black/25 p-2.5 rounded-lg">
                <span className="text-[10px] font-mono text-emerald-300 uppercase block">Unit Peminta / Requestor:</span>
                <span className="font-bold text-white text-sm truncate block">
                  {searchResults[0]?.requestor || 'RENHAR'} • {searchResults[0]?.plant || 'Pusri PIIB'}
                </span>
              </div>
              <div className="bg-black/25 p-2.5 rounded-lg">
                <span className="text-[10px] font-mono text-emerald-300 uppercase block">Total Permintaan PR:</span>
                <span className="font-mono font-bold text-emerald-300 text-sm">
                  {searchResults.length} Item Material ({searchResults.reduce((s, r) => s + r.qor, 0)} Unit QOR)
                </span>
              </div>
            </div>
          </div>

          {/* Tabel Seluruh Permintaan Material dalam Surat Ini */}
          <div className="p-4 bg-slate-50 border-b border-slate-200">
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2">
                <Package size={15} className="text-emerald-700" />
                <h4 className="text-xs font-bold font-mono uppercase tracking-wider text-slate-800">
                  Daftar Permintaan Material dalam Surat Ini ({searchResults.length} Item):
                </h4>
              </div>
              <span className="text-[11px] text-slate-500 font-sans italic hidden sm:inline">
                Klik baris untuk memeriksa detail 6 poin kaidah baku pengadaan di bawah
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-2xs">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 font-mono text-[10.5px] border-b border-slate-200">
                    <th className="py-2.5 px-3 text-center w-10">NO</th>
                    <th className="py-2.5 px-3 min-w-[120px]">MATCODE</th>
                    <th className="py-2.5 px-3 min-w-[200px]">DESKRIPSI MATERIAL & ORDER</th>
                    <th className="py-2.5 px-2 text-center min-w-[70px]">QOR</th>
                    <th className="py-2.5 px-2 text-center min-w-[80px]">QOH (MB52)</th>
                    <th className="py-2.5 px-2 text-center min-w-[90px]">PR JALAN</th>
                    <th className="py-2.5 px-2 text-center min-w-[90px]">PO JALAN</th>
                    <th className="py-2.5 px-2 text-center min-w-[110px]">NO RESERVASI (MB25)</th>
                    <th className="py-2.5 px-2 text-center min-w-[90px]">TGL BUTUH</th>
                    <th className="py-2.5 px-3 text-center min-w-[130px]">USULAN PR (KAIDAH BAKU)</th>
                    <th className="py-2.5 px-3 text-right min-w-[110px]">AKSI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {searchResults.map((item, idx) => {
                    const sugg = generateSuggestionDetails(item.qor, item.qoh, item.qtyPr, item.qtyPo, item.uom);
                    const isSelected = item.matcode === selectedMatcode;
                    const usulanQty = item.qoh > 0 ? sugg.sisaPr : sugg.safeQor;

                    return (
                      <tr
                        key={`surat-item-${item.id}`}
                        onClick={() => setSelectedMatcode(item.matcode)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-emerald-50/90 font-medium ring-2 ring-inset ring-emerald-500'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-500">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                          <span className={`px-2 py-0.5 rounded border inline-block ${
                            isSelected
                              ? 'bg-emerald-600 text-white border-emerald-700 shadow-2xs font-black'
                              : 'bg-slate-100 text-slate-800 border-slate-200'
                          }`}>
                            {item.matcode}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <p className="font-semibold text-slate-900 truncate max-w-xs" title={item.desc}>
                            {item.desc}
                          </p>
                          <div className="flex items-center gap-2 text-[10px] text-slate-500 font-mono mt-0.5">
                            <span>Order: {item.noOrder || '-'}</span>
                            <span>• Eq: {item.equipment || '-'}</span>
                            <span>• Plant: {item.plant}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono font-bold text-slate-900">
                          {item.qor} <span className="text-[10px] font-normal text-slate-500">{item.uom}</span>
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono">
                          <span className={`px-1.5 py-0.5 rounded text-[11px] font-bold ${
                            item.qoh > 0 ? 'bg-emerald-100 text-emerald-800 font-black' : 'text-slate-400'
                          }`}>
                            {item.qoh} {item.uom}
                          </span>
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono text-[11px]">
                          {item.qtyPr > 0 ? (
                            <span className="text-amber-800 font-bold bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                              {item.qtyPr} {item.uom}
                            </span>
                          ) : (
                            <span className="text-slate-400">0</span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono text-[11px]">
                          {item.qtyPo > 0 ? (
                            <span className="text-blue-800 font-bold bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                              {item.qtyPo} {item.uom}
                            </span>
                          ) : (
                            <span className="text-slate-400">0</span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono text-[11px]">
                          {item.noReservasi && item.noReservasi.trim() !== '-' ? (
                            <span className="text-purple-800 font-bold bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200">
                              {item.noReservasi}
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono text-[11px] text-slate-600">
                          {item.tglButuh || '-'}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono">
                          <span className={`px-2.5 py-1 rounded text-xs font-black block ${
                            sugg.sisaPr === 0
                              ? 'bg-purple-100 text-purple-900 border border-purple-200'
                              : 'bg-emerald-600 text-white shadow-2xs'
                          }`}>
                            {usulanQty} {item.uom}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            onClick={() => setSelectedMatcode(item.matcode)}
                            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-emerald-600 text-white shadow-2xs font-bold'
                                : 'bg-slate-100 hover:bg-emerald-600 hover:text-white text-slate-700'
                            }`}
                          >
                            {isSelected ? 'Sedang Diperiksa' : 'Bedah 6 Poin'}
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
      )}

      {/* BANNER WHEN TRANSMITTAL WORKSHEET IS EMPTY */}
      {records.length === 0 && (
        <div className="bg-white rounded-2xl border-2 border-dashed border-slate-200 p-8 text-center space-y-3.5 shadow-2xs">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto border border-emerald-200">
            <FileSpreadsheet size={28} />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h4 className="text-base font-bold text-slate-800 font-sans">
              Kertas Kerja Transmittal Masih Kosong
            </h4>
            <p className="text-xs text-slate-500 leading-relaxed font-sans">
              Belum ada matcode permintaan PR yang diinputkan. Silakan input matcode pada Kertas Kerja Transmittal terlebih dahulu untuk menerbitkan Surat Hasil Identifikasi PR.
            </p>
          </div>
          {onNavigateToTransmittal && (
            <button
              type="button"
              onClick={() => onNavigateToTransmittal()}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-mono font-bold inline-flex items-center gap-2 shadow-xs cursor-pointer transition-all active:scale-95"
            >
              <Plus size={14} />
              <span>Buka Transmittal & Input Matcode</span>
            </button>
          )}
        </div>
      )}

      {/* TIP BANNER WHEN NO SPECIFIC NO SURAT IS SEARCHED */}
      {!searchQuery.trim() && records.length > 0 && (
        <div className="bg-slate-100/90 border border-slate-300/80 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-700">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
              <FileText size={16} />
            </div>
            <div>
              <p className="font-semibold text-slate-800">
                Mode Tinjauan Semua Permintaan Transmittal ({records.length} Item Terdata)
              </p>
              <p className="text-[11.5px] text-slate-500">
                Ketik Nomor Surat pada kolom pencarian di atas atau klik salah satu chip No. Surat untuk menampilkan lembar Surat Hasil Identifikasi PR resmi.
              </p>
            </div>
          </div>
          {availableLetters.length > 0 && (
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[11px] text-slate-500 font-mono">Buka Surat:</span>
              <button
                type="button"
                onClick={() => setSearchQuery(availableLetters[0].noSurat)}
                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-mono font-bold cursor-pointer transition-colors shadow-2xs flex items-center gap-1"
              >
                <FileText size={12} />
                <span>No. {availableLetters[0].noSurat}</span>
                <span className="text-[10px] opacity-80">({availableLetters[0].count} Item)</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* ACTIVE MATCODE INSPECTION RESULT CONTAINER */}
      {currentRecord && currentSuggestion && (
        <div className="space-y-4">
          {/* Main Inspection Card */}
          <div className="bg-white rounded-2xl border border-slate-300 shadow-sm overflow-hidden">
            {/* Header Strip with Matcode and Specifications */}
            <div className="bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 text-white p-5 border-b border-slate-700">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono uppercase tracking-widest text-emerald-400 font-bold">
                      HASIL IDENTIFIKASI MATCODE:
                    </span>
                    <span className="px-3 py-1 bg-emerald-500 text-slate-950 font-mono font-black text-sm rounded-lg shadow-sm">
                      {currentRecord.matcode}
                    </span>
                    <button
                      onClick={() => handleCopyText(currentRecord.matcode, 'Matcode disalin!')}
                      className="p-1 rounded bg-white/10 hover:bg-white/20 text-slate-300 cursor-pointer transition-colors"
                      title="Salin Matcode"
                    >
                      <Copy size={13} />
                    </button>
                    <div className="flex items-center gap-1 bg-blue-500/20 border border-blue-400/30 rounded px-2 py-0.5 text-[11px] font-mono">
                      <span className="text-blue-300">Plant:</span>
                      <select
                        value={PLANT_OPTIONS.includes(currentRecord.plant) ? currentRecord.plant : 'Pusri PIIB'}
                        onChange={(e) => handleUpdateRecordField(currentRecord.id, 'plant', e.target.value)}
                        className="bg-transparent text-white font-semibold outline-none cursor-pointer text-[11px]"
                        title="Ubah Plant"
                      >
                        {PLANT_OPTIONS.map((p) => (
                          <option key={`banner-plant-${p}`} value={p} className="bg-slate-800 text-white">
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-purple-500/20 text-purple-300 border border-purple-400/30">
                      ABC: {currentRecord.abc}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-amber-500/20 text-amber-300 border border-amber-400/30">
                      MRP: {currentRecord.mrpType}
                    </span>
                    <span className="px-2.5 py-0.5 rounded text-[11px] font-mono bg-emerald-500/25 text-emerald-300 border border-emerald-400/40 font-bold flex items-center gap-1">
                      <Calendar size={11} /> Surat: {currentRecord.tanggalSurat}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white tracking-wide">
                    {currentRecord.desc}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300 font-mono pt-0.5">
                    <span>Equipment: <strong className="text-white">{currentRecord.equipment}</strong></span>
                    <span>• No Order: <strong className="text-white">{currentRecord.noOrder}</strong></span>
                    <span>• No DOF: <strong className="text-white">{currentRecord.noDof}</strong> ({currentRecord.kodeDof})</span>
                    <span>• Tgl Surat: <strong className="text-white">{currentRecord.tanggalSurat}</strong></span>
                    <span>• Agreement: <strong className="text-white">{currentRecord.agreement || '-'}</strong></span>
                    <span>• No Reservasi (MB25): <strong className="text-purple-300">{currentRecord.noReservasi || '-'}</strong></span>
                  </div>
                </div>

                <div className="text-left lg:text-right shrink-0 bg-white/10 p-3 rounded-xl border border-white/15">
                  <span className="text-[10px] font-mono text-slate-300 uppercase block">Rekomendasi Penerbitan PR:</span>
                  <div className="text-xl font-black font-mono text-emerald-400">
                    {currentSuggestion.safeQoh > 0
                      ? `${currentSuggestion.sisaPr} ${currentRecord.uom}`
                      : `${currentSuggestion.safeQor} ${currentRecord.uom}`}
                  </div>
                  <span className="text-[10.5px] text-slate-300 block font-mono">
                    {currentSuggestion.sisaPr === 0
                      ? 'Kebutuhan terpenuhi penuh oleh QOH'
                      : `Sisa kebutuhan: ${currentSuggestion.sisaPr} ${currentRecord.uom}`}
                  </span>
                </div>
              </div>
            </div>

            {/* 4 Core Pillars KPI Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-y md:divide-y-0 divide-slate-200 bg-slate-50 border-b border-slate-200">
              {/* QOR */}
              <div className="p-4 space-y-1">
                <span className="text-[10.5px] font-mono font-bold text-slate-500 uppercase tracking-wider block">
                  1. QOR (Permintaan)
                </span>
                <div className="flex items-baseline gap-1.5">
                  <span className="text-2xl font-black font-mono text-slate-900">{currentRecord.qor}</span>
                  <span className="text-xs font-mono text-slate-500">{currentRecord.uom}</span>
                </div>
                <p className="text-[10.5px] text-slate-500">Jumlah kuantitas yang diajukan oleh unit kerja/requester.</p>
              </div>

              {/* QOH */}
              <div className="p-4 space-y-1 bg-white">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-mono font-bold text-slate-500 uppercase tracking-wider block">
                    2. QOH (Gudang MB52)
                  </span>
                  <span className={`px-1.5 py-0.2 rounded text-[9.5px] font-mono font-bold ${
                    currentRecord.qoh > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {currentRecord.qoh > 0 ? 'Ada Stok' : 'Stok Kosong'}
                  </span>
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className={`text-2xl font-black font-mono ${currentRecord.qoh > 0 ? 'text-emerald-700' : 'text-slate-800'}`}>
                    {currentRecord.qoh}
                  </span>
                  <span className="text-xs font-mono text-slate-500">{currentRecord.uom}</span>
                </div>
                <p className="text-[10.5px] text-slate-500">
                  {currentRecord.qoh > 0 ? 'Wajib memanfaatkan stok ini terlebih dahulu.' : 'Tidak ada saldo fisik di gudang saat ini.'}
                </p>
              </div>

              {/* PR BERJALAN */}
              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-mono font-bold text-slate-500 uppercase tracking-wider block">
                    3. PR Berjalan (ME5A)
                  </span>
                  {currentRecord.qtyPr > 0 && (
                    <span className="px-1.5 py-0.2 rounded text-[9.5px] font-mono font-bold bg-amber-100 text-amber-900 border border-amber-200">
                      Outstanding
                    </span>
                  )}
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className={`text-2xl font-black font-mono ${currentRecord.qtyPr > 0 ? 'text-amber-700' : 'text-slate-700'}`}>
                    {currentRecord.qtyPr}
                  </span>
                  <span className="text-xs font-mono text-slate-500">{currentRecord.uom}</span>
                </div>
                <p className="text-[10px] text-slate-500">
                  {currentRecord.qtyPr > 0 ? 'Dokumen PR sedang proses di pengadaan.' : 'Tidak terdapat PR outstanding.'}
                </p>

                {/* Edit Qty PR & No PR Manually */}
                <div className="pt-1.5 border-t border-slate-200/60 flex items-center gap-1.5 text-[11px]">
                  <div className="flex-1 min-w-0">
                    <span className="text-[9px] font-mono text-slate-400 block">NO PR:</span>
                    <input
                      type="text"
                      value={currentRecord.noPr ?? ''}
                      onChange={(e) => handleUpdateRecordField(currentRecord.id, 'noPr', e.target.value)}
                      placeholder="1000..."
                      className="w-full text-xs font-mono bg-white border border-slate-200 rounded px-1.5 py-0.5 focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <span className="text-[9px] font-mono text-slate-400 block">QTY PR:</span>
                    <input
                      type="number"
                      min="0"
                      value={currentRecord.qtyPr}
                      onChange={(e) => handleUpdateRecordField(currentRecord.id, 'qtyPr', Math.max(0, parseInt(e.target.value, 10) || 0))}
                      className="w-16 text-xs font-mono font-bold bg-amber-50/50 border border-amber-300 rounded px-1.5 py-0.5 text-center text-amber-950 focus:border-amber-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* PO BERJALAN */}
              <div className="p-4 space-y-2 bg-white">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-mono font-bold text-slate-500 uppercase tracking-wider block">
                    4. PO Berjalan (ME2N)
                  </span>
                  {currentRecord.qtyPo > 0 && (
                    <span className="px-1.5 py-0.2 rounded text-[9.5px] font-mono font-bold bg-blue-100 text-blue-900 border border-blue-200">
                      Menunggu Kirim
                    </span>
                  )}
                </div>
                <div className="flex items-baseline gap-1.5">
                  <span className={`text-2xl font-black font-mono ${currentRecord.qtyPo > 0 ? 'text-blue-700' : 'text-slate-700'}`}>
                    {currentRecord.qtyPo}
                  </span>
                  <span className="text-xs font-mono text-slate-500">{currentRecord.uom}</span>
                </div>
                <p className="text-[10px] text-slate-500">
                  {currentRecord.qtyPo > 0 ? 'PO sudah terbit ke vendor.' : 'Tidak terdapat PO berjalan.'}
                </p>

                {/* Edit Qty PO & No PO Manually */}
                <div className="pt-1.5 border-t border-slate-200/60 flex items-center gap-1.5 text-[11px]">
                  <div className="flex-1 min-w-0">
                    <span className="text-[9px] font-mono text-slate-400 block">NO PO:</span>
                    <input
                      type="text"
                      value={currentRecord.noPo ?? ''}
                      onChange={(e) => handleUpdateRecordField(currentRecord.id, 'noPo', e.target.value)}
                      placeholder="4500..."
                      className="w-full text-xs font-mono bg-white border border-slate-200 rounded px-1.5 py-0.5 focus:border-blue-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <span className="text-[9px] font-mono text-slate-400 block">QTY PO:</span>
                    <input
                      type="number"
                      min="0"
                      value={currentRecord.qtyPo}
                      onChange={(e) => handleUpdateRecordField(currentRecord.id, 'qtyPo', Math.max(0, parseInt(e.target.value, 10) || 0))}
                      className="w-16 text-xs font-mono font-bold bg-blue-50/50 border border-blue-300 rounded px-1.5 py-0.5 text-center text-blue-950 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* FORMULASI SUGGESTION SESUAI KAIDAH BAKU */}
            <div className="p-5 space-y-4">
              <div className="p-4 bg-gradient-to-br from-emerald-50/90 via-teal-50/40 to-slate-50 border-2 border-emerald-300 rounded-xl space-y-3 shadow-2xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-emerald-200 pb-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="text-emerald-700" size={17} />
                    <h4 className="font-bold text-sm text-emerald-950 font-mono">
                      Kaidah & Rekomendasi Alur Baku Pengadaan (Suggestion):
                    </h4>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleCopyText(currentSuggestion.fullSummaryText, 'Rekomendasi berhasil disalin!')}
                      className="px-2.5 py-1 bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 rounded text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                      title="Salin teks rekomendasi untuk memo dinas / transmittal"
                    >
                      {copiedToast ? <Check size={12} className="text-emerald-700" /> : <Copy size={12} />}
                      {copiedToast ? 'Tersalin!' : 'Salin Rekomendasi'}
                    </button>
                    <span className="px-2 py-0.5 rounded bg-emerald-600 text-white text-xs font-mono font-bold shadow-2xs">
                      Usulan PR: {currentSuggestion.safeQoh > 0 ? currentSuggestion.sisaPr : currentSuggestion.safeQor} {currentRecord.uom}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs text-slate-800 leading-relaxed">
                  {/* Point 1: QOH */}
                  <div className="p-2.5 bg-white/90 rounded-lg border border-emerald-200">
                    <span className="font-bold text-emerald-950 flex items-center gap-1.5 mb-0.5">
                      <span className="w-4 h-4 rounded-full bg-emerald-600 text-white text-[10px] flex items-center justify-center font-mono">1</span>
                      Pemanfaatan QOH:
                    </span>
                    <p className="text-slate-700 pl-5">
                      {currentSuggestion.qohSuggestion}
                    </p>
                  </div>

                  {/* Point 2: PR/PO Berjalan Confirmation */}
                  {currentSuggestion.hasPrPo && currentSuggestion.prPoMainNotice && (
                    <div className="p-2.5 bg-amber-50/80 rounded-lg border border-amber-300 space-y-1.5">
                      <span className="font-bold text-amber-950 flex items-center gap-1.5">
                        <span className="w-4 h-4 rounded-full bg-amber-600 text-white text-[10px] flex items-center justify-center font-mono">2</span>
                        Konfirmasi PR Berjalan / PO Berjalan:
                      </span>
                      <p className="text-amber-950 font-medium pl-5">
                        {currentSuggestion.prPoMainNotice}
                      </p>
                      <div className="pl-9 space-y-1 text-slate-700 text-[11px] border-t border-amber-200/60 pt-1.5">
                        {currentSuggestion.prPoSubPoints.map((sub, sIdx) => (
                          <div key={sIdx} className="flex items-start gap-1.5">
                            <span className="text-amber-700 font-bold shrink-0 leading-tight">•</span>
                            <span className={sIdx === 1 ? 'font-semibold text-emerald-950' : 'text-slate-800'}>
                              {sub}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 6 Poin Rekap Analisis Identifikasi */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5 font-mono">
                    <FileText size={14} className="text-blue-600" />
                    Poin Detail Rekap Hasil Analisis Identifikasi ({currentRecord.hasilIdentifikasi.length} Poin):
                  </span>
                  <span className="text-[10.5px] font-mono text-slate-500">
                    No Order: {currentRecord.noOrder}
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                  {currentRecord.hasilIdentifikasi.map((point, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 bg-white rounded-lg border border-slate-200 text-slate-700 text-[11px] flex items-start gap-2 shadow-2xs"
                    >
                      <span className="w-4 h-4 rounded-full bg-blue-100 text-blue-800 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <p className="leading-relaxed">{point}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Cross-Plant Inventory Availability Check */}
              {crossPlantStocks.length > 0 && (
                <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-xl space-y-2 text-xs text-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-blue-950 flex items-center gap-1.5">
                      <Building2 size={15} className="text-blue-600" />
                      Ketersediaan Stok di Pabrik Lain (Potensi Inter-Plant Transfer):
                    </span>
                    <span className="text-[10.5px] font-mono text-blue-800 font-bold bg-blue-100 px-2 py-0.5 rounded">
                      {crossPlantStocks.length} Pabrik Memiliki Stok
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {crossPlantStocks.map((stock) => (
                      <div key={stock.plantId} className="p-2 bg-white rounded-lg border border-blue-200/80">
                        <span className="font-bold text-slate-800 block text-[11px]">{stock.plantName}</span>
                        <div className="flex items-baseline justify-between mt-1">
                          <span className="text-[10px] text-slate-500 font-mono">Saldo Fisik:</span>
                          <span className="font-mono font-bold text-emerald-700 text-xs">{stock.onHand} {currentRecord.uom}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FILTER CONTROLS & TABLE OF ALL IDENTIFICATION RECORDS */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden space-y-0">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                <Layers size={16} className="text-slate-600" />
                Daftar Riwayat Identifikasi Permintaan PR
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                {searchQuery ? `Surat: ${searchQuery}` : 'Semua Surat'} ({searchResults.length}/{records.length})
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Menampilkan {searchResults.length} dari {records.length} item permintaan PR {searchQuery ? `berdasarkan Nomor Surat "${searchQuery}"` : '(seluruh surat dari Transmittal)'}. Klik baris untuk memeriksa Matcode secara mendalam.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSapModalInitialTab('mb25');
                setShowSapUpdateModal(true);
              }}
              className="px-2.5 py-1 bg-purple-50 hover:bg-purple-100 text-purple-900 border border-purple-200 rounded-lg text-xs font-mono font-semibold cursor-pointer flex items-center gap-1 shadow-2xs"
              title="Update Data SAP MB52, ME54, ME2N, dan MB25 (No Reservasi)"
            >
              <Database size={12} className="text-purple-700" />
              <span>Update SAP (MB25/52/54/2N)</span>
            </button>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-xs font-mono font-semibold cursor-pointer flex items-center gap-1 shadow-2xs"
                title="Hapus filter surat dan tampilkan semua"
              >
                <X size={12} />
                <span>Reset Filter Surat ({records.length} Item)</span>
              </button>
            )}

            {/* Plant filter */}
            <div className="flex items-center gap-1 bg-white px-2 py-1 rounded-lg border border-slate-200 text-xs">
              <Building2 size={13} className="text-slate-400" />
              <select
                value={plantFilter}
                onChange={(e) => setPlantFilter(e.target.value)}
                className="bg-transparent border-none text-slate-700 text-xs font-medium focus:outline-none"
              >
                {plantOptions.map((p) => (
                  <option key={p} value={p}>{p === 'ALL' ? 'Semua Plant' : p}</option>
                ))}
              </select>
            </div>

            {/* Status quick tabs */}
            <div className="flex bg-slate-200/70 p-0.5 rounded-lg text-[11px] font-medium">
              <button
                onClick={() => setStatusFilter('ALL')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  statusFilter === 'ALL' ? 'bg-white text-slate-900 shadow-2xs font-bold' : 'text-slate-600'
                }`}
              >
                Semua
              </button>
              <button
                onClick={() => setStatusFilter('WITH_QOH')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  statusFilter === 'WITH_QOH' ? 'bg-white text-emerald-800 shadow-2xs font-bold' : 'text-slate-600'
                }`}
              >
                Ada QOH
              </button>
              <button
                onClick={() => setStatusFilter('WITH_PR_PO')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  statusFilter === 'WITH_PR_PO' ? 'bg-white text-amber-800 shadow-2xs font-bold' : 'text-slate-600'
                }`}
              >
                Ada PR/PO
              </button>
              <button
                onClick={() => setStatusFilter('PR_ZERO')}
                className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                  statusFilter === 'PR_ZERO' ? 'bg-white text-purple-800 shadow-2xs font-bold' : 'text-slate-600'
                }`}
              >
                PR = 0
              </button>
            </div>
          </div>
        </div>

        {/* Responsive Table with Analysis and Working Sheet Values */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse font-sans">
            <thead>
              <tr className="bg-slate-100/80 border-b border-slate-200 text-slate-600 font-mono text-[10.5px]">
                <th className="py-2.5 px-3 min-w-[110px]">MATCODE</th>
                <th className="py-2.5 px-3 min-w-[180px]">DESKRIPSI MATERIAL</th>
                <th className="py-2.5 px-3 min-w-[130px]">PLANT / EQ</th>
                <th className="py-2.5 px-2 text-center min-w-[110px]">NO SURAT</th>
                <th className="py-2.5 px-2 text-center min-w-[100px]">TGL SURAT</th>
                <th className="py-2.5 px-2 text-center min-w-[70px]">QOR</th>
                <th className="py-2.5 px-2 text-center min-w-[80px]">QOH (MB52)</th>
                <th className="py-2.5 px-2 text-center min-w-[100px]">NO PR</th>
                <th className="py-2.5 px-2 text-center min-w-[90px]">QTY PR</th>
                <th className="py-2.5 px-2 text-center min-w-[100px]">NO PO</th>
                <th className="py-2.5 px-2 text-center min-w-[90px]">QTY PO</th>
                <th className="py-2.5 px-2 text-center min-w-[125px] text-purple-900 bg-purple-50/70">NO RESERVASI (MB25)</th>
                <th className="py-2.5 px-3 min-w-[340px]">REKAP / HASIL IDENTIFIKASI (ANALYSIS)</th>
                <th className="py-2.5 px-2 text-center min-w-[100px]">USULAN PR</th>
                <th className="py-2.5 px-3 text-right min-w-[110px]">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {searchResults.length === 0 ? (
                <tr>
                  <td colSpan={15} className="py-8 text-center text-slate-400 font-mono">
                    Tidak ada catatan yang cocok dengan filter atau nomor surat "{searchQuery}".
                  </td>
                </tr>
              ) : (
                paginatedResults.map((item) => {
                  const sugg = generateSuggestionDetails(item.qor, item.qoh, item.qtyPr, item.qtyPo, item.uom);
                  const isSelected = item.matcode === selectedMatcode;

                  return (
                    <tr
                      key={item.id}
                      onClick={() => {
                        setSelectedMatcode(item.matcode);
                      }}
                      className={`hover:bg-emerald-50/50 cursor-pointer transition-colors ${
                        isSelected ? 'bg-emerald-50/80 ring-1 ring-inset ring-emerald-400 font-medium' : ''
                      }`}
                    >
                      {/* MATCODE */}
                      <td className="py-2 px-3 font-mono font-bold text-slate-900 align-top">
                        <div className="flex items-center gap-1.5">
                          <span className={`px-2 py-0.5 rounded border text-center ${
                            isSelected
                              ? 'bg-emerald-600 text-white border-emerald-700 shadow-2xs font-black'
                              : 'bg-slate-100 text-slate-900 border-slate-200'
                          }`}>
                            {item.matcode}
                          </span>
                          {isSelected && (
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-mono bg-emerald-100 text-emerald-800 font-bold border border-emerald-300 whitespace-nowrap">
                              Diperiksa
                            </span>
                          )}
                        </div>
                      </td>

                      {/* DESKRIPSI */}
                      <td className="py-2 px-3 max-w-xs align-top">
                        <p className="truncate font-semibold text-slate-800" title={item.desc}>
                          {item.desc}
                        </p>
                        <span className="text-[10px] text-slate-400 font-mono block">Order: {item.noOrder}</span>
                      </td>

                      {/* PLANT / EQ */}
                      <td className="py-2 px-3 text-slate-600 text-[11px] align-top">
                        <select
                          value={PLANT_OPTIONS.includes(item.plant) ? item.plant : 'Pusri PIIB'}
                          onChange={(e) => handleUpdateRecordField(item.id, 'plant', e.target.value)}
                          className="w-28 px-1.5 py-0.5 bg-slate-50 hover:bg-white border border-slate-200 hover:border-blue-400 focus:border-blue-600 rounded text-[11px] font-semibold text-slate-800 cursor-pointer outline-none block truncate mb-0.5"
                          title="Ubah Plant"
                        >
                          {PLANT_OPTIONS.map((p) => (
                            <option key={`table-plant-${item.id}-${p}`} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                        <span className="text-[10px] text-slate-400 font-mono block truncate max-w-[130px]">{item.equipment}</span>
                      </td>

                      {/* NO SURAT */}
                      <td className="py-2 px-2 text-center align-top whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const letterNum = item.noSurat || item.noDof;
                            if (letterNum) setSearchQuery(letterNum);
                          }}
                          className="px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-bold font-mono text-[10.5px] border border-emerald-200 hover:border-emerald-400 inline-flex items-center gap-1 cursor-pointer transition-colors"
                          title="Klik untuk memfilter berdasarkan Nomor Surat ini"
                        >
                          <FileText size={10} className="text-emerald-600" />
                          <span>{item.noSurat || item.noDof || '-'}</span>
                        </button>
                      </td>

                      {/* TGL SURAT */}
                      <td className="py-2 px-2 text-center align-top whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (item.tanggalSurat) setSearchQuery(item.tanggalSurat);
                          }}
                          className="px-2 py-0.5 rounded bg-blue-50 hover:bg-emerald-100 text-blue-800 hover:text-emerald-900 font-bold font-mono text-[10.5px] border border-blue-200 hover:border-emerald-400 inline-flex items-center gap-1 cursor-pointer transition-colors"
                          title="Klik untuk membuka lembar Surat Tanggal ini"
                        >
                          <Calendar size={10} className="text-blue-600" />
                          <span>{item.tanggalSurat || '-'}</span>
                        </button>
                      </td>

                      {/* QOR */}
                      <td className="py-2 px-2 text-center font-mono font-bold text-slate-900 align-top">
                        {item.qor} <span className="text-[10px] font-normal text-slate-500">{item.uom}</span>
                      </td>

                      {/* QOH */}
                      <td className="py-2 px-2 text-center font-mono align-top">
                        <span className={`px-1.5 py-0.5 rounded text-[11px] font-bold ${
                          item.qoh > 0 ? 'bg-emerald-100 text-emerald-800' : 'text-slate-400'
                        }`}>
                          {item.qoh}
                        </span>
                      </td>

                      {/* NO PR (EDITABLE) */}
                      <td className="py-2 px-2 text-center align-top" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="text"
                          value={item.noPr ?? ''}
                          onChange={(e) => handleUpdateRecordField(item.id, 'noPr', e.target.value)}
                          placeholder="-"
                          className="w-20 text-[11px] font-mono text-center bg-white border border-slate-200 rounded px-1 py-0.5 focus:border-amber-400 focus:outline-none"
                          title="Nomor PR Berjalan (Dapat diedit manual)"
                        />
                      </td>

                      {/* QTY PR (EDITABLE) */}
                      <td className="py-2 px-2 text-center align-top" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1">
                          <input
                            type="number"
                            min="0"
                            value={item.qtyPr}
                            onChange={(e) =>
                              handleUpdateRecordField(item.id, 'qtyPr', Math.max(0, parseInt(e.target.value, 10) || 0))
                            }
                            className={`w-14 text-[11px] font-mono font-bold text-center border rounded px-1 py-0.5 focus:outline-none ${
                              item.qtyPr > 0
                                ? 'bg-amber-50 border-amber-300 text-amber-950 font-black'
                                : 'bg-white border-slate-200 text-slate-500'
                            }`}
                            title="Kuantitas PR Berjalan (Dapat diedit manual)"
                          />
                        </div>
                      </td>

                      {/* NO PO (EDITABLE) */}
                      <td className="py-2 px-2 text-center align-top" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="text"
                          value={item.noPo ?? ''}
                          onChange={(e) => handleUpdateRecordField(item.id, 'noPo', e.target.value)}
                          placeholder="-"
                          className="w-20 text-[11px] font-mono text-center bg-white border border-slate-200 rounded px-1 py-0.5 focus:border-blue-400 focus:outline-none"
                          title="Nomor PO Berjalan (Dapat diedit manual)"
                        />
                      </td>

                      {/* QTY PO (EDITABLE) */}
                      <td className="py-2 px-2 text-center align-top" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1">
                          <input
                            type="number"
                            min="0"
                            value={item.qtyPo}
                            onChange={(e) =>
                              handleUpdateRecordField(item.id, 'qtyPo', Math.max(0, parseInt(e.target.value, 10) || 0))
                            }
                            className={`w-14 text-[11px] font-mono font-bold text-center border rounded px-1 py-0.5 focus:outline-none ${
                              item.qtyPo > 0
                                ? 'bg-blue-50 border-blue-300 text-blue-950 font-black'
                                : 'bg-white border-slate-200 text-slate-500'
                            }`}
                            title="Kuantitas PO Berjalan (Dapat diedit manual)"
                          />
                        </div>
                      </td>

                      {/* NO RESERVASI (MB25 - EDITABLE) */}
                      <td className="py-2 px-2 text-center align-top bg-purple-50/30" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="text"
                          value={item.noReservasi ?? ''}
                          onChange={(e) => handleUpdateRecordField(item.id, 'noReservasi', e.target.value)}
                          placeholder="-"
                          className={`w-24 text-[11px] font-mono text-center border rounded px-1.5 py-0.5 focus:outline-none ${
                            item.noReservasi && item.noReservasi.trim() !== '' && item.noReservasi.trim() !== '-'
                              ? 'bg-purple-50 border-purple-300 text-purple-950 font-bold'
                              : 'bg-white border-slate-200 text-slate-600 focus:border-purple-400'
                          }`}
                          title="No Reservasi dari SAP MB25 (otomatis ditarik atau diedit manual)"
                        />
                      </td>

                      {/* REKAP / HASIL IDENTIFIKASI (ANALYSIS) */}
                      <td className="py-2 px-3 align-top">
                        <div className="space-y-1 text-[10.5px]">
                          <div className="bg-slate-50 border border-slate-200 rounded p-1.5 space-y-0.5">
                            {item.hasilIdentifikasi && item.hasilIdentifikasi.length > 0 ? (
                              item.hasilIdentifikasi.map((pt, pIdx) => (
                                <div key={pIdx} className="flex items-start gap-1 leading-tight text-slate-700">
                                  <span className="text-blue-600 font-bold shrink-0">•</span>
                                  <span>{pt}</span>
                                </div>
                              ))
                            ) : (
                              <span className="text-slate-400 italic">Analisis belum terkomputasi</span>
                            )}
                          </div>

                          {/* Kaidah Suggestion Notice */}
                          <div className="bg-emerald-50/70 border border-emerald-200 rounded p-1.5 text-[10px] space-y-0.5">
                            <span className="font-bold text-emerald-950 block">
                              Saran Pengadaan:
                            </span>
                            <p className="text-slate-700 leading-tight">
                              {sugg.qohSuggestion}
                            </p>
                            {sugg.hasPrPo && sugg.prPoMainNotice && (
                              <p className="text-amber-900 font-medium leading-tight pt-0.5 border-t border-emerald-100">
                                {sugg.prPoMainNotice}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* USULAN PR */}
                      <td className="py-2 px-2 text-center font-mono align-top">
                        <span className={`px-2 py-1 rounded text-[11px] font-bold block ${
                          sugg.sisaPr === 0
                            ? 'bg-purple-100 text-purple-900 border border-purple-200'
                            : 'bg-emerald-600 text-white shadow-2xs'
                        }`}>
                          {item.qoh > 0 ? sugg.sisaPr : sugg.safeQor} {item.uom}
                        </span>
                      </td>

                      {/* AKSI */}
                      <td className="py-2 px-3 text-right align-top" onClick={(e) => e.stopPropagation()}>
                        <div className="flex flex-col gap-1 items-end">
                          <button
                            onClick={() => {
                              setSelectedMatcode(item.matcode);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className={`w-full px-2 py-1 rounded text-[10.5px] font-semibold transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-emerald-600 text-white shadow-2xs font-bold'
                                : 'bg-slate-100 hover:bg-emerald-600 hover:text-white text-slate-700'
                            }`}
                          >
                            {isSelected ? 'Sedang Diperiksa' : 'Inspeksi'}
                          </button>
                          {onNavigateToTransmittal && (
                            <button
                              onClick={() => onNavigateToTransmittal(item.matcode)}
                              className="w-full px-2 py-1 bg-blue-50 hover:bg-blue-600 hover:text-white text-blue-700 rounded text-[10.5px] font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1"
                              title="Buka Kertas Kerja Transmittal PR"
                            >
                              <FileSpreadsheet size={10} />
                              <span>Kertas Kerja</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Toolbar */}
        {searchResults.length > 0 && (
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
            <div className="flex items-center gap-2 font-mono">
              <span>Menampilkan</span>
              <span className="font-bold text-slate-800">
                {pageSize >= 9999 ? 1 : Math.min((currentPage - 1) * pageSize + 1, searchResults.length)}
              </span>
              <span>-</span>
              <span className="font-bold text-slate-800">
                {pageSize >= 9999 ? searchResults.length : Math.min(currentPage * pageSize, searchResults.length)}
              </span>
              <span>dari</span>
              <span className="font-bold text-emerald-700">{searchResults.length}</span>
              <span>item PR</span>
            </div>

            <div className="flex items-center gap-3">
              {/* Page size selector */}
              <div className="flex items-center gap-1.5 font-mono text-xs">
                <span>Per hal:</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="bg-white border border-slate-300 rounded px-2 py-1 font-bold text-slate-700 focus:outline-none focus:border-emerald-500 cursor-pointer shadow-2xs"
                >
                  <option value={15}>15</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={99999}>Semua</option>
                </select>
              </div>

              {/* Navigation buttons */}
              {pageSize < 9999 && totalPages > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="px-2.5 py-1 bg-white border border-slate-300 rounded text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 cursor-pointer transition-colors shadow-2xs"
                  >
                    Sebelumnya
                  </button>

                  <span className="font-mono text-xs px-2 font-bold text-slate-700">
                    {currentPage} / {totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="px-2.5 py-1 bg-white border border-slate-300 rounded text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 cursor-pointer transition-colors shadow-2xs"
                  >
                    Selanjutnya
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* MODAL SIMULASI KUSTOM */}
      {showCustomSimModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-300 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Sliders size={18} className="text-emerald-600" />
                <h3 className="font-bold text-slate-900 text-sm">
                  Simulasi Identifikasi Permintaan PR Bebas
                </h3>
              </div>
              <button
                onClick={() => setShowCustomSimModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Masukkan angka simulasi untuk menguji penerapan aturan baku pengadaan secara real-time.
            </p>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Matcode</label>
                  <input
                    type="text"
                    value={simMatcode}
                    onChange={(e) => setSimMatcode(e.target.value)}
                    className="w-full text-xs font-mono p-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Satuan (UOM)</label>
                  <input
                    type="text"
                    value={simUom}
                    onChange={(e) => setSimUom(e.target.value)}
                    className="w-full text-xs font-mono p-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">Deskripsi Material</label>
                <input
                  type="text"
                  value={simDesc}
                  onChange={(e) => setSimDesc(e.target.value)}
                  className="w-full text-xs p-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="text-[10.5px] font-bold text-slate-700 block mb-1">QOR (Minta)</label>
                  <input
                    type="number"
                    value={simQor}
                    onChange={(e) => setSimQor(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full text-xs font-mono p-2 border border-slate-300 rounded-lg text-center"
                  />
                </div>
                <div>
                  <label className="text-[10.5px] font-bold text-slate-700 block mb-1">QOH (Gudang)</label>
                  <input
                    type="number"
                    value={simQoh}
                    onChange={(e) => setSimQoh(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full text-xs font-mono p-2 border border-slate-300 rounded-lg text-center"
                  />
                </div>
                <div>
                  <label className="text-[10.5px] font-bold text-slate-700 block mb-1">PR Berjalan</label>
                  <input
                    type="number"
                    value={simQtyPr}
                    onChange={(e) => setSimQtyPr(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full text-xs font-mono p-2 border border-slate-300 rounded-lg text-center"
                  />
                </div>
                <div>
                  <label className="text-[10.5px] font-bold text-slate-700 block mb-1">PO Berjalan</label>
                  <input
                    type="number"
                    value={simQtyPo}
                    onChange={(e) => setSimQtyPo(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full text-xs font-mono p-2 border border-slate-300 rounded-lg text-center"
                  />
                </div>
              </div>

              {/* Real-time calculated simulation box */}
              {(() => {
                const simSugg = generateSuggestionDetails(simQor, simQoh, simQtyPr, simQtyPo, simUom);
                return (
                  <div className="p-3 bg-emerald-50 border border-emerald-300 rounded-xl space-y-2 text-xs">
                    <div className="flex items-center justify-between font-bold text-emerald-950 font-mono">
                      <span>Hasil Simulasi Kaidah:</span>
                      <span className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px]">
                        Usulan PR: {simSugg.safeQoh > 0 ? simSugg.sisaPr : simSugg.safeQor} {simUom}
                      </span>
                    </div>
                    <div className="space-y-1 text-[11px] text-slate-800">
                      <p>• {simSugg.qohSuggestion}</p>
                      {simSugg.hasPrPo && simSugg.prPoMainNotice && (
                        <>
                          <p className="font-semibold text-amber-950">• {simSugg.prPoMainNotice}</p>
                          {simSugg.prPoSubPoints.map((sub, idx) => (
                            <p key={idx} className="pl-3 text-slate-700">- {sub}</p>
                          ))}
                        </>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                onClick={() => setShowCustomSimModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL UPDATE DATA SAP (MB52, ME54, ME2N, MB25) */}
      <SapDataUpdateModal
        isOpen={showSapUpdateModal}
        initialTab={sapModalInitialTab}
        onClose={() => setShowSapUpdateModal(false)}
        datasets={sapDatasets}
        onDatasetsUpdated={(next) => setSapDatasets(next)}
        onApplyToTable={(datasetsToApply) => handleApplySapDatasets(datasetsToApply)}
        userName={userName}
        activePersona={activePersona}
      />
    </div>
  );
}
