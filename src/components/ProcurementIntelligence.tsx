/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { i18n } from '../locales';
import { PurchaseRequisition, Language, UserPersona, Material } from '../types';
import {
  Search,
  FileSpreadsheet,
  Download,
  Plus,
  X,
  FileCheck,
  Building2,
  Calendar,
  Layers,
  Sparkles,
  RotateCcw,
  AlertTriangle,
  PackageSearch,
  ArrowRight,
  Database,
  Boxes,
  CheckCircle2,
  Upload,
  Save,
  Printer,
  Trash2,
  CheckSquare,
  Square,
  Check,
  FileText,
  Edit3
} from 'lucide-react';
import {
  INITIAL_PR_IDENTIFICATION_RECORDS,
  PRIdentificationRecord,
} from '../data/procurementRecords';
import { R18_FAST_MOVING_DATABASE } from '../data/r18Database';
import {
  applySapExtractionRules,
  ApplyExtractionResult,
} from '../lib/sapExtractionEngine';
import { generateAnalysisPoints } from '../utils/procurementSuggestions';
import { SapDataUpdateModal, SapDatasetsState, SapTabKey } from './SapDataUpdateModal';
import { CalendarPickerPopover } from './CalendarPickerPopover';
import { exportTransmittalToPdf } from '../utils/transmittalPdfExport';
import { parseToDateInputValue, formatFromDateInput } from '../utils/dateUtils';
export { parseToDateInputValue, formatFromDateInput };

export const PLANT_OPTIONS: string[] = [
  'Pusri PIB',
  'Pusri PIIB',
  'Pusri PIII',
  'Pusri PIV',
  'Pusri PPU',
  'Pusri NPK1',
  'Pusri NPK2',
  'General',
];

interface ProcurementProps {
  prs: PurchaseRequisition[];
  materials?: Material[];
  lang: Language;
  activePersona: UserPersona;
  userName: string;
  onRefresh: () => void;
  onOpenUploadDatabase?: () => void;
  onNavigateToPRIdentification?: (matcode?: string) => void;
  records?: PRIdentificationRecord[];
  onUpdateRecords?: (records: PRIdentificationRecord[]) => void;
  sapDatasets?: SapDatasetsState;
  onUpdateSapDatasets?: (next: SapDatasetsState) => void;
}

export function ProcurementIntelligence({
  materials = [],
  lang,
  activePersona,
  userName,
  onOpenUploadDatabase,
  onNavigateToPRIdentification,
  records: externalRecords,
  onUpdateRecords,
  sapDatasets: externalSapDatasets,
  onUpdateSapDatasets,
}: ProcurementProps) {
  const t = i18n[lang];

  // Records state (supports shared state with App.tsx and PRIdentificationView)
  const [internalRecords, setInternalRecords] = useState<PRIdentificationRecord[]>([]);
  const records = externalRecords ?? internalRecords;
  const setRecords = (updater: PRIdentificationRecord[] | ((prev: PRIdentificationRecord[]) => PRIdentificationRecord[])) => {
    const nextVal = typeof updater === 'function' ? updater(records) : updater;
    setInternalRecords(nextVal);
    if (onUpdateRecords) {
      onUpdateRecords(nextVal);
    }
  };
  
  // Header MR Controls
  const [selectedNoMr, setSelectedNoMr] = useState<string>('');
  const [kodeMr, setKodeMr] = useState<string>('PSP/MR/2026');

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedAbc, setSelectedAbc] = useState<string>('ALL');
  const [selectedPlant, setSelectedPlant] = useState<string>('ALL');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);

  // Modal for adding new identification request
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [newMatcode, setNewMatcode] = useState<string>('');
  const [newDesc, setNewDesc] = useState<string>('');
  const [newNoDof, setNewNoDof] = useState<string>('');
  const [newKodeDof, setNewKodeDof] = useState<string>('F/PL/F2032/IT/2026');
  const [newTanggalSurat, setNewTanggalSurat] = useState<string>('26-Agu-26');
  const [newNoOrder, setNewNoOrder] = useState<string>('800000016100');
  const [newAgreement, setNewAgreement] = useState<string>('4600001289');
  const [newEquipment, setNewEquipment] = useState<string>('');
  const [newPlant, setNewPlant] = useState<string>('Pusri PIIB');
  const [newAbc, setNewAbc] = useState<'A' | 'B' | 'C' | 'D' | 'E'>('B');
  const [newQor, setNewQor] = useState<number>(4);
  const [newUom, setNewUom] = useState<string>('EA');
  const [newQoh, setNewQoh] = useState<number>(0);
  const [newQtyPr, setNewQtyPr] = useState<number>(0);
  const [newQtyPo, setNewQtyPo] = useState<number>(0);
  const [newPrPoJalan, setNewPrPoJalan] = useState<string>('-');
  const [newTglButuh, setNewTglButuh] = useState<string>('31-Des-26');
  const [newRevisi, setNewRevisi] = useState<string>('-');
  const [newMrpType, setNewMrpType] = useState<string>('PD');
  const [modalSearchMatch, setModalSearchMatch] = useState<boolean>(false);

  // SAP Data Extraction & Update Modal State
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

  const [isApplyingRules, setIsApplyingRules] = useState<boolean>(false);
  const [lastAppliedRuleResult, setLastAppliedRuleResult] = useState<ApplyExtractionResult | null>(null);
  const [showSapDatabaseModal, setShowSapDatabaseModal] = useState<boolean>(false);
  const [showSyncSuccessToast, setShowSyncSuccessToast] = useState<boolean>(false);
  const [activeSapDbTab, setActiveSapDbTab] = useState<SapTabKey>('mb52');

  // Final Result Table & PDF Export State
  const [showFinalResultModal, setShowFinalResultModal] = useState<boolean>(false);
  const [showSaveSuccessBanner, setShowSaveSuccessBanner] = useState<boolean>(false);
  const [transmittalViewMode, setTransmittalViewMode] = useState<'worksheet' | 'finalResult'>('worksheet');
  const [lastAddedMatcode, setLastAddedMatcode] = useState<string | null>(null);
  const [showAddedRowToast, setShowAddedRowToast] = useState<{ code: string; count: number } | null>(null);

  // Multi-Search & Batch Add Matcode State
  const [showMultiSearchModal, setShowMultiSearchModal] = useState<boolean>(false);
  const [multiSearchFilter, setMultiSearchFilter] = useState<string>('');
  const [selectedMatcodesBatch, setSelectedMatcodesBatch] = useState<string[]>([]);
  const [quickAddQuery, setQuickAddQuery] = useState<string>('');

  // Interactive Visual Calendar Popover Picker State for TGL BUTUH
  const [activeCalendarPicker, setActiveCalendarPicker] = useState<{
    type: 'row' | 'newModal';
    recordId?: string;
    currentValue: string;
    anchorRect?: { top: number; left: number; bottom: number; right: number };
  } | null>(null);

  // Direct Auto-Apply SAP Extraction Rules (using active uploaded MB52, ME54, ME2N, MB25 or fallback defaults)
  const handleExecuteSapExtraction = (overrideDatasets?: SapDatasetsState) => {
    const activeDs = overrideDatasets || sapDatasets;
    setIsApplyingRules(true);
    setTimeout(() => {
      const result = applySapExtractionRules(
        records,
        activeDs.mb52,
        activeDs.me54,
        activeDs.me2n,
        activeDs.mb25
      );
      setRecords(result.records);
      setLastAppliedRuleResult(result);
      setIsApplyingRules(false);
      setShowSyncSuccessToast(true);
      setTimeout(() => setShowSyncSuccessToast(false), 7000);
    }, 250);
  };

  // Update single row field directly (equipment, qor, noDof, kodeDof, noOrder, noPr, qtyPr, noPo, qtyPo, tglButuh, revisi, plant)
  const handleUpdateRecordField = (
    id: string,
    field: keyof PRIdentificationRecord,
    value: any
  ) => {
    setRecords((prev) => {
      // If row being edited is a search match from master data not yet in records, copy it over first
      let currentList = prev;
      const alreadyInList = prev.some((r) => r.id === id);
      if (!alreadyInList) {
        const masterItem = INITIAL_PR_IDENTIFICATION_RECORDS.find((r) => r.id === id);
        if (masterItem) {
          currentList = [...prev, masterItem];
        }
      }

      return currentList.map((rec) => {
        if (rec.id !== id) return rec;

        const updatedRec = {
          ...rec,
          [field]: value,
          ...(field === 'noDof' ? { noSurat: value } : {}),
        };

        const targetRevisi = field === 'revisi' ? value : rec.revisi;
        const targetQor = field === 'qor' ? value : rec.qor;
        const targetQoh = field === 'qoh' ? value : rec.qoh;
        const targetQtyPr = field === 'qtyPr' ? value : (rec.qtyPr || 0);
        const targetQtyPo = field === 'qtyPo' ? value : (rec.qtyPo || 0);
        const targetNoPr = field === 'noPr' ? value : rec.noPr;
        const targetNoPo = field === 'noPo' ? value : rec.noPo;
        const targetNoDof = field === 'noDof' ? value : rec.noDof;
        const targetKodeDof = field === 'kodeDof' ? value : rec.kodeDof;
        const targetTanggalSurat = field === 'tanggalSurat' ? value : rec.tanggalSurat;
        const targetNoReservasi = field === 'noReservasi' ? value : rec.noReservasi;

        // Recalculate analysis points immediately
        const newAnalysis = generateAnalysisPoints(
          targetRevisi,
          targetNoDof,
          targetKodeDof,
          targetTanggalSurat,
          targetQor,
          rec.uom,
          targetQoh,
          rec.agreement || '-',
          targetQtyPr,
          targetQtyPo,
          targetNoPr,
          targetNoPo,
          targetNoReservasi
        );

        return {
          ...updatedRec,
          hasilIdentifikasi: newAnalysis,
        };
      });
    });
  };

  // Delete row from Transmittal worksheet
  const handleDeleteRow = (id: string) => {
    setRecords((prev) => prev.filter((r) => r.id !== id));
  };

  // Add single matcode to Transmittal worksheet (auto-pulls uploaded SAP MB52, ME54, ME2N, MB25)
  const handleAddMatcodeToTransmittal = (matcodeToAdd: string, customDesc?: string) => {
    const cleanCode = matcodeToAdd.trim();
    if (!cleanCode) return;

    // Reset search query so that newly added row and all existing rows are immediately visible
    setSearchQuery('');

    // Check master initial database first for rich authentic data
    const master = INITIAL_PR_IDENTIFICATION_RECORDS.find((r) => r.matcode.toLowerCase() === cleanCode.toLowerCase());
    const r18 = R18_FAST_MOVING_DATABASE.find((r) => r.matcode.toLowerCase() === cleanCode.toLowerCase());
    const mat = materials.find((m) => (m.sapCode || m.id).toLowerCase() === cleanCode.toLowerCase());
    const existing = records.find((r) => r.matcode.toLowerCase() === cleanCode.toLowerCase());

    const desc = customDesc || master?.desc || r18?.desc || mat?.name || mat?.description || existing?.desc || `Material ${cleanCode}`;
    const uom = master?.uom || r18?.uom || mat?.uom || existing?.uom || 'EA';
    const qoh = master?.qoh ?? r18?.qoh ?? mat?.stocks?.reduce((s, x) => s + (x.onHand || 0), 0) ?? existing?.qoh ?? 0;
    const defaultPlant = master?.plant || records[0]?.plant || 'Pusri PIIB';
    const defaultNoDof = master?.noDof || records[0]?.noDof || selectedNoMr || '11983';
    const defaultKodeDof = master?.kodeDof || records[0]?.kodeDof || kodeMr || 'PSP/MR/2026';
    const defaultNoOrder = master?.noOrder || records[0]?.noOrder || '800000015972';
    const defaultTanggalSurat = master?.tanggalSurat || records[0]?.tanggalSurat || '15-Jan-26';
    const defaultEquipment = master?.equipment || records[0]?.equipment || 'Pusri Area Unit';
    const defaultQor = master?.qor || 1;
    const defaultQtyPr = master?.qtyPr || 0;
    const defaultQtyPo = master?.qtyPo || 0;
    const defaultNoPr = master?.noPr || '-';
    const defaultNoPo = master?.noPo || '-';
    const defaultAgreement = master?.agreement || '-';
    const defaultTglButuh = master?.tglButuh || records[0]?.tglButuh || '31-Des-26';
    const defaultRevisi = master?.revisi || '-';
    const defaultMrpType = master?.mrpType || r18?.mrpType || 'PD';
    const defaultAbc = master?.abc || (r18?.category as any) || (mat?.classification?.[0] as any) || 'B';

    const analysis = master?.hasilIdentifikasi || generateAnalysisPoints(
      defaultRevisi,
      defaultNoDof,
      defaultKodeDof,
      defaultTanggalSurat,
      defaultQor,
      uom,
      qoh,
      defaultAgreement,
      defaultQtyPr,
      defaultQtyPo,
      defaultNoPr,
      defaultNoPo,
      master?.noReservasi || ''
    );

    const draftRec: PRIdentificationRecord = {
      id: `pr-tx-${cleanCode}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      noMr: selectedNoMr || master?.noMr || records[0]?.noMr || '11983',
      kodeMr: kodeMr || master?.kodeMr || records[0]?.kodeMr || 'PSP/MR/2026',
      noSurat: defaultNoDof,
      noDof: defaultNoDof,
      kodeDof: defaultKodeDof,
      tanggalSurat: defaultTanggalSurat,
      tanggalDisposisi: defaultTanggalSurat,
      requestor: master?.requestor || records[0]?.requestor || 'RENHAR',
      itemNo: records.length + 1,
      stockType: 'stock',
      matcode: cleanCode,
      desc: desc,
      equipment: defaultEquipment,
      plant: defaultPlant,
      abc: defaultAbc,
      qor: defaultQor,
      uom: uom,
      noOrder: defaultNoOrder,
      agreement: defaultAgreement,
      qoh: qoh,
      qtyPr: defaultQtyPr,
      qtyPo: defaultQtyPo,
      noPr: defaultNoPr,
      noPo: defaultNoPo,
      noReservasi: master?.noReservasi || '',
      prPoJalan: master?.prPoJalan || '-',
      tglButuh: defaultTglButuh,
      revisi: defaultRevisi,
      mrpType: defaultMrpType,
      hasilIdentifikasi: analysis,
    };

    // Enrich automatically with active SAP datasets (MB52, ME54, ME2N, MB25)
    const enriched = applySapExtractionRules(
      [draftRec],
      sapDatasets.mb52,
      sapDatasets.me54,
      sapDatasets.me2n,
      sapDatasets.mb25
    ).records[0] || draftRec;

    // Appended directly below existing items (muncul dibawahnya)!
    setRecords((prev) => {
      const nextList = [...prev, enriched];
      setShowAddedRowToast({ code: cleanCode, count: nextList.length });
      return nextList;
    });
    setLastAddedMatcode(cleanCode);
    setTimeout(() => setLastAddedMatcode(null), 3500);
    setTimeout(() => setShowAddedRowToast(null), 4000);
  };

  // Batch add selected matcodes
  const handleBatchAddMatcodes = () => {
    if (selectedMatcodesBatch.length === 0) return;
    setSearchQuery('');
    selectedMatcodesBatch.forEach((code) => {
      handleAddMatcodeToTransmittal(code);
    });
    setSelectedMatcodesBatch([]);
    setShowMultiSearchModal(false);
  };

  // Save transmittal and show final result
  const handleSaveAndShowFinalResult = () => {
    if (onUpdateRecords) {
      onUpdateRecords(records);
    }
    setTransmittalViewMode('finalResult');
    setShowFinalResultModal(true);
    setShowSaveSuccessBanner(true);
    setTimeout(() => setShowSaveSuccessBanner(false), 6000);
  };

  // Download PDF
  const handleDownloadPdf = () => {
    exportTransmittalToPdf(records, {
      noMr: selectedNoMr || records[0]?.noMr || 'PSP/MR/2026',
      kodeMr: kodeMr || records[0]?.kodeMr || 'PSP/MR/2026',
      tanggalSurat: records[0]?.tanggalSurat || '15-Jan-2026',
      requestor: records[0]?.requestor || 'RENHAR',
      plant: records[0]?.plant || 'Pusri PIIB',
      userName: 'Perencana Pemeliharaan',
    });
  };

  // Helper for structured suggestion and decision workflow strictly adhering to procurement rules:
  // - Bila terdapat QOH disarankan memanfaatkan QOH yang ada, qty penerbitan PR disarankan sisa (QOR-QOH), JIKA MINUS = 0.
  // - Bila terdapat PR berjalan/PO berjalan agar dapat dikonfirmasi terlebih dahulu ke requester apakah PR/PO berjalan tersebut sudah memenuhi kebutuhan. Quantity PR menyesuaikan sisa kekurangan.
  //   * Bila hasil konfirmasi tetap memakai PR/PO berjalan agar dapat dikonfirmasi ke Departemen Pengadaan Barang apakah PR/PO berjalan tsb masih valid.
  //   * Bila hasil konfirmasi tetap dilanjutkan maka penerbitan PR sesuai dengan QOR yg diminta.
  const generateSuggestionDetails = (
    qor: number,
    qoh: number,
    qtyPr: number = 0,
    qtyPo: number = 0,
    uom: string = 'EA'
  ) => {
    const safeQor = Math.max(0, qor || 0);
    const safeQoh = Math.max(0, qoh || 0);
    const safePr = Math.max(0, qtyPr || 0);
    const safePo = Math.max(0, qtyPo || 0);

    // Qty penerbitan PR disarankan sisa (QOR-QOH), JIKA MINUS = 0
    const sisaPr = Math.max(0, safeQor - safeQoh);
    const hasPr = safePr > 0;
    const hasPo = safePo > 0;
    const hasPrPo = hasPr || hasPo;

    const prPoTextParts: string[] = [];
    if (hasPr) prPoTextParts.push(`PR Berjalan (${safePr} ${uom})`);
    if (hasPo) prPoTextParts.push(`PO Berjalan (${safePo} ${uom})`);
    const prPoDetail = prPoTextParts.join(' dan ');

    // 1. Pemanfaatan QOH:
    // "bila terdapat QOH disarankan memanfaatkan QOH yang ada, qty penerbitan PR disarankan sisa (QOR-QOH), JIKA MINUS = 0."
    const qohSuggestion = safeQoh > 0
      ? `Bila terdapat QOH (${safeQoh} ${uom}) disarankan memanfaatkan QOH yang ada, qty penerbitan PR disarankan sisa (QOR - QOH) = ${sisaPr} ${uom}, jika minus = 0.${
          sisaPr === 0 ? ' (Kebutuhan terpenuhi penuh oleh QOH, PR baru = 0).' : ''
        }`
      : `Tidak terdapat QOH di gudang (QOH = 0 ${uom}). Qty penerbitan PR disarankan sesuai QOR yang diminta (${safeQor} ${uom}).`;

    // 2. PR Berjalan / PO Berjalan:
    // "BILA TERDAPAT PR BERJALAN/PO BERJALAN AGAR DAPAT DIKONFIRMASI TERLEBIH DAHULU KE REQUESTER APAKAH PR/PO BERJALAN TERSEBUT SUDAH MEMENUHI KEBUTUHAN. QUANTITY PR MENYESUAIKAN SISA KEKURANGAN"
    // "- BILA HASIL KONFIRMASI TETAP MEMAKAI PR/PO BERJALAN AGAR DAPAT DIKONFIRMASI KE DEPARTEMEN PENGADAAN BARANG APAKAH PR/PO BERJALAN TSB MASIH VALID."
    // "- BILA HASIL KONFIRMASI TETAP DILANJUTKAN MAKA PENERBITAN PR SESUAI DENGAN QOR YG DIMINTA"
    const prPoMainNotice = hasPrPo
      ? `Bila terdapat PR berjalan/PO berjalan (${prPoDetail}) agar dapat dikonfirmasi terlebih dahulu ke requester apakah PR/PO berjalan tersebut sudah memenuhi kebutuhan. Quantity PR menyesuaikan sisa kekurangan.`
      : null;

    const prPoSubPoints: string[] = hasPrPo
      ? [
          'Bila hasil konfirmasi tetap memakai PR/PO berjalan agar dapat dikonfirmasi ke Departemen Pengadaan Barang apakah PR/PO berjalan tsb masih valid.',
          `Bila hasil konfirmasi tetap dilanjutkan maka penerbitan PR sesuai dengan QOR yg diminta (${safeQor} ${uom}).`
        ]
      : [];

    const fullSummaryText = [
      `• Pemanfaatan QOH: ${qohSuggestion}`,
      ...(prPoMainNotice ? [`• PR/PO Berjalan: ${prPoMainNotice}`] : []),
      ...prPoSubPoints.map((sub) => `  - ${sub}`)
    ].join('\n');

    return {
      safeQor,
      safeQoh,
      safePr,
      safePo,
      sisaPr,
      hasPrPo,
      hasPr,
      hasPo,
      prPoDetail,
      qohSuggestion,
      prPoMainNotice,
      prPoSubPoints,
      fullSummaryText,
    };
  };

  // Filter records based on search query, selected MR, ABC, or Plant
  const filteredRecords = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const mrFilter = selectedNoMr.trim().toLowerCase();

    const matchesFilter = (r: PRIdentificationRecord) => {
      const matchesSearch =
        !query ||
        r.matcode.toLowerCase().includes(query) ||
        r.desc.toLowerCase().includes(query) ||
        r.noDof.toLowerCase().includes(query) ||
        r.kodeDof.toLowerCase().includes(query) ||
        r.noOrder.toLowerCase().includes(query) ||
        (r.agreement && r.agreement.toLowerCase().includes(query)) ||
        r.equipment.toLowerCase().includes(query) ||
        r.plant.toLowerCase().includes(query) ||
        r.hasilIdentifikasi.some((h) => h.toLowerCase().includes(query)) ||
        (r.noMr && r.noMr.toLowerCase().includes(query));

      const matchesMr = !mrFilter || (r.noMr && r.noMr.toLowerCase().includes(mrFilter)) || r.noDof.toLowerCase().includes(mrFilter);
      const matchesAbc = selectedAbc === 'ALL' || r.abc === selectedAbc;
      const matchesPlant = selectedPlant === 'ALL' || r.plant === selectedPlant;

      return matchesSearch && matchesMr && matchesAbc && matchesPlant;
    };

    // Filter only records that the user has added into this transmittal worksheet
    return records.filter(matchesFilter);
  }, [records, searchQuery, selectedNoMr, selectedAbc, selectedPlant]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedNoMr, selectedAbc, selectedPlant]);

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize));
  const paginatedRecords = useMemo(() => {
    if (pageSize >= 99999) return filteredRecords;
    const start = (currentPage - 1) * pageSize;
    return filteredRecords.slice(start, start + pageSize);
  }, [filteredRecords, currentPage, pageSize]);

  // Catalog search matches (outside current PR records)
  const catalogMatches = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query || query.length < 2) return [];

    // Check if query is already matched in filteredRecords
    const existingMatcodes = new Set(records.map(r => r.matcode.toLowerCase()));

    const results: Array<{
      matcode: string;
      desc: string;
      uom: string;
      qoh: number;
      plant: string;
      mrpType: string;
      category: string;
      openPO?: number;
      source: 'r18' | 'material';
    }> = [];

    // Search in R18 Database
    R18_FAST_MOVING_DATABASE.forEach(item => {
      if (
        (item.matcode.toLowerCase().includes(query) || item.desc.toLowerCase().includes(query)) &&
        !existingMatcodes.has(item.matcode.toLowerCase())
      ) {
        results.push({
          matcode: item.matcode,
          desc: item.desc,
          uom: item.uom,
          qoh: item.qoh,
          plant: 'PL-01 CENTRAL PLANT',
          mrpType: item.mrpType,
          category: item.category,
          openPO: item.openPO,
          source: 'r18'
        });
      }
    });

    // Search in App Materials
    materials.forEach(mat => {
      const code = mat.sapCode || mat.id;
      if (
        (code.toLowerCase().includes(query) || mat.name.toLowerCase().includes(query) || mat.description.toLowerCase().includes(query)) &&
        !existingMatcodes.has(code.toLowerCase()) &&
        !results.some(r => r.matcode.toLowerCase() === code.toLowerCase())
      ) {
        const totalOnHand = mat.stocks?.reduce((acc, s) => acc + (s.onHand || 0), 0) || 0;
        const totalOpenPO = mat.stocks?.reduce((acc, s) => acc + (s.openPO || 0), 0) || 0;
        const firstPlant = mat.stocks?.[0]?.plantName || 'PUSRI CENTRAL';
        results.push({
          matcode: code,
          desc: mat.name || mat.description,
          uom: mat.uom || 'EA',
          qoh: totalOnHand,
          plant: firstPlant,
          mrpType: 'V1',
          category: mat.classification?.[0] || 'B',
          openPO: totalOpenPO,
          source: 'material'
        });
      }
    });

    return results.slice(0, 5);
  }, [searchQuery, records, materials]);

  // Unified Catalog of materials for Multi-Search and quick add
  const allCatalogMaterials = useMemo(() => {
    const map = new Map<string, {
      matcode: string;
      desc: string;
      uom: string;
      qoh: number;
      plant: string;
      category: string;
      openPO?: number;
    }>();

    // From R18
    R18_FAST_MOVING_DATABASE.forEach((r) => {
      map.set(r.matcode, {
        matcode: r.matcode,
        desc: r.desc,
        uom: r.uom,
        qoh: r.qoh,
        plant: 'Pusri PIIB',
        category: r.category,
        openPO: r.openPO,
      });
    });

    // From materials prop
    materials.forEach((m) => {
      const code = m.sapCode || m.id;
      if (!map.has(code)) {
        const totalStock = m.stocks?.reduce((acc, s) => acc + (s.onHand || 0), 0) || 0;
        const openPO = m.stocks?.reduce((acc, s) => acc + (s.openPO || 0), 0) || 0;
        map.set(code, {
          matcode: code,
          desc: m.name || m.description,
          uom: m.uom || 'EA',
          qoh: totalStock,
          plant: m.stocks?.[0]?.plantName || 'Pusri PIB',
          category: (m.classification?.[0] as any) || 'B',
          openPO: openPO,
        });
      }
    });

    // From master PR identification records
    INITIAL_PR_IDENTIFICATION_RECORDS.forEach((r) => {
      if (!map.has(r.matcode)) {
        map.set(r.matcode, {
          matcode: r.matcode,
          desc: r.desc,
          uom: r.uom,
          qoh: r.qoh,
          plant: r.plant || 'Pusri PIIB',
          category: r.abc,
          openPO: r.qtyPo,
        });
      }
    });

    // From existing records
    records.forEach((r) => {
      if (!map.has(r.matcode)) {
        map.set(r.matcode, {
          matcode: r.matcode,
          desc: r.desc,
          uom: r.uom,
          qoh: r.qoh,
          plant: r.plant || 'Pusri PIIB',
          category: r.abc,
          openPO: r.qtyPo,
        });
      }
    });

    return Array.from(map.values());
  }, [materials, records]);

  // Filtered list for Multi-Search modal
  const multiSearchResults = useMemo(() => {
    const q = multiSearchFilter.trim().toLowerCase();
    if (!q) return allCatalogMaterials.slice(0, 30);
    return allCatalogMaterials.filter(
      (item) => item.matcode.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q)
    );
  }, [allCatalogMaterials, multiSearchFilter]);

  // Quick add matching materials
  const quickAddResults = useMemo(() => {
    const q = quickAddQuery.trim().toLowerCase();
    if (!q || q.length < 2) return [];
    return allCatalogMaterials
      .filter((item) => item.matcode.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q))
      .slice(0, 6);
  }, [allCatalogMaterials, quickAddQuery]);

  // Quick helper to add a catalog match to PR Records on demand
  const handleAddCatalogItemToPRCheck = (item: {
    matcode: string;
    desc: string;
    uom: string;
    qoh: number;
    plant: string;
    mrpType: string;
    category: string;
    openPO?: number;
  }) => {
    const qor = 10;
    const qtyPo = item.openPO || 0;
    const analysis = generateAnalysisPoints(
      '-',
      selectedNoMr || '11983',
      'PSP/MR/2026',
      '26-Agu-26',
      qor,
      item.uom,
      item.qoh,
      '-',
      0,
      qtyPo
    );

    const newRecord: PRIdentificationRecord = {
      id: `pr-lookup-${item.matcode}-${Date.now()}`,
      noMr: selectedNoMr || '11983',
      kodeMr: kodeMr || 'PSP/MR/2026',
      noSurat: selectedNoMr || '11983',
      noDof: selectedNoMr || '11983',
      kodeDof: 'PSP/MR/2026',
      tanggalSurat: '26-Agu-26',
      tanggalDisposisi: '26-Agu-26',
      requestor: 'RENHAR',
      itemNo: records.length + 1,
      stockType: 'stock',
      matcode: item.matcode,
      desc: item.desc,
      equipment: 'AREA OPERASIONAL PUSRI',
      plant: item.plant,
      abc: (item.category as any) || 'B',
      qor: qor,
      uom: item.uom,
      noOrder: '800000016200',
      agreement: '-',
      qoh: item.qoh,
      qtyPr: 0,
      qtyPo: qtyPo,
      prPoJalan: '-',
      tglButuh: '31-Des-26',
      revisi: '-',
      mrpType: item.mrpType || 'PD',
      hasilIdentifikasi: analysis
    };

    setRecords((prev) => [...prev, newRecord]);
    setSearchQuery('');
    setLastAddedMatcode(item.matcode);
    setShowAddedRowToast({ code: item.matcode, count: records.length + 1 });
    setTimeout(() => setLastAddedMatcode(null), 3500);
    setTimeout(() => setShowAddedRowToast(null), 4000);
  };

  // Modal Matcode Auto-fill
  const handleSelectModalMatcode = (code: string) => {
    setNewMatcode(code);
    
    // Lookup in R18
    const r18Item = R18_FAST_MOVING_DATABASE.find(r => r.matcode === code);
    if (r18Item) {
      setNewDesc(r18Item.desc);
      setNewUom(r18Item.uom);
      setNewQoh(r18Item.qoh);
      setNewMrpType(r18Item.mrpType);
      setNewAbc((r18Item.category as any) || 'B');
      setNewQtyPo(r18Item.openPO || 0);
      setNewPrPoJalan('-');
      setNewAgreement('-');
      setModalSearchMatch(true);
      return;
    }

    // Lookup in materials
    const matItem = materials.find(m => (m.sapCode || m.id) === code);
    if (matItem) {
      setNewDesc(matItem.name || matItem.description);
      setNewUom(matItem.uom || 'EA');
      const totalStock = matItem.stocks?.reduce((acc, s) => acc + (s.onHand || 0), 0) || 0;
      setNewQoh(totalStock);
      setNewPlant(matItem.stocks?.[0]?.plantName || 'PL-01 CENTRAL PLANT');
      setNewAbc((matItem.classification?.[0] as any) || 'B');
      setNewAgreement('-');
      setModalSearchMatch(true);
      return;
    }

    // Lookup in existing PR records
    const prItem = records.find(r => r.matcode === code);
    if (prItem) {
      setNewDesc(prItem.desc);
      setNewUom(prItem.uom);
      setNewQoh(prItem.qoh);
      setNewPlant(prItem.plant);
      setNewEquipment(prItem.equipment);
      setNewAbc(prItem.abc);
      setNewMrpType(prItem.mrpType);
      setNewAgreement(prItem.agreement || '-');
      setModalSearchMatch(true);
      return;
    }

    setModalSearchMatch(false);
  };

  const handleAddNewRecord = () => {
    if (!newMatcode.trim() || !newDesc.trim()) return;

    const analysis = generateAnalysisPoints(
      newRevisi,
      newNoDof || selectedNoMr || '11983',
      newKodeDof || 'PSP/MR/2026',
      newTanggalSurat || '26-Agu-26',
      newQor,
      newUom,
      newQoh,
      newAgreement.trim() || '-',
      newQtyPr,
      newQtyPo
    );

    const createdRecord: PRIdentificationRecord = {
      id: `pr-custom-${Date.now()}`,
      noMr: selectedNoMr || '11983',
      kodeMr: kodeMr || 'PSP/MR/2026',
      noSurat: newNoDof || selectedNoMr || '11983',
      noDof: newNoDof || selectedNoMr || '11983',
      kodeDof: newKodeDof,
      tanggalSurat: newTanggalSurat,
      requestor: 'RENHAR',
      itemNo: records.length + 1,
      matcode: newMatcode,
      desc: newDesc,
      equipment: newEquipment || '-',
      plant: newPlant,
      abc: newAbc,
      qor: newQor,
      uom: newUom,
      noOrder: newNoOrder,
      agreement: newAgreement.trim() || '-',
      qoh: newQoh,
      qtyPr: newQtyPr,
      qtyPo: newQtyPo,
      prPoJalan: '-',
      tglButuh: newTglButuh,
      revisi: newRevisi,
      mrpType: newMrpType,
      hasilIdentifikasi: analysis
    };

    setRecords((prev) => [...prev, createdRecord]);
    setSearchQuery('');
    setLastAddedMatcode(newMatcode.trim());
    setShowAddedRowToast({ code: newMatcode.trim(), count: records.length + 1 });
    setTimeout(() => setLastAddedMatcode(null), 3500);
    setTimeout(() => setShowAddedRowToast(null), 4000);
    setShowAddModal(false);
    // Reset inputs
    setNewMatcode('');
    setNewDesc('');
    setNewEquipment('');
    setNewAgreement('4600001289');
    setNewQtyPr(0);
    setNewQtyPo(0);
    setModalSearchMatch(false);
  };

  const handleExportCSV = () => {
    const headers = [
      'Matcode',
      'Desc',
      'Equipment',
      'Plant',
      'ABC',
      'QOR',
      'UOM',
      'QOH',
      'No PR',
      'Qty PR',
      'No PO',
      'Qty PO',
      'No Reservasi (MB25)',
      'Agreement',
      'Tgl Butuh',
      'Revisi',
      'MRP Type',
      'No DOF Permintaan',
      'Kode DOF',
      'Surat Tanggal',
      'No Order',
      'Hasil Identifikasi',
      'Suggestion (Rekomendasi PR)'
    ];

    const rows = filteredRecords.map(r => {
      const sugg = generateSuggestionDetails(r.qor, r.qoh, r.qtyPr, r.qtyPo, r.uom);
      return [
        `"${r.matcode}"`,
        `"${r.desc.replace(/"/g, '""')}"`,
        `"${r.equipment}"`,
        `"${r.plant}"`,
        `"${r.abc}"`,
        r.qor,
        `"${r.uom}"`,
        r.qoh,
        `"${r.noPr || '-'}"`,
        r.qtyPr,
        `"${r.noPo || '-'}"`,
        r.qtyPo,
        `"${r.noReservasi || '-'}"`,
        `"${r.agreement || '-'}"`,
        `"${r.tglButuh}"`,
        `"${r.revisi}"`,
        `"${r.mrpType}"`,
        `"${r.noDof}"`,
        `"${r.kodeDof}"`,
        `"${r.tanggalSurat}"`,
        `"${r.noOrder}"`,
        `"${r.hasilIdentifikasi.join('; ').replace(/"/g, '""')}"`,
        `"${sugg.fullSummaryText.replace(/\n/g, ' | ').replace(/"/g, '""')}"`
      ];
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Transmittal_Permintaan_PR_${selectedNoMr || 'Rekap'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Quick Matcode List for Testing
  const sampleMatcodes = [
    { code: '6215326', name: 'Gasket PTFE' },
    { code: '4002470', name: 'Lube Oil Steelo B220 (Duplication)' },
    { code: '6093115', name: 'Solenoid Valve GTG' },
    { code: '6164339', name: 'Roller Conveyor NPK' },
    { code: '6167991', name: 'Filter RO (PR Outstanding)' },
    { code: '4002539', name: 'Teresso 32 Oil' },
    { code: '6187192', name: 'Coalmill Cylinder' },
  ];

  return (
    <div className="space-y-5">
      {/* Header Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-800 tracking-tight flex items-center gap-2">
              <Layers className="text-blue-600" size={22} />
              Transmittal Permintaan PR
            </h2>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
              Matcode Search Active
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {lang === 'id'
              ? 'Transmittal Permintaan PR, Transmittal DOF, Nomor Order, dan Analisis Rekapitulasi Pengadaan.'
              : 'PR Request Transmittal, Transmittal DOF, Order Number matching, and Procurement Duplication Analysis.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowMultiSearchModal(true)}
            className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold font-mono flex items-center gap-1.5 shadow-xs hover:shadow-md transition-all active:scale-95 cursor-pointer"
            title="Tambah beberapa matcode sekaligus (Multiple Search) ke Transmittal"
          >
            <PackageSearch size={15} />
            <span>Multiple Search Matcode</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold font-mono flex items-center gap-1.5 shadow-xs hover:shadow-md transition-all active:scale-95 cursor-pointer"
            title="Input manual matcode atau item baru"
          >
            <Plus size={15} />
            <span>Input Manual</span>
          </button>

          <button
            type="button"
            onClick={handleSaveAndShowFinalResult}
            className="px-3.5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-black font-mono flex items-center gap-1.5 shadow-sm hover:shadow-md transition-all active:scale-95 cursor-pointer ring-2 ring-emerald-400/40"
            title="Simpan Transmittal dan Tampilkan Tabel Hasil Akhir"
          >
            <Save size={15} />
            <span>Save & Hasil Akhir ({records.length})</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-bold font-mono flex items-center gap-1.5 shadow-xs hover:shadow-md transition-all active:scale-95 cursor-pointer"
            title="Download Dokumen Memorandum Transmittal PR berupa PDF"
          >
            <Download size={15} />
            <span>PDF</span>
          </button>

          <button
            onClick={() => {
              if (onOpenUploadDatabase) {
                onOpenUploadDatabase();
              } else {
                setShowSapDatabaseModal(true);
              }
            }}
            className="w-9 h-9 rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center shadow-xs hover:shadow-md transition-all active:scale-95 cursor-pointer group"
            title="Upload Data (Excel, CSV, SAP Database)"
            aria-label="Upload Data"
          >
            <Upload size={16} className="group-hover:-translate-y-0.5 transition-transform" />
          </button>
        </div>
      </div>

      {/* TOAST: NOTIFIKASI MATCODE DITAMBAHKAN DIBAWAHNYA */}
      {showAddedRowToast && (
        <div className="p-3 bg-emerald-600 text-white rounded-xl flex items-center justify-between text-xs font-mono font-bold shadow-lg animate-in fade-in slide-in-from-top-2 border border-emerald-400">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} className="text-emerald-200 shrink-0" />
            <span>
              Matcode <strong className="underline underline-offset-2 text-white">{showAddedRowToast.code}</strong> berhasil ditambahkan sebagai Item Baru (Baris ke-{showAddedRowToast.count})!
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSaveAndShowFinalResult}
              className="px-2.5 py-1 bg-white text-emerald-900 rounded text-[11px] font-bold hover:bg-emerald-50 cursor-pointer transition-colors shadow-2xs"
            >
              Simpan & Buka Hasil Akhir
            </button>
            <button
              type="button"
              onClick={() => setShowAddedRowToast(null)}
              className="text-white/80 hover:text-white cursor-pointer ml-1"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* SAVE SUCCESS NOTIFICATION BANNER */}
      {showSaveSuccessBanner && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-300 rounded-xl flex items-center justify-between text-emerald-900 text-xs font-semibold shadow-xs animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
            <div>
              <span className="font-bold">Transmittal Permintaan PR Berhasil Disimpan!</span>{' '}
              <span className="text-emerald-700 font-normal">
                ({records.length} Item Matcode tercatat). Buka Tabel Hasil Akhir untuk melihat memorandum resmi atau langsung unduh PDF.
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowFinalResultModal(true)}
              className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-bold font-mono cursor-pointer shadow-2xs transition-colors"
            >
              Lihat Hasil Akhir
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white rounded-lg text-xs font-bold font-mono cursor-pointer shadow-2xs transition-colors flex items-center gap-1"
            >
              <Download size={13} />
              <span>Unduh PDF</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSaveSuccessBanner(false)}
              className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {/* TOP SECTION: NO MR, KODE MR, AND SCM GOVERNANCE NOTE */}
      <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs space-y-3.5">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* NO MR Control (Filter by MR) */}
          <div className="flex items-center gap-2">
            <label className="text-xs font-black text-slate-800 uppercase tracking-wide min-w-[70px]">
              NO MR
            </label>
            <div className="relative flex-1">
              <input
                type="text"
                value={selectedNoMr}
                onChange={(e) => setSelectedNoMr(e.target.value)}
                placeholder="Semua MR (atau ketik 11983)"
                className="w-full bg-slate-50 border border-slate-300 focus:border-blue-500 focus:bg-white text-xs font-mono font-bold text-slate-900 px-3 py-1.5 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-400"
              />
              {selectedNoMr && (
                <button
                  type="button"
                  onClick={() => setSelectedNoMr('')}
                  className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  title="Clear MR Filter"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          {/* KODE MR Control */}
          <div className="flex items-center gap-2">
            <label className="text-xs font-black text-slate-800 uppercase tracking-wide min-w-[75px]">
              Kode MR
            </label>
            <div className="relative flex-1">
              <input
                type="text"
                value={kodeMr}
                onChange={(e) => setKodeMr(e.target.value)}
                placeholder="PSP/MR/2026"
                className="w-full bg-slate-50 border border-slate-300 focus:border-blue-500 focus:bg-white text-xs font-mono font-bold text-slate-900 px-3 py-1.5 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-400"
              />
            </div>
          </div>

          {/* Quick MR Presets */}
          <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
            <span className="text-[10px] font-mono uppercase font-bold text-slate-400 shrink-0">Preset MR:</span>
            {['11983', '02680', '02972', '03252', '65457', '03400', '03555'].map((mr) => (
              <button
                key={mr}
                type="button"
                onClick={() => {
                  setSelectedNoMr(selectedNoMr === mr ? '' : mr);
                }}
                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border transition-colors cursor-pointer ${
                  selectedNoMr === mr
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50'
                }`}
              >
                {mr}
              </button>
            ))}
          </div>
        </div>

        {/* Note Box: Kaidah Suggestion Pengadaan */}
        <div className="p-3 bg-gradient-to-r from-blue-50/70 via-slate-50 to-emerald-50/40 border-l-4 border-blue-600 rounded-r-xl text-xs text-slate-800 space-y-1.5 shadow-2xs">
          <div className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
            <Sparkles size={14} className="text-emerald-600" />
            <span>Kaidah & Aturan Baku Suggestion Permintaan PR:</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px] text-slate-700">
            <div className="p-2 bg-white/80 border border-slate-200/80 rounded-lg">
              <span className="font-bold text-emerald-900 block mb-0.5">1. Pemanfaatan QOH:</span>
              <p className="leading-relaxed">
                Bila terdapat QOH disarankan memanfaatkan QOH yang ada, qty penerbitan PR disarankan sisa <strong>(QOR - QOH)</strong>, jika minus = <strong>0</strong>.
              </p>
            </div>
            <div className="p-2 bg-white/80 border border-slate-200/80 rounded-lg space-y-1">
              <span className="font-bold text-amber-900 block mb-0.5">2. Konfirmasi PR / PO Berjalan:</span>
              <p className="leading-relaxed">
                Bila terdapat PR berjalan / PO berjalan agar dapat dikonfirmasi terlebih dahulu ke requester apakah PR/PO berjalan tersebut sudah memenuhi kebutuhan. Quantity PR menyesuaikan sisa kekurangan.
              </p>
              <ul className="pl-2 space-y-0.5 text-[10px] text-slate-600 border-t border-slate-100 pt-1">
                <li>• Bila hasil konfirmasi tetap memakai PR/PO berjalan agar dapat dikonfirmasi ke Departemen Pengadaan Barang apakah PR/PO berjalan tsb masih valid.</li>
                <li>• Bila hasil konfirmasi tetap dilanjutkan maka penerbitan PR sesuai dengan QOR yg diminta.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* FILTER & QUICK SEARCH TOOLBAR */}
      <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          
          {/* Main Search Input */}
          <div className="relative flex-1">
            <span className="absolute left-3 top-2.5 text-blue-600">
              <Search size={16} />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="🔍 Cari MATCODE (e.g. 6215326, 4002470, 6093115), Deskripsi, No DOF, No Order..."
              className="w-full pl-10 pr-9 py-2 bg-slate-50/80 border-2 border-slate-200 focus:border-blue-500 focus:bg-white rounded-xl text-xs font-mono font-bold text-slate-900 focus:outline-none transition-all placeholder:font-sans placeholder:font-normal placeholder:text-slate-400"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                title="Hapus pencarian"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {/* Plant, ABC & Reset Controls */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Plant Filter */}
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-[10px] font-mono uppercase font-bold text-slate-400">Plant:</span>
              <select
                value={selectedPlant}
                onChange={(e) => setSelectedPlant(e.target.value)}
                className="bg-slate-50 border border-slate-200 focus:border-blue-500 text-xs text-slate-800 px-2 py-1.5 rounded-lg focus:outline-none font-sans font-semibold max-w-[150px] truncate"
                title="Filter berdasarkan Plant / Unit"
              >
                <option value="ALL">Semua Plant</option>
                {PLANT_OPTIONS.map((p) => (
                  <option key={`filter-plant-${p}`} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            {/* ABC Filter */}
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-[10px] font-mono uppercase font-bold text-slate-400">ABC:</span>
              <select
                value={selectedAbc}
                onChange={(e) => setSelectedAbc(e.target.value)}
                className="bg-slate-50 border border-slate-200 focus:border-blue-500 text-xs text-slate-800 px-2 py-1.5 rounded-lg focus:outline-none font-mono"
              >
                <option value="ALL">Semua Kategori</option>
                <option value="A">Category A</option>
                <option value="B">Category B</option>
                <option value="C">Category C</option>
                <option value="D">Category D</option>
                <option value="E">Category E</option>
              </select>
            </div>

            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedAbc('ALL');
                setSelectedPlant('ALL');
                setSelectedNoMr('');
              }}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-mono flex items-center gap-1.5 cursor-pointer transition-colors"
              title="Reset Semua Filter"
            >
              <RotateCcw size={13} />
              Reset Filter
            </button>
          </div>
        </div>

        {/* Quick Matcode Quick-Click Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-1 border-t border-slate-100 text-xs">
          <span className="text-[10px] font-mono uppercase font-bold text-slate-400 shrink-0 flex items-center gap-1">
            <Boxes size={12} className="text-blue-500" />
            Quick Matcode:
          </span>
          {sampleMatcodes.map((item) => {
            const isSelected = searchQuery.trim() === item.code;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => setSearchQuery(isSelected ? '' : item.code)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition-all cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                  isSelected
                    ? 'bg-blue-600 text-white font-bold shadow-xs'
                    : 'bg-slate-100/80 text-slate-700 hover:bg-blue-50 hover:text-blue-700 border border-slate-200/60'
                }`}
              >
                <span className="font-bold">{item.code}</span>
                <span className="text-[10px] opacity-75 font-sans">({item.name})</span>
              </button>
            );
          })}
        </div>

        {/* WORKING SHEET INFORMATION BANNER */}
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-700">
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-emerald-100 text-emerald-800 rounded-lg shrink-0">
              <FileSpreadsheet size={16} />
            </span>
            <div>
              <span className="font-bold text-slate-900 block font-sans">
                Kertas Kerja Transmittal Permintaan PR
              </span>
              <span className="text-[11px] text-slate-500 font-sans">
                Tabel ini berfungsi sebagai kertas kerja: Anda dapat mengedit / menambahkan No PR, Qty PR, No PO, dan Qty PO secara manual. Hasil akhir dan analisis komprehensif berada di menu <strong>Identifikasi Permintaan PR</strong>.
              </span>
            </div>
          </div>
          {onNavigateToPRIdentification && (
            <button
              type="button"
              onClick={() => onNavigateToPRIdentification(searchQuery.trim() || undefined)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-xs shrink-0 cursor-pointer shadow-2xs transition-colors"
            >
              <Search size={13} />
              <span>Buka Analisis Identifikasi PR</span>
            </button>
          )}
        </div>

        {/* LIVE CATALOG SEARCH MATCH BANNER (When searching a matcode not yet in the active PR list) */}
        {catalogMatches.length > 0 && (
          <div className="p-3 bg-indigo-50/70 border border-indigo-200 rounded-xl space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-indigo-900 font-sans">
              <span className="flex items-center gap-1.5">
                <Database size={14} className="text-indigo-600" />
                Matcode Ditemukan di Master Database / R18 ({catalogMatches.length} Item):
              </span>
              <span className="text-[10px] font-mono text-indigo-600 font-normal">
                Klik tombol di bawah untuk menjalankan analisa duplikasi pengadaan
              </span>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {catalogMatches.map((match) => (
                <div
                  key={`catalog-match-${match.matcode}`}
                  className="bg-white p-2.5 rounded-lg border border-indigo-100 flex items-center justify-between gap-2 shadow-2xs"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="px-1.5 py-0.5 bg-indigo-100 text-indigo-800 rounded font-mono font-bold text-[10px]">
                        {match.matcode}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">
                        QOH: <strong>{match.qoh} {match.uom}</strong> {match.openPO ? `| PO Jalan: ${match.openPO} ${match.uom}` : ''}
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-slate-800 truncate" title={match.desc}>
                      {match.desc}
                    </p>
                  </div>

                  <button
                    onClick={() => handleAddCatalogItemToPRCheck(match)}
                    className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-md text-[11px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer shadow-2xs transition-colors"
                  >
                    <Sparkles size={12} />
                    Cek Duplikasi
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* AUTO-APPLY SUCCESS TOAST NOTIFICATION */}
      {showSyncSuccessToast && lastAppliedRuleResult && (
        <div className="p-3.5 bg-emerald-900 text-white rounded-xl shadow-lg border border-emerald-500 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in">
          <div className="flex items-start gap-2.5">
            <span className="p-1.5 bg-emerald-500 text-white rounded-lg shrink-0 mt-0.5">
              <CheckCircle2 size={16} />
            </span>
            <div className="space-y-0.5">
              <div className="text-xs font-bold font-mono flex items-center gap-2">
                <span>Rule Penarikan SAP Berhasil Diterapkan Otomatis!</span>
                <span className="bg-emerald-700 px-2 py-0.5 rounded text-[10px]">
                  {lastAppliedRuleResult.totalUpdated} Item Diperbarui
                </span>
              </div>
              <p className="text-[11px] text-emerald-100 font-sans">
                Kolom <strong>QOH</strong> (MB52: {lastAppliedRuleResult.mb52Matches}), <strong>PR</strong> (ME54: {lastAppliedRuleResult.me5aMatches}), <strong>PO</strong> (ME2N: {lastAppliedRuleResult.me2nMatches}), dan <strong>No Reservasi</strong> (MB25: {lastAppliedRuleResult.mb25Matches}) telah disinkronkan secara instan.
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowSyncSuccessToast(false)}
            className="px-3 py-1 bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-mono rounded-lg shrink-0 cursor-pointer self-end sm:self-center transition-colors"
          >
            Tutup
          </button>
        </div>
      )}

      {/* SAP DATA EXTRACTION RULES MAPPING BAR (MB52 -> QOH, ME54 -> PR, ME2N -> PO, MB25 -> NO RESERVASI) */}
      <div className="p-3.5 bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white rounded-xl shadow-sm border border-slate-700/80 space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 pb-2 border-b border-slate-700">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-blue-500/20 text-blue-400 border border-blue-400/30 rounded-lg">
              <Database size={16} />
            </span>
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider font-mono text-white flex items-center gap-2">
                Rule Penarikan Data SAP (MB52, ME54, ME2N, MB25)
                <span className="px-2 py-0.5 rounded-full text-[9px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                  Aktif & Terotomasi
                </span>
              </h4>
              <p className="text-[11px] text-slate-300 font-sans">
                Unggah atau perbarui data ekspor SAP MB52, ME54, ME2N, dan MB25 lalu terapkan otomatis ke tabel.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setActiveSapDbTab('mb25');
                setShowSapDatabaseModal(true);
              }}
              className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white border border-purple-500 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs"
            >
              <Upload size={13} />
              Update Data SAP (MB52 / ME54 / ME2N / MB25)
            </button>
            <button
              onClick={() => handleExecuteSapExtraction()}
              disabled={isApplyingRules}
              className="px-3.5 py-1.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-slate-950 font-black rounded-lg text-xs font-mono flex items-center gap-1.5 cursor-pointer shadow-md transition-all active:scale-95 disabled:opacity-50"
            >
              <Sparkles size={14} className={isApplyingRules ? 'animate-spin' : ''} />
              {isApplyingRules ? 'Menarik Data...' : '⚡ Terapkan Otomatis'}
            </button>
          </div>
        </div>

        {/* 4 Active Rule Mapping Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs font-mono">
          {/* Rule 1: QOH from MB52 */}
          <button
            type="button"
            onClick={() => {
              setActiveSapDbTab('mb52');
              setShowSapDatabaseModal(true);
            }}
            className="text-left bg-slate-800/80 hover:bg-slate-800 p-2.5 rounded-lg border border-emerald-500/30 hover:border-emerald-400 space-y-1 cursor-pointer transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1">
                <span className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] flex items-center justify-center font-bold">1</span>
                QOH (Stock Gudang)
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-950/60 text-emerald-300 border border-emerald-700/50">
                MB52 ({sapDatasets.mb52.length || 'Default'})
              </span>
            </div>
            <div className="text-[10px] text-slate-300 font-sans">Kolom yang diambil:</div>
            <div className="flex flex-wrap gap-1 text-[10px]">
              <span className="bg-slate-900/90 text-emerald-300 px-1.5 py-0.5 rounded border border-slate-700 font-mono font-semibold">
                UNRESTRICTED
              </span>
              <span className="bg-slate-900/90 text-slate-300 px-1.5 py-0.5 rounded border border-slate-700 font-mono font-semibold">
                UOM
              </span>
            </div>
          </button>

          {/* Rule 2: PR from ME54 / ME5A */}
          <button
            type="button"
            onClick={() => {
              setActiveSapDbTab('me54');
              setShowSapDatabaseModal(true);
            }}
            className="text-left bg-slate-800/80 hover:bg-slate-800 p-2.5 rounded-lg border border-blue-500/30 hover:border-blue-400 space-y-1 cursor-pointer transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-blue-400 flex items-center gap-1">
                <span className="w-4 h-4 rounded-full bg-blue-500/20 text-blue-300 text-[10px] flex items-center justify-center font-bold">2</span>
                PR Berjalan
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-950/60 text-blue-300 border border-blue-700/50">
                ME54 ({sapDatasets.me54.length || 'Default'})
              </span>
            </div>
            <div className="text-[10px] text-slate-300 font-sans">Kolom yang diambil:</div>
            <div className="flex flex-wrap gap-1 text-[10px]">
              <span className="bg-slate-900/90 text-blue-300 px-1.5 py-0.5 rounded border border-slate-700 font-mono font-semibold">
                PURCHASE REQ
              </span>
              <span className="bg-slate-900/90 text-blue-300 px-1.5 py-0.5 rounded border border-slate-700 font-mono font-semibold">
                QTY REQUESTED
              </span>
            </div>
          </button>

          {/* Rule 3: PO from ME2N */}
          <button
            type="button"
            onClick={() => {
              setActiveSapDbTab('me2n');
              setShowSapDatabaseModal(true);
            }}
            className="text-left bg-slate-800/80 hover:bg-slate-800 p-2.5 rounded-lg border border-amber-500/30 hover:border-amber-400 space-y-1 cursor-pointer transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-amber-400 flex items-center gap-1">
                <span className="w-4 h-4 rounded-full bg-amber-500/20 text-amber-300 text-[10px] flex items-center justify-center font-bold">3</span>
                PO Berjalan
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-950/60 text-amber-300 border border-amber-700/50">
                ME2N ({sapDatasets.me2n.length || 'Default'})
              </span>
            </div>
            <div className="text-[10px] text-slate-300 font-sans">Kolom yang diambil:</div>
            <div className="flex flex-wrap gap-1 text-[10px]">
              <span className="bg-slate-900/90 text-amber-300 px-1.5 py-0.5 rounded border border-slate-700 font-mono font-semibold">
                PURCHASING DOCS
              </span>
              <span className="bg-slate-900/90 text-amber-300 px-1.5 py-0.5 rounded border border-slate-700 font-mono font-semibold">
                ORDER QTY
              </span>
            </div>
          </button>

          {/* Rule 4: No Reservasi from MB25 */}
          <button
            type="button"
            onClick={() => {
              setActiveSapDbTab('mb25');
              setShowSapDatabaseModal(true);
            }}
            className="text-left bg-slate-800/80 hover:bg-slate-800 p-2.5 rounded-lg border border-purple-500/40 hover:border-purple-400 space-y-1 cursor-pointer transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-purple-300 flex items-center gap-1">
                <span className="w-4 h-4 rounded-full bg-purple-500/25 text-purple-200 text-[10px] flex items-center justify-center font-bold">4</span>
                No Reservasi
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-950/70 text-purple-200 border border-purple-700/60">
                MB25 ({sapDatasets.mb25.length})
              </span>
            </div>
            <div className="text-[10px] text-slate-300 font-sans">Kolom yang diambil:</div>
            <div className="flex flex-wrap gap-1 text-[10px]">
              <span className="bg-slate-900/90 text-purple-300 px-1.5 py-0.5 rounded border border-slate-700 font-mono font-semibold">
                RESERVATION
              </span>
              <span className="bg-slate-900/90 text-slate-300 px-1.5 py-0.5 rounded border border-slate-700 font-mono font-semibold">
                ORDER
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* MODE SWITCHER: KERTAS KERJA TRANSMITTAL vs TABEL HASIL AKHIR */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTransmittalViewMode('worksheet')}
            className={`px-3.5 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-2 cursor-pointer transition-all ${
              transmittalViewMode === 'worksheet'
                ? 'bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-400/50'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <FileSpreadsheet size={15} />
            <span>Kertas Kerja Transmittal ({records.length} Matcode)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (onUpdateRecords) onUpdateRecords(records);
              setTransmittalViewMode('finalResult');
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-2 cursor-pointer transition-all ${
              transmittalViewMode === 'finalResult'
                ? 'bg-slate-900 text-white shadow-sm ring-2 ring-slate-400/50'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <FileCheck size={15} />
            <span>Tabel Hasil Akhir Memorandum ({records.length} Item)</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {transmittalViewMode === 'worksheet' ? (
            <button
              type="button"
              onClick={handleSaveAndShowFinalResult}
              className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-mono font-black flex items-center gap-2 cursor-pointer shadow-sm active:scale-95 transition-all ring-2 ring-emerald-300"
            >
              <Save size={15} />
              <span>Simpan & Tampilkan Hasil Akhir</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTransmittalViewMode('worksheet')}
                className="px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl text-xs font-mono font-bold text-slate-800 cursor-pointer flex items-center gap-1.5 shadow-2xs"
              >
                <Plus size={14} className="text-emerald-600" />
                <span>+ Tambah Matcode di Kertas Kerja</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="px-4 py-2 bg-slate-900 hover:bg-black text-white rounded-xl text-xs font-mono font-bold cursor-pointer flex items-center gap-1.5 shadow-2xs"
              >
                <Download size={14} />
                <span>Unduh PDF Resmi</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* CONDITIONAL RENDER: WORKSHEET vs FINAL RESULT VIEW */}
      {transmittalViewMode === 'finalResult' ? (
        /* ON-PAGE MEMORANDUM HASIL AKHIR TRANSMITTAL PR */
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          {/* Header Bar */}
          <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-emerald-800">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-emerald-500/20 text-emerald-400 border border-emerald-400/30 rounded-xl">
                <FileCheck size={24} />
              </div>
              <div>
                <div className="text-[10px] font-mono tracking-wider uppercase text-emerald-400 font-black">
                  PT PUPUK SRIWIDJAJA PALEMBANG • SCM PROCUREMENT GOVERNANCE
                </div>
                <h2 className="text-base font-black tracking-wide uppercase font-mono text-white">
                  TABEL HASIL AKHIR MEMORANDUM TRANSMITTAL PERMINTAAN PR
                </h2>
                <p className="text-xs text-slate-300 font-sans">
                  Rekapitulasi seluruh matcode permintaan, validasi stok gudang, kalkulasi SCM, dan rekomendasi PR bersih.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold font-mono flex items-center gap-1.5 shadow-md cursor-pointer transition-all active:scale-95"
              >
                <Download size={15} />
                <span>Download PDF</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-xl text-xs font-bold font-mono flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Printer size={15} />
                <span>Print</span>
              </button>
              <button
                type="button"
                onClick={() => setTransmittalViewMode('worksheet')}
                className="px-3 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-xs font-mono font-bold cursor-pointer transition-colors"
              >
                Kembali ke Kertas Kerja
              </button>
            </div>
          </div>

          <div className="p-6 space-y-6 bg-slate-50/50">
            {/* Metadata Summary */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
              <div>
                <span className="text-[10px] font-mono uppercase text-slate-400 block">No Transmittal / MR</span>
                <span className="font-mono font-bold text-slate-900 text-sm">
                  {selectedNoMr || records[0]?.noMr || '11983'}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase text-slate-400 block">Kode DOF</span>
                <span className="font-mono font-semibold text-slate-800">
                  {records[0]?.kodeDof || kodeMr || 'PSP/MR/2026'}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase text-slate-400 block">Tanggal Surat</span>
                <span className="font-mono font-semibold text-slate-800">
                  {records[0]?.tanggalSurat || '15-Jan-2026'}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase text-slate-400 block">Unit Peminta</span>
                <span className="font-mono font-bold text-emerald-800">
                  {records[0]?.requestor || 'RENHAR'}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase text-slate-400 block">Plant Operasional</span>
                <span className="font-sans font-bold text-blue-900">
                  {records[0]?.plant || 'Pusri PIIB'}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase text-slate-400 block">Total Matcode</span>
                <span className="font-mono font-black text-emerald-700 text-sm">
                  {records.length} Item
                </span>
              </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
                <div className="text-[10px] font-mono uppercase text-slate-500 font-bold">Total Material</div>
                <div className="text-xl font-mono font-black text-slate-900 mt-1">{records.length} Item</div>
                <div className="text-[10px] text-slate-400 font-mono mt-0.5">Matcode terdaftar</div>
              </div>
              <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
                <div className="text-[10px] font-mono uppercase text-amber-700 font-bold">Total QOR Diminta</div>
                <div className="text-xl font-mono font-black text-amber-900 mt-1">
                  {records.reduce((acc, r) => acc + (r.qor || 0), 0)} Unit
                </div>
                <div className="text-[10px] text-slate-400 font-mono mt-0.5">Kebutuhan kotor</div>
              </div>
              <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
                <div className="text-[10px] font-mono uppercase text-emerald-700 font-bold">QOH Gudang (MB52)</div>
                <div className="text-xl font-mono font-black text-emerald-700 mt-1">
                  {records.reduce((acc, r) => acc + (r.qoh || 0), 0)} Unit
                </div>
                <div className="text-[10px] text-slate-400 font-mono mt-0.5">Stok fisik tersedia</div>
              </div>
              <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
                <div className="text-[10px] font-mono uppercase text-blue-700 font-bold">PR & PO Berjalan</div>
                <div className="text-xl font-mono font-black text-blue-900 mt-1">
                  {records.reduce((acc, r) => acc + (r.qtyPr || 0) + (r.qtyPo || 0), 0)} Unit
                </div>
                <div className="text-[10px] text-slate-400 font-mono mt-0.5">Pipeline pengadaan</div>
              </div>
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-300 shadow-2xs">
                <div className="text-[10px] font-mono uppercase text-emerald-900 font-bold">Usulan PR Bersih</div>
                <div className="text-xl font-mono font-black text-emerald-900 mt-1">
                  {records.reduce((acc, r) => {
                    const net = Math.max(0, (r.qor || 0) - (r.qoh || 0) - (r.qtyPr || 0) - (r.qtyPo || 0));
                    return acc + net;
                  }, 0)} Unit
                </div>
                <div className="text-[10px] text-emerald-700 font-mono mt-0.5">Rekomendasi disetujui</div>
              </div>
            </div>

            {/* Rekapitulasi Table */}
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
              <div className="bg-slate-900 px-4 py-2.5 text-white flex items-center justify-between">
                <div className="font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-2">
                  <span>TABEL REKAPITULASI HASIL AKHIR IDENTIFIKASI PERMINTAAN PR</span>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded border border-emerald-500/30">
                    {records.length} Item Matcode
                  </span>
                </div>
                <span className="text-[10px] font-mono text-slate-400">
                  SCM Net Requirement Formula: QOR - QOH - PR - PO
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse font-sans">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 text-[10px] font-mono uppercase border-b border-slate-200">
                      <th className="p-2.5 border-r border-slate-200 text-center w-12 font-bold">No</th>
                      <th className="p-2.5 border-r border-slate-200 font-bold">Matcode & Deskripsi</th>
                      <th className="p-2.5 border-r border-slate-200 font-bold">Plant/Equipment</th>
                      <th className="p-2.5 border-r border-slate-200 font-bold text-center">No Order</th>
                      <th className="p-2.5 border-r border-slate-200 font-bold text-center bg-slate-50">Tgl Butuh</th>
                      <th className="p-2.5 border-r border-slate-200 font-bold text-center bg-amber-50">QOR</th>
                      <th className="p-2.5 border-r border-slate-200 font-bold text-center">QOH (MB52)</th>
                      <th className="p-2.5 border-r border-slate-200 font-bold text-center">PR (ME5A)</th>
                      <th className="p-2.5 border-r border-slate-200 font-bold text-center">PO (ME2N)</th>
                      <th className="p-2.5 border-r border-slate-200 font-bold text-center text-purple-900 bg-purple-50">No Reservasi (MB25)</th>
                      <th className="p-2.5 border-r border-slate-200 font-bold text-center bg-emerald-100 text-emerald-950 font-mono">
                        Permintaan PR
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-[11px]">
                    {records.map((item, idx) => {
                      const safeQor = item.qor || 0;
                      const safeQoh = item.qoh || 0;
                      const safePr = item.qtyPr || 0;
                      const safePo = item.qtyPo || 0;
                      const netPr = Math.max(0, safeQor - safeQoh - safePr - safePo);

                      return (
                        <tr key={`final-tab-row-${item.id}-${idx}`} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
                          <td className="p-2.5 border-r border-slate-200 font-mono font-bold text-center text-slate-500">
                            {idx + 1}
                          </td>
                          <td className="p-2.5 border-r border-slate-200">
                            <div className="font-mono font-bold text-blue-700">{item.matcode}</div>
                            <div className="font-medium text-slate-900 mt-0.5">{item.desc}</div>
                          </td>
                          <td className="p-2.5 border-r border-slate-200 font-mono text-[11px] whitespace-nowrap">
                            <div className="font-semibold text-slate-800">{item.plant}</div>
                            <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                              {item.equipment && item.equipment !== '-' ? `Eq: ${item.equipment}` : '-'}
                            </div>
                            <span className="inline-block mt-0.5 px-1 py-0.2 text-[9px] font-mono rounded bg-slate-100 text-slate-600">
                              Kat: {item.abc}
                            </span>
                          </td>
                          <td className="p-2.5 border-r border-slate-200 font-mono text-center whitespace-nowrap text-blue-800">
                            {item.noOrder || '-'}
                          </td>
                          <td className="p-2.5 border-r border-slate-200 font-mono text-center whitespace-nowrap font-bold text-slate-700 bg-slate-50/60">
                            {item.tglButuh || '-'}
                          </td>
                          <td className="p-2.5 border-r border-slate-200 font-mono font-bold text-center bg-amber-50/40 text-amber-950">
                            {safeQor} {item.uom}
                          </td>
                          <td className="p-2.5 border-r border-slate-200 font-mono text-center">
                            <span className={`font-semibold ${safeQoh > 0 ? 'text-emerald-700 font-bold' : 'text-slate-400'}`}>
                              {safeQoh} {item.uom}
                            </span>
                          </td>
                          <td className="p-2.5 border-r border-slate-200 font-mono text-center">
                            {safePr > 0 ? <span className="text-amber-800 font-bold">{safePr} {item.uom}</span> : <span className="text-slate-400">-</span>}
                          </td>
                          <td className="p-2.5 border-r border-slate-200 font-mono text-center">
                            {safePo > 0 ? <span className="text-blue-800 font-bold">{safePo} {item.uom}</span> : <span className="text-slate-400">-</span>}
                          </td>
                          <td className="p-2.5 border-r border-slate-200 font-mono text-center">
                            {item.noReservasi && item.noReservasi.trim() !== '-' ? (
                              <span className="text-purple-800 font-bold">{item.noReservasi}</span>
                            ) : (
                              <span className="text-slate-400">-</span>
                            )}
                          </td>
                          <td className="p-2.5 text-center font-mono">
                            <div className="text-[10px] text-slate-600 font-bold bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 mb-1 inline-block">
                              {item.kodeDof || item.kodeMr || kodeMr || 'PSP/MR/2026'}
                            </div>
                            <div>
                              <span className={`inline-block px-2.5 py-1 rounded-lg text-xs font-bold ${
                                netPr === 0
                                  ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                  : netPr < safeQor
                                  ? 'bg-blue-100 text-blue-900 border border-blue-300'
                                  : 'bg-emerald-200 text-emerald-950 border border-emerald-400 font-black'
                              }`}>
                                Qty: {netPr} {item.uom}
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pedoman Rekomendasi Pengadaan (Bentuk Suggestion) */}
            <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-xs space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-mono font-bold text-emerald-900 border-b border-emerald-100 pb-2">
                <CheckCircle2 size={16} className="text-emerald-600" />
                <span className="tracking-wide">SUGGESTION:</span>
              </div>
              <div className="space-y-2 text-xs text-slate-700 leading-relaxed font-sans">
                <div className="flex items-start gap-2">
                  <span className="font-mono font-bold text-emerald-800 shrink-0">1.</span>
                  <div>
                    <strong className="text-slate-900">Pemanfaatan QOH Gudang:</strong> Bila terdapat QOH disarankan memanfaatkan QOH yang ada.
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <span className="font-mono font-bold text-blue-800 shrink-0">2.</span>
                  <div className="space-y-1.5 flex-1">
                    <strong className="text-slate-900">PR / PO Berjalan:</strong>
                    <ul className="pl-2 space-y-1 text-slate-700 font-mono text-[11px] leading-relaxed">
                      <li className="flex items-start gap-1.5">
                        <span className="text-slate-800 font-bold shrink-0">•</span>
                        <span>BILA TERDAPAT PR BERJALAN/PO BERJALAN AGAR DAPAT DIKONFIRMASI TERLEBIH DAHULU KE REQUESTER APAKAH PR/PO BERJALAN TERSEBUT SUDAH MEMENUHI KEBUTUHAN. QUANTITY PR MENYESUAIKAN SISA KEKURANGAN.</span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <span className="text-slate-800 font-bold shrink-0">•</span>
                        <span>BILA HASIL KONFIRMASI TETAP MEMAKAI PR/PO BERJALAN AGAR DAPAT DIKONFIRMASI KE DEPARTEMEN PENGADAAN BARANG APAKAH PR/PO BERJALAN TSB MASIH VALID.</span>
                      </li>
                      <li className="flex items-start gap-1.5">
                        <span className="text-slate-800 font-bold shrink-0">•</span>
                        <span>BILA HASIL KONFIRMASI TETAP DILANJUTKAN MAKA PENERBITAN PR SESUAI DENGAN QOR YG DIMINTA.</span>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setTransmittalViewMode('worksheet')}
                className="px-4 py-2 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl text-xs font-mono font-bold text-slate-800 cursor-pointer flex items-center gap-1.5 shadow-2xs"
              >
                <Plus size={14} className="text-emerald-600" />
                <span>+ Kembali ke Kertas Kerja (Tambah / Edit Matcode)</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-mono font-bold cursor-pointer flex items-center gap-1.5 shadow-2xs"
                >
                  <Printer size={14} />
                  <span>Cetak Dokumen</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-mono font-bold cursor-pointer flex items-center gap-1.5 shadow-md active:scale-95 transition-all"
                >
                  <Download size={14} />
                  <span>Download PDF Resmi ({records.length} Matcode)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* SPREADSHEET KERTAS KERJA TRANSMITTAL PERMINTAAN PR */
        <div className="border border-slate-300 rounded-xl overflow-hidden bg-white shadow-sm">
        {/* Distinctive Green Spreadsheet Header Banner */}
        <div className="bg-[#00c853] px-4 py-2.5 border-b border-emerald-600 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 text-white">
          <div className="flex items-center gap-2">
            <FileSpreadsheet size={18} className="text-white" />
            <div>
              <h3 className="text-sm font-black tracking-wide uppercase font-mono">
                TRANSMITTAL PERMINTAAN PR (KERTAS KERJA)
              </h3>
              <p className="text-[10px] text-emerald-100 font-sans">
                Kertas kerja transmittal: Tambahkan matcode permintaan item baru. Klik Save untuk hasil akhir.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowMultiSearchModal(true)}
              className="px-2.5 py-1.5 bg-indigo-900/80 hover:bg-indigo-900 text-white rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
              title="Cari dan pilih banyak matcode sekaligus untuk dimasukkan ke kertas kerja"
            >
              <PackageSearch size={13} />
              <span>Multiple Search Matcode</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="px-2.5 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
              title="Tambah matcode manual"
            >
              <Plus size={13} />
              <span>Tambah Manual</span>
            </button>

            <button
              type="button"
              onClick={handleSaveAndShowFinalResult}
              className="px-3 py-1.5 bg-white text-emerald-900 hover:bg-emerald-50 rounded-lg text-xs font-mono font-black flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors ring-2 ring-emerald-300"
              title="Simpan seluruh transmittal dan buka Tabel Hasil Akhir Memorandum"
            >
              <Save size={13} className="text-emerald-700" />
              <span>Save & Hasil Akhir ({records.length})</span>
            </button>

            {records.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setRecords([]);
                  try {
                    localStorage.removeItem('mro_transmittal_user_records_v1');
                  } catch (_) {}
                }}
                className="px-2.5 py-1.5 bg-rose-800/80 hover:bg-rose-900 text-white rounded-lg text-xs font-mono font-bold flex items-center gap-1 cursor-pointer transition-colors shadow-xs"
                title="Hapus semua baris dan buat kertas kerja transmittal kosong kembali"
              >
                <Trash2 size={13} />
                <span>Kosongkan ({records.length})</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadPdf}
              className="px-2.5 py-1.5 bg-black/30 hover:bg-black/40 text-white rounded-lg text-xs font-mono font-bold flex items-center gap-1 cursor-pointer transition-colors shadow-xs"
              title="Download Dokumen Memorandum Transmittal PR berupa PDF"
            >
              <Download size={13} />
              <span>PDF</span>
            </button>

            <button
              onClick={() => handleExecuteSapExtraction()}
              disabled={isApplyingRules}
              className="px-2.5 py-1.5 bg-black/30 hover:bg-black/40 text-white rounded-lg text-xs font-mono font-bold flex items-center gap-1 cursor-pointer transition-colors shadow-xs"
              title="Eksekusi penarikan otomatis nilai QOH (MB52), PR (ME54), PO (ME2N), dan No Reservasi (MB25)"
            >
              <Sparkles size={13} className={isApplyingRules ? 'animate-spin' : ''} />
              Auto-Apply SAP
            </button>
          </div>
        </div>

        {/* QUICK SEARCH & ADD MATCODE BAR (Permintaan ke-2, ke-3, dst) */}
        <div className="bg-emerald-50/80 p-3 border-b border-emerald-200">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
            <div className="relative flex-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono font-bold uppercase text-emerald-900 whitespace-nowrap hidden sm:inline">
                  Tambah Matcode:
                </span>
                <div className="relative flex-1 flex items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={quickAddQuery}
                      onChange={(e) => setQuickAddQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && quickAddQuery.trim()) {
                          e.preventDefault();
                          handleAddMatcodeToTransmittal(quickAddQuery.trim());
                          setQuickAddQuery('');
                        }
                      }}
                      placeholder={
                        records.length === 0
                          ? '🔍 Ketik Matcode untuk memasukkan permintaan pertama (contoh: 6093115, 6214991)...'
                          : '🔍 Ketik Matcode untuk tambah permintaan ke-2, ke-3, dst... (tekan Enter atau klik + Tambah)'
                      }
                      className="w-full bg-white border-2 border-emerald-300 focus:border-emerald-600 rounded-lg px-3 py-1.5 text-xs font-mono text-slate-800 placeholder-slate-400 focus:outline-none shadow-xs"
                    />
                    {quickAddQuery && (
                      <button
                        type="button"
                        onClick={() => setQuickAddQuery('')}
                        className="absolute right-2 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (quickAddQuery.trim()) {
                        handleAddMatcodeToTransmittal(quickAddQuery.trim());
                        setQuickAddQuery('');
                      }
                    }}
                    disabled={!quickAddQuery.trim()}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 whitespace-nowrap transition-all shadow-xs shrink-0 ${
                      quickAddQuery.trim()
                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer active:scale-95'
                        : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                    }`}
                    title="Tambah matcode ini sebagai item baru"
                  >
                    <Plus size={14} />
                    <span>{records.length === 0 ? '+ Masukkan Matcode' : '+ Tambah Item Baru'}</span>
                  </button>
                </div>
              </div>

              {/* Quick Add Search Dropdown Results */}
              {quickAddResults.length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-emerald-300 rounded-xl shadow-xl z-30 divide-y divide-slate-100 overflow-hidden max-h-64 overflow-y-auto">
                  <div className="p-2 bg-emerald-100/70 text-[10px] font-mono font-bold text-emerald-950 flex items-center justify-between">
                    <span>PILIH MATCODE UNTUK DITAMBAHKAN KE TRANSMITTAL:</span>
                    <span className="text-emerald-700">{quickAddResults.length} Matcode Tersedia</span>
                  </div>
                  {quickAddResults.map((item) => (
                    <div
                      key={`quick-add-${item.matcode}`}
                      className="p-2.5 hover:bg-emerald-50 flex items-center justify-between gap-2 text-xs transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                            {item.matcode}
                          </span>
                          <span className="font-bold text-slate-800 truncate">{item.desc}</span>
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5 flex items-center gap-3">
                          <span>Stok Gudang: <strong className="text-emerald-700">{item.qoh} {item.uom}</strong></span>
                          <span>Kategori: <strong>{item.category}</strong></span>
                          <span>Plant Default: <strong>{item.plant}</strong></span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          handleAddMatcodeToTransmittal(item.matcode);
                          setQuickAddQuery('');
                        }}
                        className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-mono font-bold flex items-center gap-1 cursor-pointer shadow-xs shrink-0"
                      >
                        <Plus size={13} />
                        <span>+ Tambah Item Baru</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-[11px] font-mono font-bold text-emerald-800">
                Total: {records.length} Matcode Permintaan
              </span>
              {records.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setRecords([]);
                    try {
                      localStorage.removeItem('mro_transmittal_user_records_v1');
                    } catch (_) {}
                  }}
                  className="px-2 py-1 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 hover:border-rose-300 rounded text-[10px] font-mono font-bold flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                  title="Kosongkan seluruh baris kertas kerja agar mulai dari kosong"
                >
                  <Trash2 size={11} className="text-rose-600" />
                  <span>Kosongkan Tabel</span>
                </button>
              )}
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="px-2 py-0.5 bg-amber-200 hover:bg-amber-300 text-amber-900 rounded text-[10px] font-mono font-bold cursor-pointer"
                  title="Hapus filter dan tampilkan semua baris"
                >
                  Tampilkan Semua ({filteredRecords.length}/{records.length})
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowMultiSearchModal(true)}
                className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-mono font-bold flex items-center gap-1 cursor-pointer shadow-xs"
              >
                <PackageSearch size={13} />
                <span>Multiple Search</span>
              </button>
            </div>
          </div>
        </div>

        {/* Scrollable Spreadsheet Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse font-sans">
            <thead>
              <tr className="bg-[#00e676] text-slate-950 text-[10px] font-black uppercase font-mono border-b border-emerald-600 tracking-wider">
                <th className="p-2.5 border-r border-emerald-600 text-center whitespace-nowrap font-bold w-12 bg-emerald-400">
                  NO
                </th>
                <th className="p-2.5 border-r border-emerald-600 text-center whitespace-nowrap font-bold bg-emerald-300">
                  MATCODE
                </th>
                <th className="p-2.5 border-r border-emerald-600 min-w-[180px] whitespace-nowrap">
                  Desc
                </th>
                <th className="p-2.5 border-r border-emerald-600 min-w-[130px] whitespace-nowrap bg-emerald-300/80">
                  Equipment (Edit)
                </th>
                <th className="p-2.5 border-r border-emerald-600 min-w-[140px] whitespace-nowrap bg-emerald-300/90">
                  PLANT
                </th>
                <th className="p-2.5 border-r border-emerald-600 text-center whitespace-nowrap">
                  ABC
                </th>
                <th className="p-2.5 border-r border-emerald-600 text-center whitespace-nowrap font-black bg-amber-300">
                  QOR (Edit)
                </th>
                <th className="p-2.5 border-r border-emerald-600 text-center whitespace-nowrap font-bold bg-emerald-300/70">
                  UOM
                </th>
                <th className="p-2.5 border-r border-emerald-600 text-center whitespace-nowrap font-bold">
                  QOH
                </th>
                <th className="p-2.5 border-r border-emerald-600 text-center whitespace-nowrap bg-emerald-200/90 font-bold text-slate-900">
                  NO PR (Edit)
                </th>
                <th className="p-2.5 border-r border-emerald-600 text-center whitespace-nowrap bg-emerald-300 font-bold text-slate-950">
                  QTY PR (Edit)
                </th>
                <th className="p-2.5 border-r border-emerald-600 text-center whitespace-nowrap bg-emerald-200/90 font-bold text-slate-900">
                  NO PO (Edit)
                </th>
                <th className="p-2.5 border-r border-emerald-600 text-center whitespace-nowrap bg-emerald-300 font-bold text-slate-950">
                  QTY PO (Edit)
                </th>
                <th className="p-2.5 border-r border-emerald-600 text-center whitespace-nowrap bg-purple-200/80 font-bold text-purple-950">
                  NO RESERVASI (MB25)
                </th>
                <th className="p-2.5 border-r border-emerald-600 text-center whitespace-nowrap bg-emerald-200/60 font-bold">
                  Agreement
                </th>
                <th className="p-2.5 border-r border-emerald-600 text-center whitespace-nowrap bg-emerald-300/80">
                  <div className="flex items-center justify-center gap-1">
                    <Calendar size={12} className="text-emerald-950" />
                    <span>TGL BUTUH</span>
                  </div>
                </th>
                <th className="p-2.5 border-r border-emerald-600 text-center whitespace-nowrap bg-emerald-300/80">
                  REVISI SPEK
                </th>
                <th className="p-2.5 border-r border-emerald-600 text-center whitespace-nowrap">
                  MRP Type
                </th>
                <th className="p-2.5 border-r border-emerald-600 text-center whitespace-nowrap font-bold bg-emerald-300/70">
                  NO SURAT / DOF (Edit)
                </th>
                <th className="p-2.5 border-r border-emerald-600 text-center whitespace-nowrap bg-emerald-300/70">
                  KODE DOF (Edit)
                </th>
                <th className="p-2.5 border-r border-emerald-600 text-center whitespace-nowrap">
                  SURAT TGL
                </th>
                <th className="p-2.5 border-r border-emerald-600 text-center whitespace-nowrap font-bold bg-emerald-300/70">
                  NO ORDER (Edit)
                </th>
                <th className="p-2.5 text-center whitespace-nowrap font-bold bg-emerald-400 text-slate-950">
                  AKSI
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-[11px]">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={23} className="text-center py-12 px-4 bg-slate-50/50">
                    {!searchQuery.trim() && records.length === 0 ? (
                      <div className="max-w-xl mx-auto space-y-4 py-2">
                        <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center mx-auto shadow-xs border border-emerald-200">
                          <Search size={26} />
                        </div>
                        <div className="space-y-1">
                          <h4 className="text-sm font-bold text-slate-800 font-sans">
                            Kertas Kerja Transmittal Permintaan PR Siap Digunakan
                          </h4>
                          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed font-sans">
                            Data material belum ditampilkan karena Anda belum melakukan pencarian atau mengetikkan matcode. Silakan cari atau ketik matcode untuk menampilkan data atau menambahkan baris permintaan PR (ke-1, ke-2, dst).
                          </p>
                        </div>

                        {/* Inline Search & Add Box */}
                        <div className="flex items-center gap-2 max-w-md mx-auto bg-white p-1.5 rounded-xl border-2 border-emerald-400 shadow-sm">
                          <Search size={16} className="text-emerald-600 ml-2 shrink-0" />
                          <input
                            type="text"
                            value={quickAddQuery}
                            onChange={(e) => setQuickAddQuery(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && quickAddQuery.trim()) {
                                e.preventDefault();
                                handleAddMatcodeToTransmittal(quickAddQuery.trim());
                                setQuickAddQuery('');
                              }
                            }}
                            placeholder="Ketik Matcode (contoh: 6093115, 6214991, 4002470)..."
                            className="w-full text-xs font-mono text-slate-900 bg-transparent focus:outline-none placeholder:text-slate-400"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (quickAddQuery.trim()) {
                                handleAddMatcodeToTransmittal(quickAddQuery.trim());
                                setQuickAddQuery('');
                              }
                            }}
                            disabled={!quickAddQuery.trim()}
                            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center gap-1 shrink-0 ${
                              quickAddQuery.trim()
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer active:scale-95'
                                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            <Plus size={13} />
                            <span>+ Tambah</span>
                          </button>
                        </div>

                        {/* Quick Sample Matcodes */}
                        <div className="space-y-2 pt-2">
                          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                            Atau Klik Contoh Matcode Master:
                          </div>
                          <div className="flex flex-wrap items-center justify-center gap-2">
                            {[
                              { code: '6093115', name: 'Solenoid Valve 20SV (GTG)' },
                              { code: '6214991', name: 'Pulley Flat Drive (STG-BB)' },
                              { code: '4002470', name: 'Lube Oil Steelo B220' },
                              { code: '6164339', name: 'Roller Conveyor (NPK-I)' },
                              { code: '6167991', name: 'Filter Element RO' },
                            ].map((sm) => (
                              <button
                                key={`empty-chip-${sm.code}`}
                                type="button"
                                onClick={() => handleAddMatcodeToTransmittal(sm.code)}
                                className="px-2.5 py-1 bg-white hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 border border-slate-200 hover:border-emerald-400 rounded-lg text-xs font-mono font-bold transition-all shadow-2xs cursor-pointer flex items-center gap-1.5"
                              >
                                <Plus size={12} className="text-emerald-600" />
                                <span>{sm.code}</span>
                                <span className="text-[10px] font-normal text-slate-400 font-sans">({sm.name})</span>
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Secondary Options: Multiple Search & Load All */}
                        <div className="flex flex-wrap items-center justify-center gap-2 pt-3 border-t border-slate-200 text-xs">
                          <button
                            type="button"
                            onClick={() => setShowMultiSearchModal(true)}
                            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-mono font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                          >
                            <PackageSearch size={14} />
                            <span>Multiple Search Matcode</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setRecords(INITIAL_PR_IDENTIFICATION_RECORDS)}
                            className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg font-mono font-medium flex items-center gap-1.5 cursor-pointer"
                            title="Muat seluruh 14 baris contoh sekaligus"
                          >
                            <Boxes size={14} />
                            <span>Muat Data Contoh (14 Matcode)</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="max-w-md mx-auto space-y-2 py-4">
                        <PackageSearch size={32} className="mx-auto text-slate-400" />
                        <p className="font-bold text-slate-700 font-sans">
                          Tidak ada data yang cocok dengan pencarian "{searchQuery}"
                        </p>
                        <p className="text-xs text-slate-400 font-sans">
                          Gunakan tombol "Multiple Search Matcode" atau "+ Tambah Manual" di atas untuk menambahkan permintaan.
                        </p>
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                paginatedRecords.map((item, pIdx) => {
                  const idx = (pageSize >= 99999 ? 0 : (currentPage - 1) * pageSize) + pIdx;
                  const isMatcodeMatched = searchQuery.trim() && item.matcode.toLowerCase().includes(searchQuery.toLowerCase());
                  const isJustAdded = lastAddedMatcode && item.matcode.toLowerCase() === lastAddedMatcode.toLowerCase();

                  return (
                    <tr
                      key={`pr-row-${item.id || item.matcode}-${idx}`}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isJustAdded
                          ? 'bg-emerald-100 ring-2 ring-emerald-500 font-bold'
                          : isMatcodeMatched
                          ? 'bg-amber-50/30'
                          : idx % 2 === 0
                          ? 'bg-white'
                          : 'bg-slate-50/40'
                      }`}
                    >
                      {/* 0. NO URUT */}
                      <td className="p-2.5 border-r border-slate-200 font-mono font-bold text-center text-slate-600 bg-slate-50/50 w-12">
                        {idx + 1}
                      </td>

                      {/* 1. Matcode */}
                      <td
                        onClick={() => setSearchQuery(searchQuery === item.matcode ? '' : item.matcode)}
                        className={`p-2.5 border-r border-slate-200 font-mono font-black whitespace-nowrap text-center cursor-pointer hover:underline transition-all ${
                          isJustAdded
                            ? 'bg-emerald-200 text-emerald-950 font-black'
                            : isMatcodeMatched
                            ? 'bg-amber-100 text-blue-900 ring-2 ring-blue-400 shadow-xs'
                            : 'bg-emerald-50/40 text-slate-900 hover:bg-emerald-100'
                        }`}
                        title="Klik untuk filter matcode ini atau klik lagi untuk tampilkan semua"
                      >
                        <div className="flex items-center justify-center gap-1">
                          <span>{item.matcode}</span>
                          <Sparkles size={11} className="text-emerald-600 opacity-60" />
                        </div>
                      </td>

                      {/* 2. Desc */}
                      <td className="p-2.5 border-r border-slate-200 font-semibold text-slate-800 max-w-xs">
                        <div className="line-clamp-2">{item.desc}</div>
                      </td>

                      {/* 3. Equipment (EDITABLE) */}
                      <td className="p-1.5 border-r border-slate-200 whitespace-nowrap bg-emerald-50/20">
                        <input
                          type="text"
                          value={item.equipment}
                          onChange={(e) => handleUpdateRecordField(item.id, 'equipment', e.target.value)}
                          placeholder="Equipment..."
                          className="w-32 px-2 py-1 bg-white border border-slate-300 hover:border-emerald-500 focus:border-emerald-600 rounded font-mono text-[11px] text-slate-800 shadow-2xs focus:outline-none"
                          title="Equipment (Dapat diedit manual)"
                        />
                      </td>

                      {/* 4. Plant (Dropdown Opsi Pusri) */}
                      <td className="p-1.5 border-r border-slate-200 whitespace-nowrap bg-slate-50/30">
                        <select
                          value={PLANT_OPTIONS.includes(item.plant) ? item.plant : 'Pusri PIIB'}
                          onChange={(e) => handleUpdateRecordField(item.id, 'plant', e.target.value)}
                          className="w-32 px-2 py-1 bg-white border border-slate-300 hover:border-blue-500 focus:border-blue-600 focus:ring-1 focus:ring-blue-500 rounded text-[11px] font-sans font-semibold text-slate-800 shadow-2xs cursor-pointer outline-none transition-colors"
                          title="Pilih Plant"
                        >
                          {PLANT_OPTIONS.map((p) => (
                            <option key={`row-plant-${item.id}-${p}`} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* 5. ABC */}
                      <td className="p-2.5 border-r border-slate-200 font-mono font-bold text-center">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                          item.abc === 'A' ? 'bg-emerald-100 text-emerald-800' :
                          item.abc === 'B' ? 'bg-blue-100 text-blue-800' :
                          item.abc === 'C' ? 'bg-amber-100 text-amber-800' :
                          item.abc === 'D' ? 'bg-purple-100 text-purple-800' :
                          'bg-slate-100 text-slate-800'
                        }`}>
                          {item.abc}
                        </span>
                      </td>

                      {/* 6. QOR (EDITABLE) */}
                      <td className="p-1.5 border-r border-slate-200 font-mono font-black text-center text-slate-950 bg-amber-50/60">
                        <input
                          type="number"
                          min="1"
                          value={item.qor}
                          onChange={(e) => {
                            const val = Math.max(1, parseInt(e.target.value, 10) || 1);
                            handleUpdateRecordField(item.id, 'qor', val);
                          }}
                          className="w-16 text-center font-mono font-black text-xs bg-white border border-amber-300 hover:border-amber-500 focus:border-amber-600 rounded px-1 py-1 text-slate-950 shadow-2xs focus:outline-none"
                          title="QOR (Kuantitas Permintaan - dapat diedit)"
                        />
                      </td>

                      {/* 7. UOM */}
                      <td className="p-2.5 border-r border-slate-200 font-mono text-center font-bold text-slate-700 bg-emerald-50/20">
                        {item.uom}
                      </td>

                      {/* 8. QOH */}
                      <td className={`p-2.5 border-r border-slate-200 font-mono font-black text-center ${
                        item.qoh > 0 ? 'text-emerald-700 bg-emerald-50/60' : 'text-slate-500'
                      }`}>
                        {item.qoh}
                      </td>

                      {/* 9. NO PR (EDITABLE) */}
                      <td className="p-1.5 border-r border-slate-200 text-center whitespace-nowrap bg-slate-50/40">
                        <input
                          type="text"
                          value={item.noPr ?? (item.qtyPr > 0 ? (item.prPoJalan !== '-' && item.prPoJalan.startsWith('10') ? item.prPoJalan.replace(/^PR\s*/i, '') : `1000${item.matcode.slice(-4)}`) : '')}
                          onChange={(e) => handleUpdateRecordField(item.id, 'noPr', e.target.value)}
                          placeholder="-"
                          className="w-24 text-center font-mono font-bold text-xs bg-white border border-slate-300 hover:border-blue-400 focus:border-blue-500 rounded px-1.5 py-1 focus:outline-none focus:ring-1 focus:ring-blue-400 text-slate-800 transition-colors shadow-2xs"
                          title="No PR berjalan (dapat diedit manual)"
                        />
                      </td>

                      {/* 10. QTY PR (EDITABLE) */}
                      <td className="p-1.5 border-r border-slate-200 text-center whitespace-nowrap bg-amber-50/40">
                        <div className="inline-flex items-center justify-center gap-1">
                          <input
                            type="number"
                            min="0"
                            value={item.qtyPr ?? 0}
                            onChange={(e) => {
                              const val = Math.max(0, parseInt(e.target.value, 10) || 0);
                              handleUpdateRecordField(item.id, 'qtyPr', val);
                            }}
                            className="w-16 text-center font-mono font-bold text-xs bg-white border border-amber-300 hover:border-amber-500 focus:border-amber-600 rounded px-1.5 py-1 focus:outline-none focus:ring-1 focus:ring-amber-400 text-amber-950 shadow-2xs transition-colors"
                            title="Kuantitas PR berjalan (bisa diedit / ditambahkan manual)"
                          />
                          <span className="text-[10px] font-mono text-slate-400">{item.uom}</span>
                        </div>
                      </td>

                      {/* 11. NO PO (EDITABLE) */}
                      <td className="p-1.5 border-r border-slate-200 text-center whitespace-nowrap bg-slate-50/40">
                        <input
                          type="text"
                          value={item.noPo ?? (item.qtyPo > 0 ? (item.prPoJalan !== '-' && item.prPoJalan.startsWith('45') ? item.prPoJalan.replace(/^PO\s*/i, '') : `4500${item.matcode.slice(-4)}`) : '')}
                          onChange={(e) => handleUpdateRecordField(item.id, 'noPo', e.target.value)}
                          placeholder="-"
                          className="w-24 text-center font-mono font-bold text-xs bg-white border border-slate-300 hover:border-blue-400 focus:border-blue-500 rounded px-1.5 py-1 focus:outline-none focus:ring-1 focus:ring-blue-400 text-slate-800 transition-colors shadow-2xs"
                          title="No PO berjalan (dapat diedit manual)"
                        />
                      </td>

                      {/* 12. QTY PO (EDITABLE) */}
                      <td className="p-1.5 border-r border-slate-200 text-center whitespace-nowrap bg-indigo-50/40">
                        <div className="inline-flex items-center justify-center gap-1">
                          <input
                            type="number"
                            min="0"
                            value={item.qtyPo ?? 0}
                            onChange={(e) => {
                              const val = Math.max(0, parseInt(e.target.value, 10) || 0);
                              handleUpdateRecordField(item.id, 'qtyPo', val);
                            }}
                            className="w-16 text-center font-mono font-bold text-xs bg-white border border-indigo-300 hover:border-indigo-500 focus:border-indigo-600 rounded px-1.5 py-1 focus:outline-none focus:ring-1 focus:ring-indigo-400 text-indigo-950 shadow-2xs transition-colors"
                            title="Kuantitas PO berjalan (bisa diedit / ditambahkan manual)"
                          />
                          <span className="text-[10px] font-mono text-slate-400">{item.uom}</span>
                        </div>
                      </td>

                      {/* 12b. NO RESERVASI (MB25 - EDITABLE) */}
                      <td className="p-1.5 border-r border-slate-200 text-center whitespace-nowrap bg-purple-50/40">
                        <input
                          type="text"
                          value={item.noReservasi ?? ''}
                          onChange={(e) => handleUpdateRecordField(item.id, 'noReservasi', e.target.value)}
                          placeholder="-"
                          className="w-24 text-center font-mono font-bold text-xs bg-white border border-purple-200 hover:border-purple-400 focus:border-purple-500 rounded px-1.5 py-1 focus:outline-none focus:ring-1 focus:ring-purple-400 text-purple-900 transition-colors shadow-2xs"
                          title="No Reservasi dari SAP MB25 (dapat ditarik otomatis atau diedit manual)"
                        />
                      </td>

                      {/* 13. Agreement */}
                      <td className="p-2.5 border-r border-slate-200 font-mono text-[10px] text-center font-bold whitespace-nowrap text-blue-900 bg-blue-50/20">
                        {item.agreement && item.agreement !== '-' ? (
                          <span className="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 border border-blue-200">
                            {item.agreement}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-normal">-</span>
                        )}
                      </td>

                      {/* 14. Tgl Butuh */}
                      <td className="p-1.5 border-r border-slate-200 font-mono text-[10px] text-center whitespace-nowrap bg-slate-50/40">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveCalendarPicker({
                              type: 'row',
                              recordId: item.id,
                              currentValue: item.tglButuh,
                            });
                          }}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50/70 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 hover:border-emerald-500 rounded-md text-[10px] font-mono font-bold cursor-pointer shadow-2xs hover:shadow-xs transition-all active:scale-95 group"
                          title="Klik untuk memilih Tanggal Butuh dari kalender"
                        >
                          <Calendar size={12} className="text-emerald-600 group-hover:scale-110 transition-transform shrink-0" />
                          <span className="min-w-[56px] text-left">{item.tglButuh || '-'}</span>
                        </button>
                      </td>

                      {/* 15. Revisi Spek */}
                      <td className="p-1.5 border-r border-slate-200 font-mono text-center whitespace-nowrap">
                        <select
                          value={item.revisi === 'X' || item.revisi === 'YES' || item.revisi === 'Ya' ? 'YES' : 'NO'}
                          onChange={(e) => {
                            const val = e.target.value === 'YES' ? 'X' : '-';
                            handleUpdateRecordField(item.id, 'revisi', val);
                          }}
                          className={`px-2 py-1 rounded text-[10px] font-mono font-bold cursor-pointer outline-none border shadow-2xs transition-all ${
                            item.revisi === 'X' || item.revisi === 'YES' || item.revisi === 'Ya'
                              ? 'bg-blue-50 text-blue-900 border-blue-300 ring-1 ring-blue-300'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                          }`}
                          title="Revisi Spesifikasi (YES / NO)"
                        >
                          <option value="NO">NO (-)</option>
                          <option value="YES">YES (X)</option>
                        </select>
                      </td>

                      {/* 16. MRP Type */}
                      <td className="p-2.5 border-r border-slate-200 font-mono font-bold text-center text-indigo-700">
                        {item.mrpType}
                      </td>

                      {/* 17. No DOF Permintaan (EDITABLE) */}
                      <td className="p-1.5 border-r border-slate-200 text-center whitespace-nowrap bg-emerald-50/20">
                        <input
                          type="text"
                          value={item.noDof}
                          onChange={(e) => handleUpdateRecordField(item.id, 'noDof', e.target.value)}
                          placeholder="No DOF..."
                          className="w-24 text-center font-mono font-bold text-xs bg-white border border-slate-300 hover:border-emerald-500 focus:border-emerald-600 rounded px-1.5 py-1 text-slate-900 shadow-2xs focus:outline-none"
                          title="No DOF Permintaan (dapat diedit)"
                        />
                      </td>

                      {/* 18. Kode DOF (EDITABLE) */}
                      <td className="p-1.5 border-r border-slate-200 text-center whitespace-nowrap bg-emerald-50/20">
                        <input
                          type="text"
                          value={item.kodeDof}
                          onChange={(e) => handleUpdateRecordField(item.id, 'kodeDof', e.target.value)}
                          placeholder="Kode DOF..."
                          className="w-36 text-center font-mono text-[11px] bg-white border border-slate-300 hover:border-emerald-500 focus:border-emerald-600 rounded px-1.5 py-1 text-slate-800 shadow-2xs focus:outline-none"
                          title="Kode DOF Permintaan (dapat diedit)"
                        />
                      </td>

                      {/* 19. Surat Tanggal */}
                      <td className="p-2.5 border-r border-slate-200 font-mono text-[10px] text-slate-700 whitespace-nowrap text-center bg-emerald-50/20">
                        {item.tanggalSurat}
                      </td>

                      {/* 20. No Order (EDITABLE) */}
                      <td className="p-1.5 border-r border-slate-200 text-center whitespace-nowrap bg-emerald-50/20">
                        <input
                          type="text"
                          value={item.noOrder}
                          onChange={(e) => handleUpdateRecordField(item.id, 'noOrder', e.target.value)}
                          placeholder="No Order..."
                          className="w-32 text-center font-mono font-bold text-xs bg-white border border-slate-300 hover:border-emerald-500 focus:border-emerald-600 rounded px-1.5 py-1 text-blue-700 shadow-2xs focus:outline-none"
                          title="No Order (dapat diedit)"
                        />
                      </td>

                      {/* 21. AKSI */}
                      <td className="p-2 text-center whitespace-nowrap bg-slate-50/50">
                        {records.some((r) => r.id === item.id || r.matcode.toLowerCase() === item.matcode.toLowerCase()) ? (
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                if (onNavigateToPRIdentification) {
                                  onNavigateToPRIdentification(item.matcode);
                                }
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-[11px] font-semibold shadow-2xs transition-all active:scale-95 cursor-pointer"
                              title="Buka hasil akhir dan analisis lengkap di Identifikasi Permintaan PR"
                            >
                              <Search size={12} />
                              <span>Identifikasi</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteRow(item.id)}
                              className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md cursor-pointer transition-colors"
                              title="Hapus baris ini dari Transmittal Permintaan PR"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleAddMatcodeToTransmittal(item.matcode)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-[11px] font-bold shadow-2xs transition-all active:scale-95 cursor-pointer"
                            title="Tambahkan matcode hasil pencarian ini ke kertas kerja transmittal"
                          >
                            <Plus size={12} />
                            <span>+ Tambah Item Baru</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}

              {/* INLINE ROW: TAMBAH ITEM BARU */}
              <tr className="bg-emerald-50/50 border-t-2 border-dashed border-emerald-300 hover:bg-emerald-50 transition-colors">
                <td colSpan={23} className="p-3">
                  <div className="flex flex-wrap items-center justify-between gap-3 px-2">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-emerald-600 text-white font-mono text-[10px] font-bold flex items-center justify-center">
                        {records.length + 1}
                      </span>
                      <span className="text-xs font-mono font-bold text-emerald-950">
                        Tambah Baris Permintaan ke-{records.length + 1} (Item Baru):
                      </span>
                      <input
                        type="text"
                        value={quickAddQuery}
                        onChange={(e) => setQuickAddQuery(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && quickAddQuery.trim()) {
                            e.preventDefault();
                            handleAddMatcodeToTransmittal(quickAddQuery.trim());
                            setQuickAddQuery('');
                          }
                        }}
                        placeholder="Ketik Matcode (contoh: 4002470)..."
                        className="bg-white border border-emerald-400 rounded-lg px-2.5 py-1 text-xs font-mono w-60 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (quickAddQuery.trim()) {
                            handleAddMatcodeToTransmittal(quickAddQuery.trim());
                            setQuickAddQuery('');
                          }
                        }}
                        className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-mono font-bold flex items-center gap-1 cursor-pointer shadow-xs active:scale-95"
                      >
                        <Plus size={13} />
                        <span>+ Tambah Item Baru</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowMultiSearchModal(true)}
                        className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <PackageSearch size={13} />
                        <span>Multiple Search Matcode</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveAndShowFinalResult}
                        className="px-4 py-1.5 bg-gradient-to-r from-emerald-700 to-teal-700 hover:from-emerald-800 hover:to-teal-800 text-white rounded-lg text-xs font-mono font-black flex items-center gap-1.5 cursor-pointer shadow-sm active:scale-95 ring-2 ring-emerald-400"
                      >
                        <Save size={14} />
                        <span>Save & Tampilkan Hasil Akhir ({records.length})</span>
                      </button>
                    </div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* BOTTOM SPREADSHEET FOOTER BAR */}
        <div className="p-3 bg-emerald-100/70 border-t border-emerald-300 flex flex-col lg:flex-row items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-emerald-950 font-bold">
            <span>Total: {records.length} Item</span>
            {filteredRecords.length !== records.length && (
              <span className="text-amber-800 font-normal">
                (Filter: {filteredRecords.length} item)
              </span>
            )}

            {/* Pagination Controls */}
            {filteredRecords.length > 0 && (
              <div className="flex items-center gap-2 font-normal text-slate-700 bg-white/70 px-2 py-1 rounded border border-emerald-200">
                <span>Hal:</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="bg-white border border-slate-300 rounded px-1.5 py-0.5 font-bold text-slate-800 cursor-pointer text-xs"
                >
                  <option value={15}>15</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={99999}>Semua</option>
                </select>

                {pageSize < 99999 && totalPages > 1 && (
                  <div className="flex items-center gap-1 ml-1">
                    <button
                      type="button"
                      disabled={currentPage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[11px] font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 cursor-pointer"
                    >
                      ◀
                    </button>
                    <span className="font-bold px-1 text-[11px]">
                      {currentPage}/{totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={currentPage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      className="px-1.5 py-0.5 bg-white border border-slate-300 rounded text-[11px] font-bold disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 cursor-pointer"
                    >
                      ▶
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowMultiSearchModal(true)}
              className="px-3 py-1.5 bg-indigo-700 hover:bg-indigo-800 text-white rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <PackageSearch size={14} />
              <span>Multiple Search Matcode</span>
            </button>
            <button
              type="button"
              onClick={handleSaveAndShowFinalResult}
              className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white rounded-xl text-xs font-mono font-black flex items-center gap-2 cursor-pointer shadow-md hover:shadow-lg active:scale-95 transition-all ring-2 ring-emerald-300"
            >
              <Save size={15} />
              <span>💾 Simpan Transmittal & Tampilkan Hasil Akhir ({records.length} Item)</span>
            </button>
          </div>
        </div>
      </div>
      )}

      {/* MODAL: INPUT TRANSMITTAL PERMINTAAN PR BARU */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="bg-emerald-600 text-white px-5 py-3.5 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <FileCheck size={18} />
                <h3 className="font-bold text-sm">Input & Tambah Transmittal Permintaan PR Baru</h3>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-white/80 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-mono uppercase font-bold text-slate-500 block mb-1">No DOF Permintaan</label>
                  <input
                    type="text"
                    value={newNoDof}
                    onChange={(e) => setNewNoDof(e.target.value)}
                    placeholder="02680 / 11983"
                    className="w-full bg-slate-50 border border-slate-200 p-2 rounded-lg font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase font-bold text-slate-500 block mb-1">Kode DOF</label>
                  <input
                    type="text"
                    value={newKodeDof}
                    onChange={(e) => setNewKodeDof(e.target.value)}
                    placeholder="F/PL/F2032/IT/2026"
                    className="w-full bg-slate-50 border border-slate-200 p-2 rounded-lg font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase font-bold text-slate-500 block mb-1">Surat Tanggal</label>
                  <input
                    type="text"
                    value={newTanggalSurat}
                    onChange={(e) => setNewTanggalSurat(e.target.value)}
                    placeholder="26-Agu-26"
                    className="w-full bg-slate-50 border border-slate-200 p-2 rounded-lg font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Order, Agreement & Matcode Input with Autocomplete Lookup */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[10px] font-mono uppercase font-bold text-slate-500 block mb-1">No Order</label>
                  <input
                    type="text"
                    value={newNoOrder}
                    onChange={(e) => setNewNoOrder(e.target.value)}
                    placeholder="800000015972"
                    className="w-full bg-slate-50 border border-slate-200 p-2 rounded-lg font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase font-bold text-slate-500 block mb-1">Agreement (No OA / Kontrak)</label>
                  <input
                    type="text"
                    value={newAgreement}
                    onChange={(e) => setNewAgreement(e.target.value)}
                    placeholder="4600001289 / -"
                    className="w-full bg-slate-50 border border-slate-200 p-2 rounded-lg font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[10px] font-mono uppercase font-bold text-slate-700">MATCODE (SAP Material Code)</label>
                    {modalSearchMatch && (
                      <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-0.5">
                        <CheckCircle2 size={11} /> Auto-filled
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={newMatcode}
                    onChange={(e) => handleSelectModalMatcode(e.target.value)}
                    placeholder="Ketik Matcode e.g. 6215326 / 4002470"
                    className="w-full bg-slate-50 border-2 border-slate-300 p-2 rounded-lg font-mono font-bold focus:outline-none focus:border-emerald-500 text-blue-700"
                  />
                  {/* Quick helper pills in modal */}
                  <div className="flex items-center gap-1 mt-1 overflow-x-auto text-[10px] font-mono">
                    <span className="text-slate-400">Contoh:</span>
                    {['6215326', '4002470', '6093115', '4002539'].map(c => (
                      <button
                        key={`modal-pill-${c}`}
                        type="button"
                        onClick={() => handleSelectModalMatcode(c)}
                        className="px-1.5 py-0.5 bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 rounded text-slate-600 border border-slate-200 cursor-pointer"
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase font-bold text-slate-500 block mb-1">Deskripsi Material</label>
                <textarea
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="GASKET,SPW:RD;FIL;514 X 540 X 4.5MM;PTFE..."
                  rows={2}
                  className="w-full bg-slate-50 border border-slate-200 p-2 rounded-lg focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono uppercase font-bold text-slate-500 block mb-1">Equipment</label>
                  <input
                    type="text"
                    value={newEquipment}
                    onChange={(e) => setNewEquipment(e.target.value)}
                    placeholder="F6U-GA204 / GTG"
                    className="w-full bg-slate-50 border border-slate-200 p-2 rounded-lg focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase font-bold text-slate-500 block mb-1">Plant</label>
                  <select
                    value={newPlant}
                    onChange={(e) => setNewPlant(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 p-2 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    {PLANT_OPTIONS.map((p) => (
                      <option key={`modal-plant-${p}`} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="text-[10px] font-mono uppercase font-bold text-slate-500 block mb-1">ABC Indicator</label>
                  <select
                    value={newAbc}
                    onChange={(e) => setNewAbc(e.target.value as any)}
                    className="w-full bg-slate-50 border border-slate-200 p-2 rounded-lg font-mono focus:outline-none focus:border-emerald-500"
                  >
                    <option value="A">A (Fast Moving)</option>
                    <option value="B">B (Medium)</option>
                    <option value="C">C (Non Moving)</option>
                    <option value="D">D (Insurance)</option>
                    <option value="E">E (Special)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase font-bold text-slate-500 block mb-1">QOR (Qty Request)</label>
                  <input
                    type="number"
                    value={newQor}
                    onChange={(e) => setNewQor(Number(e.target.value) || 0)}
                    className="w-full bg-slate-50 border border-slate-200 p-2 rounded-lg font-mono font-bold focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase font-bold text-slate-500 block mb-1">UOM</label>
                  <input
                    type="text"
                    value={newUom}
                    onChange={(e) => setNewUom(e.target.value)}
                    placeholder="EA / DR / SET"
                    className="w-full bg-slate-50 border border-slate-200 p-2 rounded-lg font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase font-bold text-slate-500 block mb-1">QOH (Stock Gudang)</label>
                  <input
                    type="number"
                    value={newQoh}
                    onChange={(e) => setNewQoh(Number(e.target.value) || 0)}
                    className="w-full bg-slate-50 border border-slate-200 p-2 rounded-lg font-mono font-bold focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className="text-[10px] font-mono uppercase font-bold text-slate-500 block mb-1">Qty PR Berjalan</label>
                  <input
                    type="number"
                    value={newQtyPr}
                    onChange={(e) => setNewQtyPr(Number(e.target.value) || 0)}
                    className="w-full bg-slate-50 border border-slate-200 p-2 rounded-lg font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase font-bold text-slate-500 block mb-1">Qty PO Berjalan</label>
                  <input
                    type="number"
                    value={newQtyPo}
                    onChange={(e) => setNewQtyPo(Number(e.target.value) || 0)}
                    className="w-full bg-slate-50 border border-slate-200 p-2 rounded-lg font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase font-bold text-slate-500 flex items-center gap-1 mb-1">
                    <Calendar size={11} className="text-emerald-600" />
                    Tanggal Butuh (Kalender)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCalendarPicker({
                        type: 'newModal',
                        currentValue: newTglButuh,
                      });
                    }}
                    className="w-full flex items-center justify-between px-3 py-2 bg-emerald-50/60 hover:bg-emerald-100/80 border border-emerald-300 hover:border-emerald-500 rounded-lg text-xs font-mono font-bold text-emerald-950 cursor-pointer shadow-2xs transition-all"
                    title="Klik untuk memilih Tanggal Butuh dari kalender"
                  >
                    <span className="flex items-center gap-2">
                      <Calendar size={14} className="text-emerald-600" />
                      <span>{newTglButuh || 'Pilih Tanggal Butuh...'}</span>
                    </span>
                    <span className="text-[10px] text-emerald-800 bg-white border border-emerald-300 px-2 py-0.5 rounded font-mono font-bold shadow-2xs">
                      Pilih Tanggal
                    </span>
                  </button>
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase font-bold text-slate-500 block mb-1">Revisi Spek</label>
                  <select
                    value={newRevisi === 'X' || newRevisi === 'YES' ? 'YES' : 'NO'}
                    onChange={(e) => setNewRevisi(e.target.value === 'YES' ? 'X' : '-')}
                    className="w-full bg-slate-50 border border-slate-200 p-2 rounded-lg font-mono text-xs font-bold focus:outline-none focus:border-emerald-500"
                  >
                    <option value="NO">NO (Tanpa Revisi)</option>
                    <option value="YES">YES (Revisi Spek X)</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase font-bold text-slate-500 block mb-1">MRP Type</label>
                  <input
                    type="text"
                    value={newMrpType}
                    onChange={(e) => setNewMrpType(e.target.value)}
                    placeholder="PD / V1 / VB"
                    className="w-full bg-slate-50 border border-slate-200 p-2 rounded-lg font-mono focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Live Suggestion Preview in Modal */}
              {(() => {
                const modalSugg = generateSuggestionDetails(
                  newQor,
                  newQoh,
                  newQtyPr,
                  newQtyPo,
                  newUom
                );
                return (
                  <div className="p-3 bg-gradient-to-br from-emerald-50/90 via-teal-50/40 to-slate-50 border border-emerald-300 rounded-xl space-y-1.5 text-xs shadow-2xs">
                    <div className="flex items-center justify-between font-bold text-emerald-950 font-mono border-b border-emerald-200 pb-1">
                      <span className="flex items-center gap-1.5 text-xs">
                        <Sparkles size={13} className="text-emerald-600" />
                        Preview Suggestion Otomatis:
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-mono font-bold shadow-2xs">
                        {modalSugg.safeQoh > 0 ? `Sisa PR: ${modalSugg.sisaPr} ${newUom}` : `PR: ${modalSugg.safeQor} ${newUom}`}
                      </span>
                    </div>
                    <div className="space-y-1 text-[11px] text-slate-800">
                      <div className="flex items-start gap-1.5">
                        <span className="text-emerald-700 font-bold shrink-0 mt-0.5">•</span>
                        <p>{modalSugg.qohSuggestion}</p>
                      </div>
                      {modalSugg.hasPrPo && modalSugg.prPoMainNotice && (
                        <div className="space-y-1 pt-1 border-t border-emerald-200/50">
                          <div className="flex items-start gap-1.5">
                            <span className="text-amber-700 font-bold shrink-0 mt-0.5">•</span>
                            <p className="text-amber-950 font-medium">{modalSugg.prPoMainNotice}</p>
                          </div>
                          <div className="pl-4 space-y-0.5 text-slate-700 text-[10.5px]">
                            {modalSugg.prPoSubPoints.map((sub, idx) => (
                              <div key={idx} className="flex items-start gap-1.5">
                                <span className="text-slate-400 font-bold shrink-0 leading-tight">-</span>
                                <span className={idx === 1 ? 'text-emerald-900 font-semibold' : 'text-slate-800'}>
                                  {sub}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="bg-slate-50 px-5 py-3 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleAddNewRecord}
                disabled={!newMatcode.trim() || !newDesc.trim()}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg text-xs font-semibold cursor-pointer flex items-center gap-1.5"
              >
                <Sparkles size={14} />
                Generate Identifikasi & Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SAP DATA UPDATE & EXTRACTION MODAL (MB52, ME54, ME2N, MB25) */}
      <SapDataUpdateModal
        isOpen={showSapDatabaseModal}
        initialTab={activeSapDbTab}
        onClose={() => setShowSapDatabaseModal(false)}
        datasets={sapDatasets}
        onDatasetsUpdated={(next) => setSapDatasets(next)}
        onApplyToTable={(datasetsToApply) => handleExecuteSapExtraction(datasetsToApply)}
        userName={userName}
        activePersona={activePersona}
      />

      {/* INTERACTIVE VISUAL CALENDAR POPOVER FOR TGL BUTUH */}
      {activeCalendarPicker && (
        <CalendarPickerPopover
          isOpen={!!activeCalendarPicker}
          initialValue={activeCalendarPicker.currentValue}
          anchorRect={activeCalendarPicker.anchorRect}
          onClose={() => setActiveCalendarPicker(null)}
          onSelectDate={(formattedDate) => {
            if (activeCalendarPicker.type === 'row' && activeCalendarPicker.recordId) {
              handleUpdateRecordField(activeCalendarPicker.recordId, 'tglButuh', formattedDate);
            } else if (activeCalendarPicker.type === 'newModal') {
              setNewTglButuh(formattedDate);
            }
          }}
        />
      )}

      {/* MODAL 1: MULTIPLE SEARCH MATCODE (Permintaan ke-2, ke-3, dst) */}
      {showMultiSearchModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-indigo-700 via-indigo-800 to-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-indigo-600">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-white/10 rounded-xl">
                  <PackageSearch size={20} className="text-indigo-200" />
                </div>
                <div>
                  <h3 className="font-black text-sm uppercase tracking-wide font-mono">
                    Multiple Search Matcode Permintaan PR
                  </h3>
                  <p className="text-xs text-indigo-200 font-sans">
                    Pilih dan tambahkan sekaligus banyak matcode (permintaan ke-2, ke-3, dst) ke kertas kerja Transmittal.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowMultiSearchModal(false)}
                className="text-white/70 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Search & Filter Toolbar */}
            <div className="p-4 bg-slate-50 border-b border-slate-200 space-y-3">
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <div className="relative flex-1 w-full">
                  <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    value={multiSearchFilter}
                    onChange={(e) => setMultiSearchFilter(e.target.value)}
                    placeholder="Cari matcode (e.g. 6215326, 4002470) atau spesifikasi barang..."
                    className="w-full pl-9 pr-8 py-2 bg-white border border-slate-300 focus:border-indigo-500 rounded-xl text-xs font-mono text-slate-800 shadow-2xs focus:outline-none"
                  />
                  {multiSearchFilter && (
                    <button
                      type="button"
                      onClick={() => setMultiSearchFilter('')}
                      className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const availableToAdd = multiSearchResults
                        .filter((m) => !records.some((r) => r.matcode === m.matcode))
                        .map((m) => m.matcode);
                      setSelectedMatcodesBatch(availableToAdd);
                    }}
                    className="px-3 py-2 bg-white border border-slate-200 hover:border-indigo-400 text-slate-700 hover:text-indigo-700 rounded-xl text-xs font-mono font-bold cursor-pointer transition-colors"
                  >
                    Pilih Semua ({multiSearchResults.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedMatcodesBatch([])}
                    className="px-3 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 rounded-xl text-xs font-mono cursor-pointer transition-colors"
                  >
                    Reset Pilihan
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
                <span>
                  Menampilkan <strong>{multiSearchResults.length}</strong> material katalog (Total katalog: {allCatalogMaterials.length})
                </span>
                <span className="text-indigo-700 font-bold">
                  {selectedMatcodesBatch.length} Material Terpilih
                </span>
              </div>
            </div>

            {/* Scrollable Materials List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {multiSearchResults.length === 0 ? (
                <div className="text-center py-12 text-slate-500">
                  <PackageSearch size={36} className="mx-auto text-slate-300 mb-2" />
                  <p className="font-bold text-sm text-slate-700">Tidak ada material yang cocok dengan filter</p>
                  <p className="text-xs text-slate-400 mt-1">Coba ketik matcode lain atau buat material baru via Input Manual.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowMultiSearchModal(false);
                      setShowAddModal(true);
                    }}
                    className="mt-3 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    + Buka Input Manual
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {multiSearchResults.map((mat) => {
                    const isAlreadyInTransmittal = records.some((r) => r.matcode === mat.matcode);
                    const isSelected = selectedMatcodesBatch.includes(mat.matcode);

                    return (
                      <div
                        key={`batch-item-${mat.matcode}`}
                        onClick={() => {
                          if (isAlreadyInTransmittal) return;
                          setSelectedMatcodesBatch((prev) =>
                            prev.includes(mat.matcode)
                              ? prev.filter((code) => code !== mat.matcode)
                              : [...prev, mat.matcode]
                          );
                        }}
                        className={`p-3 rounded-xl border transition-all text-xs flex items-start gap-3 ${
                          isAlreadyInTransmittal
                            ? 'bg-slate-100/70 border-slate-200 opacity-60 cursor-not-allowed'
                            : isSelected
                            ? 'bg-indigo-50/70 border-indigo-400 ring-2 ring-indigo-300 cursor-pointer'
                            : 'bg-white border-slate-200 hover:border-indigo-300 hover:bg-slate-50/60 cursor-pointer shadow-2xs'
                        }`}
                      >
                        <div className="pt-0.5">
                          {isAlreadyInTransmittal ? (
                            <Check size={16} className="text-slate-400" />
                          ) : isSelected ? (
                            <CheckSquare size={16} className="text-indigo-600" />
                          ) : (
                            <Square size={16} className="text-slate-400" />
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="font-mono font-black text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                              {mat.matcode}
                            </span>
                            <div className="flex items-center gap-1">
                              {isAlreadyInTransmittal ? (
                                <span className="text-[10px] font-mono font-bold bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded">
                                  Sudah di Transmittal
                                </span>
                              ) : (
                                <span className="text-[10px] font-mono font-bold bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">
                                  Tersedia
                                </span>
                              )}
                              <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
                                {mat.category}
                              </span>
                            </div>
                          </div>

                          <div className="font-semibold text-slate-800 mt-1 line-clamp-2">
                            {mat.desc}
                          </div>

                          <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 mt-1.5 pt-1.5 border-t border-slate-100">
                            <span>
                              Stok MB52: <strong className={mat.qoh > 0 ? 'text-emerald-700' : 'text-slate-700'}>{mat.qoh} {mat.uom}</strong>
                            </span>
                            <span>Plant: <strong>{mat.plant}</strong></span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs font-mono text-slate-600">
                <strong>{selectedMatcodesBatch.length}</strong> material baru dipilih untuk ditambahkan
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowMultiSearchModal(false)}
                  className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleBatchAddMatcodes}
                  disabled={selectedMatcodesBatch.length === 0}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold font-mono cursor-pointer flex items-center gap-1.5 shadow-md transition-all active:scale-95"
                >
                  <Plus size={15} />
                  <span>Tambahkan {selectedMatcodesBatch.length} Matcode ke Transmittal</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: TABEL HASIL AKHIR TRANSMITTAL PERMINTAAN PR & EXPORT PDF */}
      {showFinalResultModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-7xl w-full border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150 my-auto flex flex-col max-h-[96vh]">
            {/* Memorandum Header Bar */}
            <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-emerald-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-500/20 text-emerald-400 border border-emerald-400/30 rounded-xl">
                  <FileCheck size={24} />
                </div>
                <div>
                  <div className="text-[10px] font-mono tracking-wider uppercase text-emerald-400 font-black">
                    PT PUPUK SRIWIDJAJA PALEMBANG • SCM PROCUREMENT GOVERNANCE
                  </div>
                  <h2 className="text-base font-black tracking-wide uppercase font-mono text-white">
                    MEMORANDUM TRANSMITTAL PERMINTAAN PURCHASE REQUISITION (PR)
                  </h2>
                  <p className="text-xs text-slate-300 font-sans">
                    Hasil Akhir Identifikasi Pengadaan, Validasi Ketersediaan Stok Gudang, dan Rekomendasi PR Bersih.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold font-mono flex items-center gap-1.5 shadow-md cursor-pointer transition-all active:scale-95"
                  title="Unduh dokumen resmi ini dalam format PDF"
                >
                  <Download size={15} />
                  <span>Download PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-xl text-xs font-bold font-mono flex items-center gap-1.5 shadow-xs cursor-pointer"
                  title="Cetak langsung dokumen"
                >
                  <Printer size={15} />
                  <span>Print</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowFinalResultModal(false)}
                  className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
                  title="Tutup & kembali ke kertas kerja"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Scrollable Document Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50">
              {/* Memorandum Metadata Banner */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
                <div>
                  <span className="text-[10px] font-mono uppercase text-slate-400 block">No Transmittal / MR</span>
                  <span className="font-mono font-bold text-slate-900 text-sm">
                    {selectedNoMr || records[0]?.noMr || '11983'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-mono uppercase text-slate-400 block">Kode Transmittal / DOF</span>
                  <span className="font-mono font-semibold text-slate-800">
                    {records[0]?.kodeDof || 'F/PL/F2032/IT/2026'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-mono uppercase text-slate-400 block">Tanggal Surat</span>
                  <span className="font-mono font-semibold text-slate-800">
                    {records[0]?.tanggalSurat || '15-Jan-2026'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-mono uppercase text-slate-400 block">Unit Peminta (Requestor)</span>
                  <span className="font-mono font-bold text-emerald-800">
                    {records[0]?.requestor || 'RENHAR'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-mono uppercase text-slate-400 block">Plant Operasional</span>
                  <span className="font-sans font-bold text-blue-900">
                    {records[0]?.plant || 'Pusri PIIB'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-mono uppercase text-slate-400 block">Total Matcode Terdaftar</span>
                  <span className="font-mono font-black text-emerald-700 text-sm">
                    {records.length} Item
                  </span>
                </div>
              </div>

              {/* KPI Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
                  <div className="text-[10px] font-mono uppercase text-slate-500 font-bold">Total Material</div>
                  <div className="text-xl font-mono font-black text-slate-900 mt-1">{records.length} Item</div>
                  <div className="text-[10px] text-slate-400 font-mono mt-0.5">Matcode permintaan</div>
                </div>

                <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
                  <div className="text-[10px] font-mono uppercase text-amber-700 font-bold">Total QOR Diminta</div>
                  <div className="text-xl font-mono font-black text-amber-900 mt-1">
                    {records.reduce((acc, r) => acc + (r.qor || 0), 0)} Unit
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono mt-0.5">Kebutuhan kotor user</div>
                </div>

                <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
                  <div className="text-[10px] font-mono uppercase text-emerald-700 font-bold">QOH Dimanfaatkan</div>
                  <div className="text-xl font-mono font-black text-emerald-800 mt-1">
                    {records.reduce((acc, r) => acc + Math.min(r.qor, r.qoh || 0), 0)} Unit
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono mt-0.5">Efisiensi stok MB52</div>
                </div>

                <div className="p-3 bg-white rounded-xl border border-slate-200 shadow-2xs">
                  <div className="text-[10px] font-mono uppercase text-blue-700 font-bold">PR / PO Berjalan</div>
                  <div className="text-xl font-mono font-black text-blue-900 mt-1">
                    {records.reduce((acc, r) => acc + (r.qtyPr || 0) + (r.qtyPo || 0), 0)} Unit
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono mt-0.5">Dalam proses pengadaan</div>
                </div>

                <div className="p-3 bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl border border-emerald-300 shadow-2xs">
                  <div className="text-[10px] font-mono uppercase text-emerald-900 font-black">Usulan PR Bersih</div>
                  <div className="text-xl font-mono font-black text-emerald-900 mt-1">
                    {records.reduce((acc, r) => acc + Math.max(0, r.qor - (r.qoh || 0) - (r.qtyPr || 0) - (r.qtyPo || 0)), 0)} Unit
                  </div>
                  <div className="text-[10px] text-emerald-700 font-mono mt-0.5 font-bold">Disetujui untuk diterbitkan</div>
                </div>
              </div>

              {/* Formal Result Table */}
              <div className="border border-slate-300 rounded-xl overflow-hidden bg-white shadow-sm">
                <div className="bg-slate-900 px-4 py-3 text-white flex items-center justify-between">
                  <h3 className="text-xs font-black uppercase font-mono tracking-wider flex items-center gap-2">
                    <FileSpreadsheet size={16} className="text-emerald-400" />
                    TABEL REKAPITULASI HASIL AKHIR IDENTIFIKASI PERMINTAAN PR
                  </h3>
                  <span className="text-[11px] font-mono text-slate-400">
                    Kaidah Pengadaan SCM PT Pupuk Sriwidjaja Palembang
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-100 text-slate-800 text-[10px] font-mono uppercase font-black border-b border-slate-300 tracking-wider">
                        <th className="p-2.5 border-r border-slate-300 text-center w-10">No</th>
                        <th className="p-2.5 border-r border-slate-300 text-center">Matcode</th>
                        <th className="p-2.5 border-r border-slate-300 min-w-[200px]">Deskripsi Material</th>
                        <th className="p-2.5 border-r border-slate-300 text-center">Plant/Equipment</th>
                        <th className="p-2.5 border-r border-slate-300 text-center">No Order</th>
                        <th className="p-2.5 border-r border-slate-300 text-center bg-slate-50 font-bold">Tgl Butuh</th>
                        <th className="p-2.5 border-r border-slate-300 text-center bg-amber-100/70 font-black">QOR</th>
                        <th className="p-2.5 border-r border-slate-300 text-center bg-emerald-100/70 font-bold">QOH</th>
                        <th className="p-2.5 border-r border-slate-300 text-center bg-blue-50">PR Berjalan</th>
                        <th className="p-2.5 border-r border-slate-300 text-center bg-indigo-50">PO Berjalan</th>
                        <th className="p-2.5 border-r border-slate-300 text-center bg-purple-50 text-purple-900">No Reservasi (MB25)</th>
                        <th className="p-2.5 text-center bg-emerald-200 font-black text-emerald-950">
                          Permintaan PR
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-[11px]">
                      {records.map((item, idx) => {
                        const safeQor = Math.max(0, item.qor || 0);
                        const safeQoh = Math.max(0, item.qoh || 0);
                        const safePr = Math.max(0, item.qtyPr || 0);
                        const safePo = Math.max(0, item.qtyPo || 0);
                        const netPr = Math.max(0, safeQor - safeQoh - safePr - safePo);

                        return (
                          <tr key={`final-res-row-${item.id}`} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50'}>
                            <td className="p-2.5 border-r border-slate-200 font-mono text-center font-bold text-slate-500">
                              {idx + 1}
                            </td>

                            <td className="p-2.5 border-r border-slate-200 font-mono font-black text-center text-blue-700 bg-blue-50/30 whitespace-nowrap">
                              {item.matcode}
                            </td>

                            <td className="p-2.5 border-r border-slate-200">
                              <div className="font-bold text-slate-900">{item.desc}</div>
                            </td>

                            <td className="p-2.5 border-r border-slate-200 text-center font-sans font-semibold text-slate-800 whitespace-nowrap">
                              <div>{item.plant}</div>
                              <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                                {item.equipment && item.equipment !== '-' ? `Eq: ${item.equipment}` : '-'}
                              </div>
                            </td>

                            <td className="p-2.5 border-r border-slate-200 font-mono text-center text-blue-800 font-bold whitespace-nowrap">
                              {item.noOrder || '-'}
                            </td>

                            <td className="p-2.5 border-r border-slate-200 font-mono text-center font-bold text-slate-700 bg-slate-50/60 whitespace-nowrap">
                              {item.tglButuh || '-'}
                            </td>

                            <td className="p-2.5 border-r border-slate-200 font-mono font-black text-center text-slate-950 bg-amber-50/70 whitespace-nowrap">
                              {safeQor} {item.uom}
                            </td>

                            <td className={`p-2.5 border-r border-slate-200 font-mono font-black text-center whitespace-nowrap ${
                              safeQoh > 0 ? 'text-emerald-800 bg-emerald-50/80' : 'text-slate-500'
                            }`}>
                              {safeQoh} {item.uom}
                            </td>

                            <td className="p-2.5 border-r border-slate-200 font-mono text-center text-[10px] whitespace-nowrap">
                              {safePr > 0 ? (
                                <div>
                                  <span className="font-bold text-amber-800">{safePr} {item.uom}</span>
                                  <div className="text-slate-500">No: {item.noPr || '-'}</div>
                                </div>
                              ) : (
                                <span className="text-slate-400">-</span>
                              )}
                            </td>

                            <td className="p-2.5 border-r border-slate-200 font-mono text-center text-[10px] whitespace-nowrap">
                              {safePo > 0 ? (
                                <div>
                                  <span className="font-bold text-indigo-800">{safePo} {item.uom}</span>
                                  <div className="text-slate-500">No: {item.noPo || '-'}</div>
                                </div>
                              ) : (
                                <span className="text-slate-400">-</span>
                              )}
                            </td>

                            <td className="p-2.5 border-r border-slate-200 font-mono text-center text-[10px] whitespace-nowrap">
                              {item.noReservasi && item.noReservasi.trim() !== '-' ? (
                                <span className="font-bold text-purple-800 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200">
                                  {item.noReservasi}
                                </span>
                              ) : (
                                <span className="text-slate-400">-</span>
                              )}
                            </td>

                            <td className="p-2.5 text-center font-mono font-black bg-emerald-50 whitespace-nowrap">
                              <div className="text-[10px] text-slate-600 font-bold bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200 mb-1 inline-block">
                                {item.kodeDof || item.kodeMr || kodeMr || 'PSP/MR/2026'}
                              </div>
                              <div>
                                <span className={`px-2 py-1 rounded text-xs inline-block ${
                                  netPr === 0
                                    ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                    : netPr < safeQor
                                    ? 'bg-blue-100 text-blue-900 border border-blue-300'
                                    : 'bg-emerald-200 text-emerald-950 border border-emerald-400 font-black'
                                }`}>
                                  Qty: {netPr} {item.uom}
                                </span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Pedoman Rekomendasi Pengadaan (Bentuk Suggestion) */}
              <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 shadow-2xs space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-emerald-900 border-b border-emerald-200 pb-2">
                  <CheckCircle2 size={16} className="text-emerald-600" />
                  <span className="tracking-wide">SUGGESTION:</span>
                </div>
                <div className="space-y-2 text-xs text-slate-700 leading-relaxed font-sans">
                  <div className="flex items-start gap-2">
                    <span className="font-mono font-bold text-emerald-800 shrink-0">1.</span>
                    <div>
                      <strong className="text-slate-900">Pemanfaatan QOH Gudang:</strong> Bila terdapat QOH disarankan memanfaatkan QOH yang ada.
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="font-mono font-bold text-blue-800 shrink-0">2.</span>
                    <div className="space-y-1.5 flex-1">
                      <strong className="text-slate-900">PR / PO Berjalan:</strong>
                      <ul className="pl-2 space-y-1 text-slate-700 font-mono text-[11px] leading-relaxed">
                        <li className="flex items-start gap-1.5">
                          <span className="text-slate-800 font-bold shrink-0">•</span>
                          <span>BILA TERDAPAT PR BERJALAN/PO BERJALAN AGAR DAPAT DIKONFIRMASI TERLEBIH DAHULU KE REQUESTER APAKAH PR/PO BERJALAN TERSEBUT SUDAH MEMENUHI KEBUTUHAN. QUANTITY PR MENYESUAIKAN SISA KEKURANGAN.</span>
                        </li>
                        <li className="flex items-start gap-1.5">
                          <span className="text-slate-800 font-bold shrink-0">•</span>
                          <span>BILA HASIL KONFIRMASI TETAP MEMAKAI PR/PO BERJALAN AGAR DAPAT DIKONFIRMASI KE DEPARTEMEN PENGADAAN BARANG APAKAH PR/PO BERJALAN TSB MASIH VALID.</span>
                        </li>
                        <li className="flex items-start gap-1.5">
                          <span className="text-slate-800 font-bold shrink-0">•</span>
                          <span>BILA HASIL KONFIRMASI TETAP DILANJUTKAN MAKA PENERBITAN PR SESUAI DENGAN QOR YG DIMINTA.</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Document Bottom Action Bar */}
            <div className="bg-slate-100 px-6 py-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs font-mono text-slate-600">
                Dokumen resmi transmittal siap diekspor dan dicetak untuk pengajuan Purchase Requisition.
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowFinalResultModal(false)}
                  className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-200 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Kembali ke Kertas Kerja
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold font-mono cursor-pointer flex items-center gap-1.5 shadow-md transition-all active:scale-95"
                >
                  <Download size={15} />
                  <span>Download Dokumen PDF</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
