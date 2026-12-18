/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import * as XLSX from 'xlsx';
import {
  Database,
  Upload,
  ClipboardPaste,
  Download,
  X,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  SapMb52Record,
  SapMe5aRecord,
  SapMe2nRecord,
  SapMb25Record,
  SAP_MB52_DATABASE,
  SAP_ME5A_DATABASE,
  SAP_ME2N_DATABASE,
  SAP_MB25_DATABASE,
} from '../lib/sapExtractionEngine';
import { UserPersona } from '../types';

export type SapTabKey = 'mb52' | 'me54' | 'me2n' | 'mb25';

export interface SapDatasetsState {
  mb52: SapMb52Record[];
  me54: SapMe5aRecord[];
  me2n: SapMe2nRecord[];
  mb25: SapMb25Record[];
  updatedAt?: Record<SapTabKey, string | null>;
}

interface SapDataUpdateModalProps {
  isOpen: boolean;
  initialTab?: SapTabKey;
  onClose: () => void;
  datasets: SapDatasetsState;
  onDatasetsUpdated: (next: SapDatasetsState) => void;
  onApplyToTable?: (datasetsToApply: SapDatasetsState) => void;
  userName?: string;
  activePersona?: UserPersona;
}

function normKey(s: unknown): string {
  return String(s ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function parseNumberVal(val: unknown): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  const cleaned = String(val ?? '0')
    .replace(/\s+/g, '')
    .replace(/,/g, '')
    .trim();
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function findColumnIndex(headers: string[], aliases: string[], fallbackIncludes: string[] = []): number {
  const normHeaders = headers.map(normKey);
  for (const alias of aliases) {
    const idx = normHeaders.indexOf(alias);
    if (idx !== -1) return idx;
  }
  for (const sub of fallbackIncludes) {
    const idx = normHeaders.findIndex(h => h.includes(sub));
    if (idx !== -1) return idx;
  }
  return -1;
}

function parseSapRows(tab: SapTabKey, rawRows: unknown[][]): any[] {
  if (!rawRows || rawRows.length === 0) return [];

  // Find header row in first 10 rows
  let headerIdx = -1;
  for (let i = 0; i < Math.min(rawRows.length, 10); i++) {
    const row = rawRows[i] || [];
    const joined = row.map(normKey).join('|');
    if (
      joined.includes('material') ||
      joined.includes('matcode') ||
      joined.includes('unrestricted') ||
      joined.includes('purchasereq') ||
      joined.includes('purchasingdoc') ||
      joined.includes('reservation') ||
      joined.includes('reserv')
    ) {
      headerIdx = i;
      break;
    }
  }

  const startIdx = headerIdx >= 0 ? headerIdx + 1 : 0;
  const headers = headerIdx >= 0 ? (rawRows[headerIdx] || []).map(c => String(c ?? '')) : [];
  const results: any[] = [];

  if (tab === 'mb52') {
    const idxMat = headerIdx >= 0 ? findColumnIndex(headers, ['material', 'matcode', 'materialnumber', 'kodematerial'], ['material', 'matcode']) : 0;
    const idxDesc = headerIdx >= 0 ? findColumnIndex(headers, ['materialdescription', 'description', 'desc', 'shorttext'], ['desc']) : 1;
    const idxPlant = headerIdx >= 0 ? findColumnIndex(headers, ['plant', 'plnt'], ['plant']) : 2;
    const idxSloc = headerIdx >= 0 ? findColumnIndex(headers, ['sloc', 'storagelocation', 'storage'], ['sloc', 'storage']) : -1;
    const idxUnres = headerIdx >= 0 ? findColumnIndex(headers, ['unrestricted', 'unrestrictedstock', 'qoh', 'stock', 'qty'], ['unrestricted', 'qoh']) : 3;
    const idxUom = headerIdx >= 0 ? findColumnIndex(headers, ['baseunitofmeasurement', 'baseunitofmeasure', 'bun', 'uom', 'unit'], ['unit', 'uom']) : 4;

    for (let r = startIdx; r < rawRows.length; r++) {
      const row = rawRows[r];
      if (!row || row.every(c => String(c ?? '').trim() === '')) continue;
      const material = String(row[idxMat >= 0 ? idxMat : 0] ?? '').trim();
      if (!material) continue;
      results.push({
        material,
        materialDesc: idxDesc >= 0 ? String(row[idxDesc] ?? '').trim() : '',
        plant: idxPlant >= 0 ? String(row[idxPlant] ?? '').trim() : '',
        sloc: idxSloc >= 0 ? String(row[idxSloc] ?? '').trim() : '',
        unrestricted: parseNumberVal(row[idxUnres >= 0 ? idxUnres : 3]),
        baseUnitOfMeasurement: idxUom >= 0 ? String(row[idxUom] ?? 'EA').trim() || 'EA' : 'EA',
      } as SapMb52Record);
    }
  } else if (tab === 'me54') {
    const idxPr = headerIdx >= 0 ? findColumnIndex(headers, ['purchasereq', 'purchaserequisition', 'nopr', 'prno', 'banfn', 'pr'], ['purchasereq', 'nopr']) : 0;
    const idxMat = headerIdx >= 0 ? findColumnIndex(headers, ['material', 'matcode', 'materialnumber'], ['material', 'matcode']) : 1;
    const idxDesc = headerIdx >= 0 ? findColumnIndex(headers, ['materialdescription', 'description', 'shorttext', 'desc'], ['desc', 'shorttext']) : 2;
    const idxQty = headerIdx >= 0 ? findColumnIndex(headers, ['qtyrequested', 'quantityrequested', 'quantity', 'qty', 'menge'], ['qty', 'quantity']) : 3;
    const idxUom = headerIdx >= 0 ? findColumnIndex(headers, ['uom', 'unit', 'orderunit', 'meins'], ['uom', 'unit']) : 4;
    const idxReqDate = headerIdx >= 0 ? findColumnIndex(headers, ['reqdate', 'requisitiondate', 'deliverydate', 'tglpr'], ['date']) : -1;
    const idxReqBy = headerIdx >= 0 ? findColumnIndex(headers, ['requisitioner', 'createdby', 'requestor'], ['req']) : 5;

    for (let r = startIdx; r < rawRows.length; r++) {
      const row = rawRows[r];
      if (!row || row.every(c => String(c ?? '').trim() === '')) continue;
      const material = String(row[idxMat >= 0 ? idxMat : 1] ?? '').trim();
      const purchaseReq = String(row[idxPr >= 0 ? idxPr : 0] ?? '').trim();
      if (!material && !purchaseReq) continue;
      results.push({
        purchaseReq,
        material,
        materialDesc: idxDesc >= 0 ? String(row[idxDesc] ?? '').trim() : '',
        qtyRequested: parseNumberVal(row[idxQty >= 0 ? idxQty : 3]),
        uom: idxUom >= 0 ? String(row[idxUom] ?? 'EA').trim() || 'EA' : 'EA',
        reqDate: idxReqDate >= 0 ? String(row[idxReqDate] ?? '').trim() : '',
        requisitioner: idxReqBy >= 0 ? String(row[idxReqBy] ?? '').trim() : '',
      } as SapMe5aRecord);
    }
  } else if (tab === 'me2n') {
    const idxPo = headerIdx >= 0 ? findColumnIndex(headers, ['purchasingdocs', 'purchasingdocument', 'nopo', 'pono', 'ebeln', 'po'], ['purchasingdoc', 'nopo']) : 0;
    const idxMat = headerIdx >= 0 ? findColumnIndex(headers, ['material', 'matcode', 'materialnumber'], ['material', 'matcode']) : 1;
    const idxDesc = headerIdx >= 0 ? findColumnIndex(headers, ['materialdescription', 'description', 'shorttext', 'desc'], ['desc', 'shorttext']) : 2;
    const idxQty = headerIdx >= 0 ? findColumnIndex(headers, ['orderqty', 'orderquantity', 'quantity', 'qty', 'menge'], ['orderqty', 'qty', 'quantity']) : 3;
    const idxUnit = headerIdx >= 0 ? findColumnIndex(headers, ['orderunit', 'uom', 'unit', 'meins'], ['unit', 'uom']) : 4;
    const idxVendor = headerIdx >= 0 ? findColumnIndex(headers, ['vendor', 'vendorname', 'supplyingplant', 'supplier'], ['vendor', 'supplier']) : 5;

    for (let r = startIdx; r < rawRows.length; r++) {
      const row = rawRows[r];
      if (!row || row.every(c => String(c ?? '').trim() === '')) continue;
      const material = String(row[idxMat >= 0 ? idxMat : 1] ?? '').trim();
      const purchasingDocs = String(row[idxPo >= 0 ? idxPo : 0] ?? '').trim();
      if (!material && !purchasingDocs) continue;
      results.push({
        purchasingDocs,
        material,
        materialDesc: idxDesc >= 0 ? String(row[idxDesc] ?? '').trim() : '',
        orderQty: parseNumberVal(row[idxQty >= 0 ? idxQty : 3]),
        orderUnit: idxUnit >= 0 ? String(row[idxUnit] ?? 'EA').trim() || 'EA' : 'EA',
        vendorName: idxVendor >= 0 ? String(row[idxVendor] ?? '').trim() : '',
      } as SapMe2nRecord);
    }
  } else if (tab === 'mb25') {
    const idxRes = headerIdx >= 0
      ? findColumnIndex(
          headers,
          ['reservation', 'reservno', 'noreservasi', 'reservasi', 'resno', 'rsnum', 'nomorreservasi'],
          ['reserv']
        )
      : 0;
    const idxMat = headerIdx >= 0 ? findColumnIndex(headers, ['material', 'matcode', 'materialnumber'], ['material', 'matcode']) : 1;
    const idxDesc = headerIdx >= 0 ? findColumnIndex(headers, ['materialdescription', 'description', 'shorttext', 'desc'], ['desc', 'shorttext']) : 2;
    const idxPlant = headerIdx >= 0 ? findColumnIndex(headers, ['plant', 'plnt'], ['plant']) : 3;
    const idxQty = headerIdx >= 0 ? findColumnIndex(headers, ['reqmtqty', 'requirementqty', 'qty', 'quantity', 'bdmng'], ['qty', 'reqmt']) : 4;
    const idxUom = headerIdx >= 0 ? findColumnIndex(headers, ['uom', 'unit', 'baseunit', 'bun', 'meins'], ['uom', 'unit']) : 5;
    const idxOrder = headerIdx >= 0 ? findColumnIndex(headers, ['order', 'noorder', 'orderno', 'aufnr', 'workorder'], ['order']) : 6;
    const idxDate = headerIdx >= 0 ? findColumnIndex(headers, ['reqdate', 'reqmtsdate', 'requirementdate', 'bdter'], ['date']) : -1;

    for (let r = startIdx; r < rawRows.length; r++) {
      const row = rawRows[r];
      if (!row || row.every(c => String(c ?? '').trim() === '')) continue;
      const reservation = String(row[idxRes >= 0 ? idxRes : 0] ?? '').trim();
      const material = String(row[idxMat >= 0 ? idxMat : 1] ?? '').trim();
      if (!reservation && !material) continue;
      results.push({
        reservation,
        material,
        materialDesc: idxDesc >= 0 ? String(row[idxDesc] ?? '').trim() : '',
        plant: idxPlant >= 0 ? String(row[idxPlant] ?? '').trim() : '',
        reqmtQty: idxQty >= 0 ? parseNumberVal(row[idxQty]) : 0,
        uom: idxUom >= 0 ? String(row[idxUom] ?? 'EA').trim() || 'EA' : 'EA',
        orderNo: idxOrder >= 0 ? String(row[idxOrder] ?? '').trim() : '',
        reqDate: idxDate >= 0 ? String(row[idxDate] ?? '').trim() : '',
      } as SapMb25Record);
    }
  }

  return results;
}

export function SapDataUpdateModal({
  isOpen,
  initialTab = 'mb52',
  onClose,
  datasets,
  onDatasetsUpdated,
  onApplyToTable,
  userName,
  activePersona,
}: SapDataUpdateModalProps) {
  const [activeTab, setActiveTab] = useState<SapTabKey>(initialTab);
  const [inputMode, setInputMode] = useState<'file' | 'paste'>('file');
  const [pasteText, setPasteText] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [parsedRows, setParsedRows] = useState<any[]>([]);
  const [saveStrategy, setSaveStrategy] = useState<'replace' | 'merge'>('replace');
  const [saving, setSaving] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'warning' | 'error'; msg: string } | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setParsedRows([]);
      setPasteText('');
      setFileName('');
      setFeedback(null);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const activeCustomList = datasets[activeTab] || [];
  const defaultList =
    activeTab === 'mb52'
      ? SAP_MB52_DATABASE
      : activeTab === 'me54'
      ? SAP_ME5A_DATABASE
      : activeTab === 'me2n'
      ? SAP_ME2N_DATABASE
      : SAP_MB25_DATABASE;
  const effectiveList = activeCustomList.length > 0 ? activeCustomList : defaultList;
  const isUsingCustom = activeCustomList.length > 0;

  const handleTabSwitch = (nextTab: SapTabKey) => {
    setActiveTab(nextTab);
    setParsedRows([]);
    setPasteText('');
    setFileName('');
    setFeedback(null);
  };

  const handleFilePick = (file: File) => {
    setFileName(file.name);
    setFeedback(null);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: 'array' });
        const sheetName = wb.SheetNames[0];
        if (!sheetName) {
          setFeedback({ type: 'error', msg: 'Sheet Excel tidak ditemukan.' });
          return;
        }
        const ws = wb.Sheets[sheetName];
        const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' }) as unknown[][];
        const parsed = parseSapRows(activeTab, rows);
        setParsedRows(parsed);
        if (parsed.length === 0) {
          setFeedback({ type: 'warning', msg: `Tidak ada baris ${activeTab.toUpperCase()} valid yang terbaca.` });
        }
      } catch (err: any) {
        setFeedback({ type: 'error', msg: err?.message || 'Gagal membaca file Excel/CSV.' });
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handlePasteChange = (text: string) => {
    setPasteText(text);
    setFeedback(null);
    const trimmed = text.trim();
    if (!trimmed) {
      setParsedRows([]);
      return;
    }
    const lines = trimmed.split(/\r?\n/).filter(l => l.trim() !== '');
    const delim = lines.some(l => l.includes('\t')) ? '\t' : (lines.some(l => l.includes(';')) ? ';' : ',');
    const rows = lines.map(l => l.split(delim).map(c => c.trim()));
    const parsed = parseSapRows(activeTab, rows);
    setParsedRows(parsed);
  };

  const handleSaveDataset = async () => {
    if (parsedRows.length === 0) return;
    setSaving(true);
    setFeedback(null);
    try {
      let nextPayload = parsedRows;
      if (saveStrategy === 'merge' && activeCustomList.length > 0) {
        nextPayload = [...activeCustomList, ...parsedRows];
      }

      const res = await fetch(`/api/sap-datasets/${activeTab}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          records: nextPayload,
          operator: userName,
          persona: activePersona,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan dataset SAP');

      const updatedState: SapDatasetsState = data.datasets || {
        ...datasets,
        [activeTab]: nextPayload,
      };
      onDatasetsUpdated(updatedState);
      setParsedRows([]);
      setPasteText('');
      setFileName('');
      setFeedback({
        type: 'success',
        msg: `Data SAP ${activeTab.toUpperCase()} (${nextPayload.length} baris) berhasil disimpan ke database!`,
      });
    } catch (err: any) {
      setFeedback({ type: 'error', msg: err?.message || 'Gagal menyimpan data SAP.' });
    } finally {
      setSaving(false);
    }
  };

  const handleResetDataset = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/sap-datasets/${activeTab}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.datasets) {
        onDatasetsUpdated(data.datasets);
        setFeedback({ type: 'warning', msg: `Data custom ${activeTab.toUpperCase()} direset.` });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', msg: err?.message || 'Gagal mereset data.' });
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadTemplate = () => {
    let headers: string[] = [];
    let sample: any[] = [];
    if (activeTab === 'mb52') {
      headers = ['Material', 'Material Description', 'Plant', 'SLoc', 'Unrestricted', 'Base Unit of Measurement'];
      sample = ['6215326', 'GASKET,SPW:RD;FIL;514 X 540 X 4.5MM;PTFE', 'Pusri PIIB', '0001', 4, 'EA'];
    } else if (activeTab === 'me54') {
      headers = ['Purchase Req', 'Material', 'Material Description', 'Qty Requested', 'UOM', 'Req Date', 'Requisitioner'];
      sample = ['10045821', '6215326', 'GASKET,SPW:RD;FIL;514 X 540 X 4.5MM;PTFE', 2, 'EA', '15-Jan-26', 'RENHAR'];
    } else if (activeTab === 'me2n') {
      headers = ['Purchasing Docs', 'Material', 'Material Description', 'Order Qty', 'Order Unit', 'Vendor'];
      sample = ['4500098214', '6215326', 'GASKET,SPW:RD;FIL;514 X 540 X 4.5MM;PTFE', 2, 'EA', 'PT GASKET INDONESIA'];
    } else {
      headers = ['Reservation', 'Material', 'Material Description', 'Plant', 'Reqmt Qty', 'UOM', 'Order', 'Req Date'];
      sample = ['0001234567', '6215326', 'GASKET,SPW:RD;FIL;514 X 540 X 4.5MM;PTFE', 'Pusri PIIB', 4, 'EA', '800000015972', '15-Jan-26'];
    }

    const ws = XLSX.utils.aoa_to_sheet([headers, sample]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, activeTab.toUpperCase());
    XLSX.writeFile(wb, `Template_SAP_${activeTab.toUpperCase()}.xlsx`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 px-6 py-4 text-white flex items-center justify-between border-b border-slate-700">
          <div className="flex items-center gap-3">
            <span className="p-2 bg-blue-500/20 text-blue-300 border border-blue-400/30 rounded-xl">
              <Database size={20} />
            </span>
            <div>
              <h3 className="text-sm font-black tracking-wide uppercase font-mono">
                Update &amp; Sinkronisasi Data SAP (MB52, ME54, ME2N, MB25)
              </h3>
              <p className="text-xs text-slate-300">
                Unggah atau tempel data ekspor SAP terbaru untuk ditarik otomatis ke kolom QOH, No/Qty PR, No/Qty PO, dan No Reservasi.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700/60 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* 4 SAP Transaction Tabs */}
        <div className="bg-slate-100 px-6 pt-3 border-b border-slate-200 flex items-center gap-2 overflow-x-auto">
          {[
            { key: 'mb52' as SapTabKey, label: '1. MB52 (QOH)', dot: 'bg-emerald-500', count: datasets.mb52.length || SAP_MB52_DATABASE.length, custom: datasets.mb52.length > 0 },
            { key: 'me54' as SapTabKey, label: '2. ME54 / ME5A (PR)', dot: 'bg-blue-500', count: datasets.me54.length || SAP_ME5A_DATABASE.length, custom: datasets.me54.length > 0 },
            { key: 'me2n' as SapTabKey, label: '3. ME2N (PO)', dot: 'bg-amber-500', count: datasets.me2n.length || SAP_ME2N_DATABASE.length, custom: datasets.me2n.length > 0 },
            { key: 'mb25' as SapTabKey, label: '4. MB25 (No Reservasi)', dot: 'bg-purple-500', count: datasets.mb25.length, custom: datasets.mb25.length > 0 },
          ].map(tab => (
            <button
              key={tab.key}
              type="button"
              onClick={() => handleTabSwitch(tab.key)}
              className={`px-3.5 py-2 text-xs font-mono font-bold rounded-t-lg border-t border-x transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap ${
                activeTab === tab.key
                  ? 'bg-white text-slate-900 border-slate-200 border-b-white -mb-px shadow-2xs'
                  : 'bg-slate-200/70 text-slate-600 border-transparent hover:bg-slate-200'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${tab.dot}`} />
              <span>{tab.label}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded font-bold ${tab.custom ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {feedback && (
            <div
              className={`rounded-xl px-4 py-2.5 border text-xs font-medium flex items-center justify-between gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : feedback.type === 'warning'
                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              <div className="flex items-center gap-2">
                {feedback.type === 'success' ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                <span>{feedback.msg}</span>
              </div>
              <button type="button" onClick={() => setFeedback(null)} className="cursor-pointer">
                <X size={13} />
              </button>
            </div>
          )}

          {/* Mapping Rule Info + Template Download */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div>
              <p className="font-bold text-slate-900 font-mono">
                {activeTab === 'mb52' && 'Rule SAP MB52 → Kolom QOH & UOM'}
                {activeTab === 'me54' && 'Rule SAP ME54 / ME5A → Kolom No PR & Qty PR'}
                {activeTab === 'me2n' && 'Rule SAP ME2N → Kolom No PO & Qty PO'}
                {activeTab === 'mb25' && 'Rule SAP MB25 → Kolom No Reservasi (sebelum kolom Rekap / Hasil Identifikasi)'}
              </p>
              <p className="text-[11px] text-slate-600 mt-0.5">
                {activeTab === 'mb52' && 'Membaca kolom: Material (Matcode), Unrestricted (QOH), Base Unit of Measurement (UOM), Plant.'}
                {activeTab === 'me54' && 'Membaca kolom: Purchase Req (No PR), Material (Matcode), Qty Requested (Qty PR), UOM.'}
                {activeTab === 'me2n' && 'Membaca kolom: Purchasing Docs (No PO), Material (Matcode), Order Qty (Qty PO), Order Unit.'}
                {activeTab === 'mb25' && 'Membaca kolom: Reservation / No Reservasi, Material (Matcode), Order (No Order), Reqmt Qty, Plant.'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleDownloadTemplate}
                className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 flex items-center gap-1.5 cursor-pointer"
              >
                <Download size={13} />
                <span>Template {activeTab.toUpperCase()}</span>
              </button>
              {isUsingCustom && (
                <button
                  type="button"
                  onClick={handleResetDataset}
                  disabled={saving}
                  className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg text-xs font-semibold text-rose-700 flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 size={12} />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          {/* Upload / Paste Input Zone */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInputMode('file')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1.5 ${
                    inputMode === 'file' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  <Upload size={13} />
                  <span>Upload Excel / CSV ({activeTab.toUpperCase()})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode('paste')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer flex items-center gap-1.5 ${
                    inputMode === 'paste' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  <ClipboardPaste size={13} />
                  <span>Paste dari Excel / SAP</span>
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <label className="text-slate-500 font-semibold">Mode Simpan:</label>
                <select
                  value={saveStrategy}
                  onChange={(e) => setSaveStrategy(e.target.value as any)}
                  className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold text-slate-800"
                >
                  <option value="replace">Ganti Data {activeTab.toUpperCase()} (Replace)</option>
                  <option value="merge">Tambahkan ke Data Ada (Append)</option>
                </select>
              </div>
            </div>

            {inputMode === 'file' ? (
              <div
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const f = e.dataTransfer.files?.[0];
                  if (f) handleFilePick(f);
                }}
                className="border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl p-6 text-center bg-slate-50/60 hover:bg-blue-50/30 cursor-pointer transition-colors"
              >
                <input
                  ref={fileRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFilePick(f);
                  }}
                />
                <Upload size={22} className="mx-auto text-blue-600 mb-1.5" />
                <p className="text-xs font-bold text-slate-800">
                  {fileName ? `File dipilih: ${fileName}` : `Klik atau tarik file ekspor SAP ${activeTab.toUpperCase()} (.xlsx / .xls / .csv) ke sini`}
                </p>
              </div>
            ) : (
              <textarea
                rows={4}
                value={pasteText}
                onChange={(e) => handlePasteChange(e.target.value)}
                placeholder={`Tempel tabel hasil copy dari Excel / SAP ${activeTab.toUpperCase()} (beserta baris header kolom)...`}
                className="w-full p-3 text-xs font-mono bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-500 focus:bg-white"
              />
            )}

            {parsedRows.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <span className="text-xs font-bold text-emerald-700">
                  ✓ {parsedRows.length} baris {activeTab.toUpperCase()} siap disimpan!
                  {activeTab === 'mb25' && parsedRows[0]?.reservation ? ` (Contoh No Reservasi: ${parsedRows[0].reservation})` : ''}
                </span>
                <button
                  type="button"
                  onClick={handleSaveDataset}
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  {saving && <RefreshCw size={13} className="animate-spin" />}
                  <span>Simpan Data {activeTab.toUpperCase()} ({parsedRows.length} baris)</span>
                </button>
              </div>
            )}
          </div>

          {/* Active Database Preview Table */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-800">
                Data Aktif {activeTab.toUpperCase()} ({effectiveList.length} baris{' '}
                {isUsingCustom ? '• Data Upload User' : activeTab === 'mb25' ? '• Kosong, silakan upload MB25' : '• Data Standar'})
              </span>
              <span className="text-[11px] text-slate-500">Menampilkan maks. 12 baris pertama</span>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-[11px] border-collapse">
                <thead>
                  {activeTab === 'mb52' && (
                    <tr className="bg-slate-100 text-slate-700 font-mono uppercase">
                      <th className="p-2 border-r border-slate-200">Material</th>
                      <th className="p-2 border-r border-slate-200">Description</th>
                      <th className="p-2 border-r border-slate-200">Plant</th>
                      <th className="p-2 border-r border-slate-200 text-right">Unrestricted (QOH)</th>
                      <th className="p-2 text-center">UOM</th>
                    </tr>
                  )}
                  {activeTab === 'me54' && (
                    <tr className="bg-slate-100 text-slate-700 font-mono uppercase">
                      <th className="p-2 border-r border-slate-200">Purchase Req</th>
                      <th className="p-2 border-r border-slate-200">Material</th>
                      <th className="p-2 border-r border-slate-200">Description</th>
                      <th className="p-2 border-r border-slate-200 text-right">Qty Requested</th>
                      <th className="p-2 border-r border-slate-200 text-center">UOM</th>
                      <th className="p-2">Requisitioner</th>
                    </tr>
                  )}
                  {activeTab === 'me2n' && (
                    <tr className="bg-slate-100 text-slate-700 font-mono uppercase">
                      <th className="p-2 border-r border-slate-200">Purchasing Docs</th>
                      <th className="p-2 border-r border-slate-200">Material</th>
                      <th className="p-2 border-r border-slate-200">Description</th>
                      <th className="p-2 border-r border-slate-200 text-right">Order Qty</th>
                      <th className="p-2 border-r border-slate-200 text-center">Order Unit</th>
                      <th className="p-2">Vendor</th>
                    </tr>
                  )}
                  {activeTab === 'mb25' && (
                    <tr className="bg-purple-50 text-purple-950 font-mono uppercase">
                      <th className="p-2 border-r border-slate-200">Reservation (No Reservasi)</th>
                      <th className="p-2 border-r border-slate-200">Material</th>
                      <th className="p-2 border-r border-slate-200">Description</th>
                      <th className="p-2 border-r border-slate-200">Plant</th>
                      <th className="p-2 border-r border-slate-200 text-right">Reqmt Qty</th>
                      <th className="p-2 border-r border-slate-200 text-center">UOM</th>
                      <th className="p-2">Order</th>
                    </tr>
                  )}
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {effectiveList.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-6 text-center text-slate-400 font-sans">
                        Belum ada data {activeTab.toUpperCase()} yang diunggah. Silakan upload atau paste file SAP {activeTab.toUpperCase()} di atas.
                      </td>
                    </tr>
                  ) : (
                    effectiveList.slice(0, 12).map((row: any, i: number) => (
                      <tr key={i} className="hover:bg-slate-50">
                        {activeTab === 'mb52' && (
                          <>
                            <td className="p-2 border-r border-slate-100 font-bold">{row.material}</td>
                            <td className="p-2 border-r border-slate-100 font-sans">{row.materialDesc || '-'}</td>
                            <td className="p-2 border-r border-slate-100">{row.plant || '-'}</td>
                            <td className="p-2 border-r border-slate-100 text-right font-bold text-emerald-700">{row.unrestricted}</td>
                            <td className="p-2 text-center">{row.baseUnitOfMeasurement}</td>
                          </>
                        )}
                        {activeTab === 'me54' && (
                          <>
                            <td className="p-2 border-r border-slate-100 font-bold text-blue-700">{row.purchaseReq}</td>
                            <td className="p-2 border-r border-slate-100 font-bold">{row.material}</td>
                            <td className="p-2 border-r border-slate-100 font-sans">{row.materialDesc || '-'}</td>
                            <td className="p-2 border-r border-slate-100 text-right font-bold">{row.qtyRequested}</td>
                            <td className="p-2 border-r border-slate-100 text-center">{row.uom}</td>
                            <td className="p-2 font-sans">{row.requisitioner || '-'}</td>
                          </>
                        )}
                        {activeTab === 'me2n' && (
                          <>
                            <td className="p-2 border-r border-slate-100 font-bold text-amber-700">{row.purchasingDocs}</td>
                            <td className="p-2 border-r border-slate-100 font-bold">{row.material}</td>
                            <td className="p-2 border-r border-slate-100 font-sans">{row.materialDesc || '-'}</td>
                            <td className="p-2 border-r border-slate-100 text-right font-bold">{row.orderQty}</td>
                            <td className="p-2 border-r border-slate-100 text-center">{row.orderUnit}</td>
                            <td className="p-2 font-sans">{row.vendorName || '-'}</td>
                          </>
                        )}
                        {activeTab === 'mb25' && (
                          <>
                            <td className="p-2 border-r border-slate-100 font-bold text-purple-800">{row.reservation}</td>
                            <td className="p-2 border-r border-slate-100 font-bold">{row.material}</td>
                            <td className="p-2 border-r border-slate-100 font-sans">{row.materialDesc || '-'}</td>
                            <td className="p-2 border-r border-slate-100">{row.plant || '-'}</td>
                            <td className="p-2 border-r border-slate-100 text-right font-bold">{row.reqmtQty ?? 0}</td>
                            <td className="p-2 border-r border-slate-100 text-center">{row.uom || '-'}</td>
                            <td className="p-2">{row.orderNo || '-'}</td>
                          </>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-[11px] text-slate-500 font-mono">
            Aktif: MB52 ({datasets.mb52.length || SAP_MB52_DATABASE.length}) • ME54 ({datasets.me54.length || SAP_ME5A_DATABASE.length}) • ME2N ({datasets.me2n.length || SAP_ME2N_DATABASE.length}) • MB25 ({datasets.mb25.length})
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Tutup
            </button>
            {onApplyToTable && (
              <button
                type="button"
                onClick={() => {
                  onApplyToTable(datasets);
                  onClose();
                }}
                className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-lg text-xs font-bold font-mono cursor-pointer flex items-center gap-2 shadow-md"
              >
                <Sparkles size={14} />
                <span>Tarik &amp; Terapkan ke Tabel Identifikasi Sekarang</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
