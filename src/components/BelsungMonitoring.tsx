/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import * as XLSX from 'xlsx';
import { BelsungRecord, Language, Material, UserPersona } from '../types';
import { PRIdentificationRecord } from '../data/procurementRecords';
import {
  Search,
  Upload,
  Download,
  FileSpreadsheet,
  Plus,
  Edit3,
  Trash2,
  Check,
  X,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  ClipboardPaste,
  Layers,
  ScanSearch,
  Filter,
  Package,
  FileCheck2,
  Clock,
  ShieldAlert,
} from 'lucide-react';

interface BelsungMonitoringProps {
  lang: Language;
  activePersona: UserPersona;
  userName: string;
  materials?: Material[];
  prRecords?: PRIdentificationRecord[];
  onRefresh?: () => void;
}

const EXCEL_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function formatExcelDateValue(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'number' && Number.isFinite(val) && val > 20000 && val < 80000) {
    // Convert Excel serial date to DD-MMM-YY
    const utcDays = Math.floor(val - 25569);
    const d = new Date(utcDays * 86400 * 1000);
    if (!Number.isNaN(d.getTime())) {
      const dd = String(d.getUTCDate()).padStart(2, '0');
      const mmm = EXCEL_MONTHS[d.getUTCMonth()] || 'Jan';
      const yy = String(d.getUTCFullYear()).slice(-2);
      return `${dd}-${mmm}-${yy}`;
    }
  }
  return String(val).trim();
}

function normalizeHeaderKey(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

type BelsungFieldKey = keyof Omit<BelsungRecord, 'id' | 'updatedAt'>;

const FIELD_HEADER_ALIASES: Record<BelsungFieldKey, string[]> = {
  matcode: ['matcode', 'materialcode', 'material', 'materialno', 'materialnumber', 'kodematerial', 'sapcode', 'sapmaterial'],
  description: ['description', 'deskripsi', 'materialdescription', 'desc', 'shorttext', 'namabarang', 'uraian'],
  quantity: ['quantity', 'qty', 'jumlah', 'qor', 'qtypr', 'orderqty'],
  plant: ['plant', 'area', 'plantarea', 'lokasi', 'unit'],
  noAlat: ['noalat', 'alat', 'equipment', 'noequipment', 'equipmentno', 'tagno', 'notag'],
  uom: ['uom', 'unitofmeasure', 'satuan', 'unit'],
  noPrBelsung: ['noprbelsung', 'prbelsung', 'nopr', 'prno', 'prnumber', 'purchaserequisition', 'nomorpr'],
  tglPr: ['tglpr', 'tanggalpr', 'prdate', 'datepr', 'tglprbelsung'],
  noPoBelsung: ['nopobelsung', 'pobelsung', 'nopo', 'pono', 'ponumber', 'purchaseorder', 'nomorpo'],
  tglPoBelsung: ['tglpobelsung', 'tanggalpobelsung', 'tglpo', 'tanggalpo', 'podate', 'datepo'],
  possibleDuplicatePr: ['possibleduplicatepr', 'possibleduplicate', 'duplicatepr', 'duplikatpr', 'duplikasi', 'statusduplikat', 'note'],
  noOrder: ['noorder', 'order', 'orderno', 'ordernumber', 'workorder', 'noworkorder', 'aufnr'],
};

function mapHeaderToField(header: string): BelsungFieldKey | null {
  const norm = normalizeHeaderKey(header);
  if (!norm) return null;
  // Exact alias match first
  for (const [field, aliases] of Object.entries(FIELD_HEADER_ALIASES) as [BelsungFieldKey, string[]][]) {
    if (aliases.includes(norm)) return field;
  }
  // Substring fallback for slightly verbose headers
  if (norm.includes('matcode') || norm.includes('kodemat')) return 'matcode';
  if (norm.includes('desc') || norm.includes('deskrip')) return 'description';
  if (norm.includes('qty') || norm.includes('quantity') || norm.includes('jumlah')) return 'quantity';
  if (norm.includes('noalat') || norm.includes('equipment')) return 'noAlat';
  if (norm === 'plant' || norm.includes('plant')) return 'plant';
  if (norm.includes('uom') || norm.includes('satuan')) return 'uom';
  if (norm.includes('possible') || norm.includes('duplicat') || norm.includes('duplikat')) return 'possibleDuplicatePr';
  if (norm.includes('tglpr') || norm.includes('tanggalpr') || norm.includes('prdate')) return 'tglPr';
  if (norm.includes('tglpo') || norm.includes('tanggalpo') || norm.includes('podate')) return 'tglPoBelsung';
  if (norm.includes('noprbelsung') || norm.includes('prbelsung') || norm === 'nopr') return 'noPrBelsung';
  if (norm.includes('nopobelsung') || norm.includes('pobelsung') || norm === 'nopo') return 'noPoBelsung';
  if (norm.includes('noorder') || norm.includes('workorder') || norm === 'order') return 'noOrder';
  return null;
}

const ORDERED_FIELD_KEYS: BelsungFieldKey[] = [
  'matcode',
  'description',
  'quantity',
  'plant',
  'noAlat',
  'uom',
  'noPrBelsung',
  'tglPr',
  'noPoBelsung',
  'tglPoBelsung',
  'possibleDuplicatePr',
  'noOrder',
];

const EMPTY_FORM: Omit<BelsungRecord, 'id' | 'updatedAt'> = {
  matcode: '',
  description: '',
  quantity: 1,
  plant: '',
  noAlat: '',
  uom: 'EA',
  noPrBelsung: '',
  tglPr: '',
  noPoBelsung: '',
  tglPoBelsung: '',
  possibleDuplicatePr: '',
  noOrder: '',
};

function parseRowArrayByHeaders(rows: unknown[][]): Omit<BelsungRecord, 'id' | 'updatedAt'>[] {
  if (!rows || rows.length === 0) return [];
  // Find first row with >= 2 non-empty cells that looks like a header
  let headerRowIdx = -1;
  let columnMapping: (BelsungFieldKey | null)[] = [];

  for (let i = 0; i < Math.min(rows.length, 10); i++) {
    const row = rows[i] || [];
    const mapped = row.map(cell => mapHeaderToField(String(cell ?? '')));
    const matchedCount = mapped.filter(Boolean).length;
    if (matchedCount >= 3) {
      headerRowIdx = i;
      columnMapping = mapped;
      break;
    }
  }

  const startIdx = headerRowIdx >= 0 ? headerRowIdx + 1 : 0;
  const results: Omit<BelsungRecord, 'id' | 'updatedAt'>[] = [];

  for (let r = startIdx; r < rows.length; r++) {
    const row = rows[r];
    if (!row || row.every(c => String(c ?? '').trim() === '')) continue;

    const item: Omit<BelsungRecord, 'id' | 'updatedAt'> = { ...EMPTY_FORM, quantity: 0 };

    if (headerRowIdx >= 0) {
      columnMapping.forEach((fieldKey, colIdx) => {
        if (!fieldKey) return;
        const rawVal = row[colIdx];
        if (fieldKey === 'quantity') {
          const cleaned = String(rawVal ?? '0').replace(/,/g, '').trim();
          const num = parseFloat(cleaned);
          item.quantity = Number.isFinite(num) ? num : 0;
        } else if (fieldKey === 'tglPr' || fieldKey === 'tglPoBelsung') {
          item[fieldKey] = formatExcelDateValue(rawVal);
        } else {
          item[fieldKey] = String(rawVal ?? '').trim();
        }
      });
    } else {
      // Positional fallback matching exact 12-column order
      ORDERED_FIELD_KEYS.forEach((fieldKey, colIdx) => {
        const rawVal = row[colIdx];
        if (fieldKey === 'quantity') {
          const cleaned = String(rawVal ?? '0').replace(/,/g, '').trim();
          const num = parseFloat(cleaned);
          item.quantity = Number.isFinite(num) ? num : 0;
        } else if (fieldKey === 'tglPr' || fieldKey === 'tglPoBelsung') {
          item[fieldKey] = formatExcelDateValue(rawVal);
        } else {
          item[fieldKey] = String(rawVal ?? '').trim();
        }
      });
    }

    if (!item.uom) item.uom = 'EA';
    // Skip completely empty meaningful keys
    if (item.matcode || item.description || item.noPrBelsung || item.noPoBelsung || item.noOrder) {
      results.push(item);
    }
  }

  return results;
}

export function BelsungMonitoring({
  lang,
  activePersona,
  userName,
  materials = [],
  prRecords = [],
  onRefresh,
}: BelsungMonitoringProps) {
  const [records, setRecords] = useState<BelsungRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [statusBanner, setStatusBanner] = useState<{ type: 'success' | 'warning' | 'error'; message: string } | null>(null);

  // Filters & Pagination
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedPlant, setSelectedPlant] = useState<string>('ALL');
  const [poStatusFilter, setPoStatusFilter] = useState<'ALL' | 'HAS_PO' | 'NO_PO'>('ALL');
  const [dupFilter, setDupFilter] = useState<'ALL' | 'DUPLICATE' | 'CLEAN'>('ALL');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);

  // Inline editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Omit<BelsungRecord, 'id' | 'updatedAt'>>(EMPTY_FORM);

  // Add manual modal
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [newForm, setNewForm] = useState<Omit<BelsungRecord, 'id' | 'updatedAt'>>(EMPTY_FORM);

  // Import / Update modal (Excel / CSV or Paste)
  const [showImportModal, setShowImportModal] = useState<boolean>(false);
  const [importTab, setImportTab] = useState<'file' | 'paste'>('file');
  const [pasteText, setPasteText] = useState<string>('');
  const [parsedPreview, setParsedPreview] = useState<Omit<BelsungRecord, 'id' | 'updatedAt'>[]>([]);
  const [importFileName, setImportFileName] = useState<string>('');
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // In-UI Clear All confirmation state (avoid window.confirm)
  const [confirmClearAll, setConfirmClearAll] = useState<boolean>(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const showBanner = (type: 'success' | 'warning' | 'error', message: string) => {
    setStatusBanner({ type, message });
    setTimeout(() => {
      setStatusBanner(prev => (prev?.message === message ? null : prev));
    }, 5500);
  };

  const fetchBelsungRecords = async () => {
    try {
      const res = await fetch('/api/belsung');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setRecords(data);
        }
      }
    } catch (err) {
      console.error('Failed to fetch Belsung records:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBelsungRecords();
  }, []);

  // Unique plants from current data
  const availablePlants = useMemo(() => {
    const set = new Set<string>();
    records.forEach(r => {
      if (r.plant && r.plant.trim()) set.add(r.plant.trim());
    });
    return Array.from(set).sort();
  }, [records]);

  // Filtered records
  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter(r => {
      if (selectedPlant !== 'ALL' && r.plant.trim() !== selectedPlant) return false;
      const hasPo = Boolean(r.noPoBelsung && r.noPoBelsung.trim() !== '' && r.noPoBelsung.trim() !== '-');
      if (poStatusFilter === 'HAS_PO' && !hasPo) return false;
      if (poStatusFilter === 'NO_PO' && hasPo) return false;
      const hasDup = Boolean(
        r.possibleDuplicatePr &&
        r.possibleDuplicatePr.trim() !== '' &&
        r.possibleDuplicatePr.trim() !== '-' &&
        r.possibleDuplicatePr.trim().toLowerCase() !== 'none' &&
        r.possibleDuplicatePr.trim().toLowerCase() !== 'tidak'
      );
      if (dupFilter === 'DUPLICATE' && !hasDup) return false;
      if (dupFilter === 'CLEAN' && hasDup) return false;

      if (!q) return true;
      return (
        r.matcode.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.plant.toLowerCase().includes(q) ||
        r.noAlat.toLowerCase().includes(q) ||
        r.noPrBelsung.toLowerCase().includes(q) ||
        r.noPoBelsung.toLowerCase().includes(q) ||
        r.possibleDuplicatePr.toLowerCase().includes(q) ||
        r.noOrder.toLowerCase().includes(q)
      );
    });
  }, [records, searchQuery, selectedPlant, poStatusFilter, dupFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedPlant, poStatusFilter, dupFilter, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, currentPage, pageSize]);

  // KPI summary metrics
  const kpis = useMemo(() => {
    const totalRows = records.length;
    const totalQty = records.reduce((acc, r) => acc + (Number(r.quantity) || 0), 0);
    const prCount = records.filter(r => r.noPrBelsung && r.noPrBelsung.trim() !== '' && r.noPrBelsung.trim() !== '-').length;
    const poCount = records.filter(r => r.noPoBelsung && r.noPoBelsung.trim() !== '' && r.noPoBelsung.trim() !== '-').length;
    const pendingPoCount = Math.max(0, prCount - poCount);
    const dupCount = records.filter(
      r =>
        r.possibleDuplicatePr &&
        r.possibleDuplicatePr.trim() !== '' &&
        r.possibleDuplicatePr.trim() !== '-' &&
        r.possibleDuplicatePr.trim().toLowerCase() !== 'none' &&
        r.possibleDuplicatePr.trim().toLowerCase() !== 'tidak'
    ).length;

    return { totalRows, totalQty, prCount, poCount, pendingPoCount, dupCount };
  }, [records]);

  // Handle Excel / CSV upload parsing
  const handleFileUpload = (file: File) => {
    setImportFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: 'array' });
        const firstSheet = wb.SheetNames[0];
        if (!firstSheet) {
          showBanner('error', lang === 'id' ? 'Sheet Excel tidak ditemukan.' : 'No worksheet found in file.');
          return;
        }
        const ws = wb.Sheets[firstSheet];
        const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' }) as unknown[][];
        const parsed = parseRowArrayByHeaders(rows);
        setParsedPreview(parsed);
        if (parsed.length === 0) {
          showBanner('warning', lang === 'id' ? 'Tidak ada baris data Belsung yang terbaca dari file.' : 'No valid Belsung rows parsed from file.');
        }
      } catch (err: any) {
        console.error('Excel parse error:', err);
        showBanner('error', `${lang === 'id' ? 'Gagal membaca file' : 'Failed to parse file'}: ${err?.message || err}`);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  // Handle Paste text parsing
  const handleParsePaste = (text: string) => {
    setPasteText(text);
    const trimmed = text.trim();
    if (!trimmed) {
      setParsedPreview([]);
      return;
    }
    const lines = trimmed.split(/\r?\n/).filter(l => l.trim() !== '');
    const delimiter = lines.some(l => l.includes('\t')) ? '\t' : (lines.some(l => l.includes(';')) ? ';' : ',');
    const rows = lines.map(line => line.split(delimiter).map(cell => cell.trim()));
    const parsed = parseRowArrayByHeaders(rows);
    setParsedPreview(parsed);
  };

  // Submit imported data to backend
  const handleConfirmImport = async () => {
    if (parsedPreview.length === 0) return;
    setSaving(true);
    try {
      const res = await fetch('/api/belsung/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          records: parsedPreview,
          mode: importMode,
          operator: userName,
          persona: activePersona,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Import failed');
      }
      if (Array.isArray(data.records)) {
        setRecords(data.records);
      } else {
        await fetchBelsungRecords();
      }
      setShowImportModal(false);
      setParsedPreview([]);
      setPasteText('');
      setImportFileName('');
      onRefresh?.();
      showBanner(
        'success',
        importMode === 'replace'
          ? `Data Monitoring Belsung berhasil diganti (${data.total} baris aktif).`
          : `Data terbaru berhasil digabungkan: ${data.inserted} baris baru ditambahkan, ${data.updated} baris diperbarui (Total: ${data.total}).`
      );
    } catch (err: any) {
      showBanner('error', err?.message || 'Gagal mengimpor data Belsung.');
    } finally {
      setSaving(false);
    }
  };

  // Add manual record
  const handleAddManualRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newForm.matcode.trim() && !newForm.description.trim() && !newForm.noPrBelsung.trim()) {
      showBanner('warning', 'Minimal isi Matcode, Description, atau No PR Belsung.');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/belsung/record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          record: newForm,
          operator: userName,
          persona: activePersona,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save record');
      if (Array.isArray(data.records)) {
        setRecords(data.records);
      }
      setNewForm(EMPTY_FORM);
      setShowAddModal(false);
      onRefresh?.();
      showBanner('success', `Baris Belsung (${newForm.matcode || newForm.noPrBelsung}) berhasil disimpan.`);
    } catch (err: any) {
      showBanner('error', err?.message || 'Gagal menyimpan baris Belsung.');
    } finally {
      setSaving(false);
    }
  };

  // Inline Edit
  const startInlineEdit = (rec: BelsungRecord) => {
    setEditingId(rec.id);
    setEditDraft({
      matcode: rec.matcode,
      description: rec.description,
      quantity: rec.quantity,
      plant: rec.plant,
      noAlat: rec.noAlat,
      uom: rec.uom,
      noPrBelsung: rec.noPrBelsung,
      tglPr: rec.tglPr,
      noPoBelsung: rec.noPoBelsung,
      tglPoBelsung: rec.tglPoBelsung,
      possibleDuplicatePr: rec.possibleDuplicatePr,
      noOrder: rec.noOrder,
    });
  };

  const saveInlineEdit = async (id: string) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/belsung/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editDraft),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update row');
      if (Array.isArray(data.records)) {
        setRecords(data.records);
      }
      setEditingId(null);
      showBanner('success', 'Perubahan baris Monitoring Belsung tersimpan.');
    } catch (err: any) {
      showBanner('error', err?.message || 'Gagal memperbarui baris.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRow = async (id: string) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/belsung/${encodeURIComponent(id)}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed');
      if (Array.isArray(data.records)) {
        setRecords(data.records);
      }
      setConfirmDeleteId(null);
      showBanner('success', 'Baris berhasil dihapus.');
    } catch (err: any) {
      showBanner('error', err?.message || 'Gagal menghapus baris.');
    } finally {
      setSaving(false);
    }
  };

  const handleClearAll = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/belsung', { method: 'DELETE' });
      if (!res.ok) throw new Error('Clear failed');
      setRecords([]);
      setConfirmClearAll(false);
      onRefresh?.();
      showBanner('warning', 'Seluruh data Monitoring Belsung telah dikosongkan.');
    } catch (err: any) {
      showBanner('error', err?.message || 'Gagal mengosongkan data.');
    } finally {
      setSaving(false);
    }
  };

  // Auto-detect Possible Duplicate PR across Belsung rows & Transmittal PRs
  const handleAutoDetectDuplicates = async () => {
    if (records.length === 0) return;

    // Group by matcode + plant and by matcode + noOrder
    const byMatcode = new Map<string, BelsungRecord[]>();
    records.forEach(r => {
      const m = r.matcode.trim().toLowerCase();
      if (!m) return;
      const list = byMatcode.get(m) || [];
      list.push(r);
      byMatcode.set(m, list);
    });

    const transmittalByMat = new Map<string, PRIdentificationRecord[]>();
    prRecords.forEach(pr => {
      const m = (pr.matcode || '').trim().toLowerCase();
      if (!m) return;
      const list = transmittalByMat.get(m) || [];
      list.push(pr);
      transmittalByMat.set(m, list);
    });

    let flaggedCount = 0;
    const updatedPayload: BelsungRecord[] = records.map(r => {
      const m = r.matcode.trim().toLowerCase();
      const hints: string[] = [];

      if (m) {
        const siblings = (byMatcode.get(m) || []).filter(other => other.id !== r.id);
        const samePlantPrs = siblings
          .filter(o => o.plant.trim().toLowerCase() === r.plant.trim().toLowerCase() && o.noPrBelsung.trim())
          .map(o => o.noPrBelsung.trim());
        const sameOrderPrs = r.noOrder.trim()
          ? siblings
              .filter(o => o.noOrder.trim().toLowerCase() === r.noOrder.trim().toLowerCase() && o.noPrBelsung.trim())
              .map(o => o.noPrBelsung.trim())
          : [];
        const uniqueSibPrs = Array.from(new Set([...samePlantPrs, ...sameOrderPrs])).filter(
          pr => pr && pr !== r.noPrBelsung.trim()
        );
        if (uniqueSibPrs.length > 0) {
          hints.push(`Dup Belsung PR: ${uniqueSibPrs.join(', ')}`);
        } else if (siblings.some(o => o.plant.trim().toLowerCase() === r.plant.trim().toLowerCase())) {
          hints.push(`Matcode & Plant ganda (${siblings.length + 1}x)`);
        }

        const transMatches = (transmittalByMat.get(m) || []).filter(t => t.noPr || t.noDof || t.noMr);
        if (transMatches.length > 0) {
          const refs = transMatches.map(t => t.noPr || t.noDof || t.noMr).filter(Boolean).slice(0, 2);
          if (refs.length > 0) {
            hints.push(`Transmittal: ${refs.join(', ')}`);
          }
        }
      }

      if (hints.length > 0 && (!r.possibleDuplicatePr || r.possibleDuplicatePr.trim() === '-' || r.possibleDuplicatePr.trim() === '')) {
        flaggedCount += 1;
        return { ...r, possibleDuplicatePr: hints.join(' | ') };
      }
      return r;
    });

    if (flaggedCount === 0) {
      showBanner('success', 'Pengecekan selesai: tidak ada indikasi duplikat PR baru yang belum ditandai.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/belsung/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          records: updatedPayload,
          mode: 'replace',
          operator: userName,
          persona: activePersona,
        }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.records)) {
        setRecords(data.records);
        showBanner('warning', `Deteksi otomatis menandai ${flaggedCount} baris dengan Possible Duplicate PR.`);
      }
    } catch (err: any) {
      showBanner('error', err?.message || 'Gagal menyimpan hasil deteksi duplikat.');
    } finally {
      setSaving(false);
    }
  };

  // Download Template (.xlsx)
  const handleDownloadTemplate = () => {
    const headers = [
      'Matcode',
      'Description',
      'Quantity',
      'Plant',
      'No Alat',
      'UOM',
      'No PR Belsung',
      'Tgl PR',
      'No PO Belsung',
      'Tgl PO Belsung',
      'Possible Duplicate PR',
      'No Order',
    ];
    const ws = XLSX.utils.aoa_to_sheet([headers]);
    ws['!cols'] = [
      { wch: 14 },
      { wch: 36 },
      { wch: 10 },
      { wch: 14 },
      { wch: 16 },
      { wch: 8 },
      { wch: 18 },
      { wch: 14 },
      { wch: 18 },
      { wch: 16 },
      { wch: 24 },
      { wch: 16 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template_Belsung');
    XLSX.writeFile(wb, 'Template_Monitoring_Belsung.xlsx');
  };

  // Export filtered records to Excel
  const handleExportExcel = () => {
    const rows = filteredRecords.map((r, idx) => ({
      No: idx + 1,
      Matcode: r.matcode,
      Description: r.description,
      Quantity: r.quantity,
      Plant: r.plant,
      'No Alat': r.noAlat,
      UOM: r.uom,
      'No PR Belsung': r.noPrBelsung,
      'Tgl PR': r.tglPr,
      'No PO Belsung': r.noPoBelsung,
      'Tgl PO Belsung': r.tglPoBelsung,
      'Possible Duplicate PR': r.possibleDuplicatePr,
      'No Order': r.noOrder,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Monitoring_Belsung');
    const dateTag = new Date().toISOString().split('T')[0];
    XLSX.writeFile(wb, `Monitoring_Belsung_${dateTag}.xlsx`);
  };

  // Lookup matcode suggestion from master materials when adding manually
  const handleNewMatcodeChange = (val: string) => {
    const trimmed = val.trim();
    const matched = materials.find(
      m => m.sapCode.toLowerCase() === trimmed.toLowerCase() || m.id.toLowerCase() === trimmed.toLowerCase()
    );
    if (matched) {
      setNewForm(prev => ({
        ...prev,
        matcode: val,
        description: prev.description || matched.name || matched.description,
        uom: matched.uom || prev.uom,
      }));
    } else {
      setNewForm(prev => ({ ...prev, matcode: val }));
    }
  };

  return (
    <div className="space-y-5">
      {/* HEADER BAR */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700">
              <FileSpreadsheet size={18} />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
                Monitoring Belsung
              </h2>
              <p className="text-xs text-slate-500">
                Pelacakan PR &amp; PO Pembelian Langsung (Belsung), No Order, No Alat, dan Deteksi Possible Duplicate PR dengan pembaruan data berkala.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setImportTab('file');
              setParsedPreview([]);
              setImportFileName('');
              setPasteText('');
              setShowImportModal(true);
            }}
            className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-all"
          >
            <Upload size={14} />
            <span>Import / Update Data Terbaru</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setImportTab('paste');
              setParsedPreview([]);
              setShowImportModal(true);
            }}
            className="px-3 py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all"
          >
            <ClipboardPaste size={14} />
            <span>Paste dari Excel</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setNewForm(EMPTY_FORM);
              setShowAddModal(true);
            }}
            className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all"
          >
            <Plus size={14} />
            <span>Tambah Baris</span>
          </button>

          <button
            type="button"
            onClick={handleAutoDetectDuplicates}
            disabled={records.length === 0 || saving}
            className="px-3 py-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all disabled:opacity-50"
            title="Periksa kemiripan Matcode/Plant/No Order untuk menandai Possible Duplicate PR"
          >
            <ScanSearch size={14} />
            <span>Cek Duplicate PR</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="px-3 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all"
          >
            <Download size={14} />
            <span>Template</span>
          </button>

          {records.length > 0 && (
            <button
              type="button"
              onClick={handleExportExcel}
              className="px-3 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all"
            >
              <FileSpreadsheet size={14} className="text-emerald-600" />
              <span>Export (.xlsx)</span>
            </button>
          )}
        </div>
      </div>

      {/* INLINE STATUS / CONFIRMATION BANNERS */}
      {statusBanner && (
        <div
          className={`rounded-xl px-4 py-3 border text-xs font-medium flex items-center justify-between gap-3 ${
            statusBanner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : statusBanner.type === 'warning'
              ? 'bg-amber-50 border-amber-200 text-amber-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusBanner.type === 'success' ? (
              <CheckCircle2 size={15} className="shrink-0" />
            ) : (
              <AlertTriangle size={15} className="shrink-0" />
            )}
            <span>{statusBanner.message}</span>
          </div>
          <button onClick={() => setStatusBanner(null)} className="p-0.5 hover:opacity-70 cursor-pointer">
            <X size={14} />
          </button>
        </div>
      )}

      {confirmClearAll && (
        <div className="rounded-xl px-4 py-3 bg-rose-50 border border-rose-200 text-rose-900 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle size={16} className="text-rose-600 shrink-0" />
            <span>Yakin ingin mengosongkan seluruh {records.length} data Monitoring Belsung di database?</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmClearAll(false)}
              className="px-3 py-1.5 rounded-md bg-white border border-slate-300 text-slate-700 font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleClearAll}
              disabled={saving}
              className="px-3 py-1.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
            >
              Ya, Kosongkan Data
            </button>
          </div>
        </div>
      )}

      {/* KPI SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
            <span>Total Item Belsung</span>
            <Package size={15} className="text-blue-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-slate-900 font-mono">{kpis.totalRows.toLocaleString()}</span>
            <span className="text-[11px] text-slate-500 font-mono">
              (Total Qty: {kpis.totalQty.toLocaleString()})
            </span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
            <span>PR Belsung Terbit</span>
            <Layers size={15} className="text-indigo-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-indigo-700 font-mono">{kpis.prCount.toLocaleString()}</span>
            <span className="text-[11px] text-slate-500">item memiliki No PR</span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
            <span>PO Belsung Terbit</span>
            <FileCheck2 size={15} className="text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-emerald-700 font-mono">{kpis.poCount.toLocaleString()}</span>
            <span className="text-[11px] text-amber-600 font-medium flex items-center gap-1">
              <Clock size={11} /> {kpis.pendingPoCount} belum PO
            </span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 text-[11px] font-semibold uppercase tracking-wider">
            <span>Possible Duplicate PR</span>
            <ShieldAlert size={15} className="text-rose-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className={`text-2xl font-extrabold font-mono ${kpis.dupCount > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
              {kpis.dupCount.toLocaleString()}
            </span>
            <span className="text-[11px] text-slate-500">perlu verifikasi duplikasi</span>
          </div>
        </div>
      </div>

      {/* SEARCH & FILTER BAR */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari Matcode, Description, No PR/PO Belsung, No Order, No Alat..."
            className="w-full pl-9 pr-8 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 focus:bg-white"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
            <Filter size={12} className="text-slate-400" />
            <select
              value={selectedPlant}
              onChange={(e) => setSelectedPlant(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none"
            >
              <option value="ALL">Semua Plant</option>
              {availablePlants.map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>

          <select
            value={poStatusFilter}
            onChange={(e) => setPoStatusFilter(e.target.value as any)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none"
          >
            <option value="ALL">Status PO: Semua</option>
            <option value="HAS_PO">Sudah Ada PO Belsung</option>
            <option value="NO_PO">Belum Ada PO Belsung</option>
          </select>

          <select
            value={dupFilter}
            onChange={(e) => setDupFilter(e.target.value as any)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none"
          >
            <option value="ALL">Duplikasi: Semua</option>
            <option value="DUPLICATE">Terindikasi Duplicate PR</option>
            <option value="CLEAN">Tanpa Indikasi Duplikat</option>
          </select>

          {records.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              className="px-2.5 py-1.5 rounded-lg text-rose-600 hover:bg-rose-50 border border-rose-200 text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Trash2 size={13} />
              <span>Kosongkan</span>
            </button>
          )}
        </div>
      </div>

      {/* MAIN DATA TABLE */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="h-56 flex items-center justify-center gap-2 text-xs font-mono text-slate-500">
            <RefreshCw size={16} className="animate-spin text-blue-600" />
            <span>Memuat data Monitoring Belsung...</span>
          </div>
        ) : records.length === 0 ? (
          <div className="py-16 px-6 text-center max-w-lg mx-auto space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center mx-auto">
              <FileSpreadsheet size={24} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Belum Ada Data Monitoring Belsung</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Unggah file Excel/CSV atau tempel (paste) data dari spreadsheet Anda yang memuat kolom Matcode, Description, Quantity, Plant, No Alat, UOM, No PR Belsung, Tgl PR, No PO Belsung, Tgl PO Belsung, Possible Duplicate PR, dan No Order.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setImportTab('file');
                  setShowImportModal(true);
                }}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Upload size={14} />
                <span>Upload Excel / CSV</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setImportTab('paste');
                  setShowImportModal(true);
                }}
                className="px-4 py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <ClipboardPaste size={14} />
                <span>Paste Data Spreadsheet</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus size={14} />
                <span>Input Manual</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-900 text-white text-[11px] uppercase tracking-wider">
                    <th className="px-3 py-3 font-bold whitespace-nowrap">No</th>
                    <th className="px-3 py-3 font-bold whitespace-nowrap">Matcode</th>
                    <th className="px-3 py-3 font-bold min-w-[220px]">Description</th>
                    <th className="px-3 py-3 font-bold text-right whitespace-nowrap">Quantity</th>
                    <th className="px-3 py-3 font-bold whitespace-nowrap">Plant</th>
                    <th className="px-3 py-3 font-bold whitespace-nowrap">No Alat</th>
                    <th className="px-3 py-3 font-bold whitespace-nowrap">UOM</th>
                    <th className="px-3 py-3 font-bold whitespace-nowrap">No PR Belsung</th>
                    <th className="px-3 py-3 font-bold whitespace-nowrap">Tgl PR</th>
                    <th className="px-3 py-3 font-bold whitespace-nowrap">No PO Belsung</th>
                    <th className="px-3 py-3 font-bold whitespace-nowrap">Tgl PO Belsung</th>
                    <th className="px-3 py-3 font-bold min-w-[160px]">Possible Duplicate PR</th>
                    <th className="px-3 py-3 font-bold whitespace-nowrap">No Order</th>
                    <th className="px-3 py-3 font-bold text-center whitespace-nowrap">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedRecords.length === 0 ? (
                    <tr>
                      <td colSpan={14} className="px-4 py-10 text-center text-slate-500 text-xs">
                        Tidak ada baris yang cocok dengan pencarian/filter saat ini.
                      </td>
                    </tr>
                  ) : (
                    paginatedRecords.map((rec, idx) => {
                      const rowNum = (currentPage - 1) * pageSize + idx + 1;
                      const isEditing = editingId === rec.id;
                      const hasDup = Boolean(
                        rec.possibleDuplicatePr &&
                        rec.possibleDuplicatePr.trim() !== '' &&
                        rec.possibleDuplicatePr.trim() !== '-' &&
                        rec.possibleDuplicatePr.trim().toLowerCase() !== 'none' &&
                        rec.possibleDuplicatePr.trim().toLowerCase() !== 'tidak'
                      );
                      const hasPo = Boolean(rec.noPoBelsung && rec.noPoBelsung.trim() !== '' && rec.noPoBelsung.trim() !== '-');

                      if (isEditing) {
                        return (
                          <tr key={rec.id} className="bg-blue-50/70">
                            <td className="px-3 py-2 font-mono text-slate-500">{rowNum}</td>
                            <td className="px-2 py-2">
                              <input
                                type="text"
                                value={editDraft.matcode}
                                onChange={(e) => setEditDraft(d => ({ ...d, matcode: e.target.value }))}
                                className="w-24 px-2 py-1 text-xs border border-blue-300 rounded bg-white font-mono"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                type="text"
                                value={editDraft.description}
                                onChange={(e) => setEditDraft(d => ({ ...d, description: e.target.value }))}
                                className="w-full min-w-[180px] px-2 py-1 text-xs border border-blue-300 rounded bg-white"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                type="number"
                                step="any"
                                value={editDraft.quantity}
                                onChange={(e) => setEditDraft(d => ({ ...d, quantity: parseFloat(e.target.value) || 0 }))}
                                className="w-20 px-2 py-1 text-xs border border-blue-300 rounded bg-white text-right font-mono"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                type="text"
                                value={editDraft.plant}
                                onChange={(e) => setEditDraft(d => ({ ...d, plant: e.target.value }))}
                                className="w-24 px-2 py-1 text-xs border border-blue-300 rounded bg-white"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                type="text"
                                value={editDraft.noAlat}
                                onChange={(e) => setEditDraft(d => ({ ...d, noAlat: e.target.value }))}
                                className="w-24 px-2 py-1 text-xs border border-blue-300 rounded bg-white font-mono"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                type="text"
                                value={editDraft.uom}
                                onChange={(e) => setEditDraft(d => ({ ...d, uom: e.target.value }))}
                                className="w-16 px-2 py-1 text-xs border border-blue-300 rounded bg-white font-mono"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                type="text"
                                value={editDraft.noPrBelsung}
                                onChange={(e) => setEditDraft(d => ({ ...d, noPrBelsung: e.target.value }))}
                                className="w-28 px-2 py-1 text-xs border border-blue-300 rounded bg-white font-mono"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                type="text"
                                value={editDraft.tglPr}
                                onChange={(e) => setEditDraft(d => ({ ...d, tglPr: e.target.value }))}
                                className="w-24 px-2 py-1 text-xs border border-blue-300 rounded bg-white font-mono"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                type="text"
                                value={editDraft.noPoBelsung}
                                onChange={(e) => setEditDraft(d => ({ ...d, noPoBelsung: e.target.value }))}
                                className="w-28 px-2 py-1 text-xs border border-blue-300 rounded bg-white font-mono"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                type="text"
                                value={editDraft.tglPoBelsung}
                                onChange={(e) => setEditDraft(d => ({ ...d, tglPoBelsung: e.target.value }))}
                                className="w-24 px-2 py-1 text-xs border border-blue-300 rounded bg-white font-mono"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                type="text"
                                value={editDraft.possibleDuplicatePr}
                                onChange={(e) => setEditDraft(d => ({ ...d, possibleDuplicatePr: e.target.value }))}
                                className="w-full min-w-[140px] px-2 py-1 text-xs border border-blue-300 rounded bg-white"
                              />
                            </td>
                            <td className="px-2 py-2">
                              <input
                                type="text"
                                value={editDraft.noOrder}
                                onChange={(e) => setEditDraft(d => ({ ...d, noOrder: e.target.value }))}
                                className="w-28 px-2 py-1 text-xs border border-blue-300 rounded bg-white font-mono"
                              />
                            </td>
                            <td className="px-2 py-2 text-center whitespace-nowrap">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => saveInlineEdit(rec.id)}
                                  disabled={saving}
                                  className="p-1.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                                  title="Simpan"
                                >
                                  <Check size={13} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingId(null)}
                                  className="p-1.5 rounded bg-slate-200 hover:bg-slate-300 text-slate-700 cursor-pointer"
                                  title="Batal"
                                >
                                  <X size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      }

                      return (
                        <tr
                          key={rec.id}
                          className={`hover:bg-slate-50/80 transition-colors ${hasDup ? 'bg-rose-50/35' : ''}`}
                        >
                          <td className="px-3 py-2.5 font-mono text-slate-500">{rowNum}</td>
                          <td className="px-3 py-2.5 font-mono font-bold text-slate-900 whitespace-nowrap">
                            {rec.matcode || '-'}
                          </td>
                          <td className="px-3 py-2.5 text-slate-800">{rec.description || '-'}</td>
                          <td className="px-3 py-2.5 text-right font-mono font-semibold text-slate-900">
                            {Number(rec.quantity).toLocaleString()}
                          </td>
                          <td className="px-3 py-2.5 text-slate-700 whitespace-nowrap">{rec.plant || '-'}</td>
                          <td className="px-3 py-2.5 font-mono text-slate-700 whitespace-nowrap">{rec.noAlat || '-'}</td>
                          <td className="px-3 py-2.5 font-mono text-slate-600 whitespace-nowrap">{rec.uom || '-'}</td>
                          <td className="px-3 py-2.5 font-mono font-semibold text-indigo-700 whitespace-nowrap">
                            {rec.noPrBelsung || '-'}
                          </td>
                          <td className="px-3 py-2.5 font-mono text-slate-600 whitespace-nowrap">{rec.tglPr || '-'}</td>
                          <td className="px-3 py-2.5 font-mono whitespace-nowrap">
                            {hasPo ? (
                              <span className="font-semibold text-emerald-700">{rec.noPoBelsung}</span>
                            ) : (
                              <span className="text-amber-600 text-[11px] font-medium">Belum PO</span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 font-mono text-slate-600 whitespace-nowrap">{rec.tglPoBelsung || '-'}</td>
                          <td className="px-3 py-2.5">
                            {hasDup ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-200 text-[11px] font-semibold">
                                <AlertTriangle size={11} className="shrink-0" />
                                {rec.possibleDuplicatePr}
                              </span>
                            ) : (
                              <span className="text-slate-400">{rec.possibleDuplicatePr || '-'}</span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 font-mono text-slate-700 whitespace-nowrap">{rec.noOrder || '-'}</td>
                          <td className="px-3 py-2.5 text-center whitespace-nowrap">
                            {confirmDeleteId === rec.id ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRow(rec.id)}
                                  className="px-2 py-1 rounded bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                                >
                                  Hapus
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1 rounded bg-slate-200 text-slate-700 text-[10px] font-semibold cursor-pointer"
                                >
                                  Batal
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => startInlineEdit(rec)}
                                  className="p-1.5 rounded text-slate-500 hover:text-blue-700 hover:bg-blue-50 cursor-pointer"
                                  title="Edit baris"
                                >
                                  <Edit3 size={13} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(rec.id)}
                                  className="p-1.5 rounded text-slate-500 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                                  title="Hapus baris"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* PAGINATION FOOTER */}
            <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <span>
                  Menampilkan{' '}
                  <strong>
                    {filteredRecords.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}–
                    {Math.min(currentPage * pageSize, filteredRecords.length)}
                  </strong>{' '}
                  dari <strong>{filteredRecords.length}</strong> data
                </span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="bg-white border border-slate-200 rounded px-2 py-1 text-xs font-semibold"
                >
                  <option value={25}>25 / hal</option>
                  <option value={50}>50 / hal</option>
                  <option value={100}>100 / hal</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  className="px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Sebelumnya
                </button>
                <span className="px-2 font-mono font-semibold">
                  {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  className="px-2.5 py-1 rounded border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* MODAL: IMPORT / UPDATE DATA TERBARU (EXCEL OR PASTE) */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Tarik &amp; Update Data Monitoring Belsung
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Mendukung pembaruan data terbaru (Smart Merge berdasarkan No PR Belsung + Matcode + No Order) atau penggantian penuh.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto flex-1">
              {/* Source Tabs */}
              <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                <button
                  type="button"
                  onClick={() => setImportTab('file')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    importTab === 'file' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Unggah File (.xlsx / .xls / .csv)
                </button>
                <button
                  type="button"
                  onClick={() => setImportTab('paste')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    importTab === 'paste' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Paste Langsung dari Excel / Spreadsheet
                </button>
              </div>

              {importTab === 'file' ? (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const f = e.dataTransfer.files?.[0];
                    if (f) handleFileUpload(f);
                  }}
                  className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl p-8 text-center bg-slate-50/70 hover:bg-blue-50/30 transition-colors cursor-pointer"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFileUpload(f);
                    }}
                  />
                  <Upload size={26} className="mx-auto text-blue-600 mb-2" />
                  <p className="text-xs font-bold text-slate-800">
                    {importFileName ? `File dipilih: ${importFileName}` : 'Klik atau tarik file Excel / CSV Monitoring Belsung ke sini'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Kolom yang dibaca: Matcode, Description, Quantity, Plant, No Alat, UOM, No PR Belsung, Tgl PR, No PO Belsung, Tgl PO Belsung, Possible Duplicate PR, No Order
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 block">
                    Tempel baris dari Excel (dengan atau tanpa baris header):
                  </label>
                  <textarea
                    rows={6}
                    value={pasteText}
                    onChange={(e) => handleParsePaste(e.target.value)}
                    placeholder={`Matcode\tDescription\tQuantity\tPlant\tNo Alat\tUOM\tNo PR Belsung\tTgl PR\tNo PO Belsung\tTgl PO Belsung\tPossible Duplicate PR\tNo Order\n6093115\tSolenoid Valve\t4\tPusri PIB\tGTG-01\tEA\t10004521\t12-Jan-26\t45001122\t20-Jan-26\t-\t800000014693`}
                    className="w-full p-3 text-xs font-mono bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500 focus:bg-white"
                  />
                </div>
              )}

              {/* Import Mode Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setImportMode('merge')}
                  className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                    importMode === 'merge'
                      ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <p className="text-xs font-bold text-slate-900">
                    Update &amp; Gabung Data Terbaru (Smart Merge)
                  </p>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Memperbarui baris yang sudah ada (mis. terbit No PO Belsung / Tgl PO terbaru) dan menambahkan baris baru tanpa menghapus histori lain.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setImportMode('replace')}
                  className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                    importMode === 'replace'
                      ? 'bg-amber-50 border-amber-500 ring-1 ring-amber-500'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <p className="text-xs font-bold text-slate-900">
                    Ganti Semua Data (Replace All)
                  </p>
                  <p className="text-[11px] text-slate-600 mt-1">
                    Menghapus data Monitoring Belsung lama dan menggantinya 100% dengan dataset terbaru ini.
                  </p>
                </button>
              </div>

              {/* Preview Parsed Rows */}
              {parsedPreview.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">
                      Pratinjau Data Terbaca ({parsedPreview.length} baris)
                    </span>
                    <span className="text-[11px] text-slate-500">Menampilkan maks. 5 baris pertama</span>
                  </div>
                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-[11px] text-left">
                      <thead className="bg-slate-100 text-slate-700 font-bold">
                        <tr>
                          <th className="px-2.5 py-2">Matcode</th>
                          <th className="px-2.5 py-2">Description</th>
                          <th className="px-2.5 py-2 text-right">Qty</th>
                          <th className="px-2.5 py-2">Plant</th>
                          <th className="px-2.5 py-2">No Alat</th>
                          <th className="px-2.5 py-2">UOM</th>
                          <th className="px-2.5 py-2">No PR Belsung</th>
                          <th className="px-2.5 py-2">Tgl PR</th>
                          <th className="px-2.5 py-2">No PO Belsung</th>
                          <th className="px-2.5 py-2">Tgl PO Belsung</th>
                          <th className="px-2.5 py-2">Possible Duplicate PR</th>
                          <th className="px-2.5 py-2">No Order</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {parsedPreview.slice(0, 5).map((row, i) => (
                          <tr key={i}>
                            <td className="px-2.5 py-1.5 font-mono">{row.matcode || '-'}</td>
                            <td className="px-2.5 py-1.5">{row.description || '-'}</td>
                            <td className="px-2.5 py-1.5 text-right font-mono">{row.quantity}</td>
                            <td className="px-2.5 py-1.5">{row.plant || '-'}</td>
                            <td className="px-2.5 py-1.5 font-mono">{row.noAlat || '-'}</td>
                            <td className="px-2.5 py-1.5 font-mono">{row.uom || '-'}</td>
                            <td className="px-2.5 py-1.5 font-mono">{row.noPrBelsung || '-'}</td>
                            <td className="px-2.5 py-1.5 font-mono">{row.tglPr || '-'}</td>
                            <td className="px-2.5 py-1.5 font-mono">{row.noPoBelsung || '-'}</td>
                            <td className="px-2.5 py-1.5 font-mono">{row.tglPoBelsung || '-'}</td>
                            <td className="px-2.5 py-1.5">{row.possibleDuplicatePr || '-'}</td>
                            <td className="px-2.5 py-1.5 font-mono">{row.noOrder || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={parsedPreview.length === 0 || saving}
                onClick={handleConfirmImport}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {saving && <RefreshCw size={13} className="animate-spin" />}
                <span>
                  {importMode === 'replace'
                    ? `Ganti Database (${parsedPreview.length} baris)`
                    : `Simpan & Update (${parsedPreview.length} baris)`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD MANUAL ROW */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleAddManualRecord}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="text-sm font-extrabold text-slate-900">Tambah Baris Monitoring Belsung</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 overflow-y-auto text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Matcode</label>
                <input
                  type="text"
                  value={newForm.matcode}
                  onChange={(e) => handleNewMatcodeChange(e.target.value)}
                  placeholder="cth. 6093115"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="font-bold text-slate-700 block mb-1">Description</label>
                <input
                  type="text"
                  value={newForm.description}
                  onChange={(e) => setNewForm(f => ({ ...f, description: e.target.value }))}
                  placeholder="Deskripsi material"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Quantity</label>
                <input
                  type="number"
                  step="any"
                  value={newForm.quantity}
                  onChange={(e) => setNewForm(f => ({ ...f, quantity: parseFloat(e.target.value) || 0 }))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">UOM</label>
                <input
                  type="text"
                  value={newForm.uom}
                  onChange={(e) => setNewForm(f => ({ ...f, uom: e.target.value }))}
                  placeholder="EA / PCS / SET"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Plant</label>
                <input
                  type="text"
                  value={newForm.plant}
                  onChange={(e) => setNewForm(f => ({ ...f, plant: e.target.value }))}
                  placeholder="cth. Pusri PIB"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">No Alat</label>
                <input
                  type="text"
                  value={newForm.noAlat}
                  onChange={(e) => setNewForm(f => ({ ...f, noAlat: e.target.value }))}
                  placeholder="cth. GTG / 101-J"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">No PR Belsung</label>
                <input
                  type="text"
                  value={newForm.noPrBelsung}
                  onChange={(e) => setNewForm(f => ({ ...f, noPrBelsung: e.target.value }))}
                  placeholder="Nomor PR Belsung"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Tgl PR</label>
                <input
                  type="text"
                  value={newForm.tglPr}
                  onChange={(e) => setNewForm(f => ({ ...f, tglPr: e.target.value }))}
                  placeholder="cth. 15-Jan-26"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">No PO Belsung</label>
                <input
                  type="text"
                  value={newForm.noPoBelsung}
                  onChange={(e) => setNewForm(f => ({ ...f, noPoBelsung: e.target.value }))}
                  placeholder="Nomor PO Belsung"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Tgl PO Belsung</label>
                <input
                  type="text"
                  value={newForm.tglPoBelsung}
                  onChange={(e) => setNewForm(f => ({ ...f, tglPoBelsung: e.target.value }))}
                  placeholder="cth. 20-Jan-26"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">No Order</label>
                <input
                  type="text"
                  value={newForm.noOrder}
                  onChange={(e) => setNewForm(f => ({ ...f, noOrder: e.target.value }))}
                  placeholder="cth. 800000014693"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label className="font-bold text-slate-700 block mb-1">Possible Duplicate PR</label>
                <input
                  type="text"
                  value={newForm.possibleDuplicatePr}
                  onChange={(e) => setNewForm(f => ({ ...f, possibleDuplicatePr: e.target.value }))}
                  placeholder="Keterangan / No PR yang berpotensi duplikat (opsional)"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {saving && <RefreshCw size={13} className="animate-spin" />}
                <span>Simpan Baris</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
