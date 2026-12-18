/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo, lazy, Suspense, useRef } from 'react';
import { i18n } from './locales';
import { UserPersona, Language, Material, DuplicatePair, PurchaseRequisition, AuditLog, InventoryMetrics } from './types';
import { computeMetrics } from './mockData';
import { INITIAL_PR_IDENTIFICATION_RECORDS, PRIdentificationRecord } from './data/procurementRecords';
import type { SapDatasetsState } from './components/SapDataUpdateModal';

// Lightweight MetricCards remains synchronous for fast initial paint
import { MetricCards } from './components/MetricCards';

// Lazy loaded heavy tab components and modals for ultra-fast startup and memory efficiency
const DashboardOverview = lazy(() => import('./components/DashboardOverview').then(m => ({ default: m.DashboardOverview })));
const InventoryVisibility = lazy(() => import('./components/InventoryVisibility').then(m => ({ default: m.InventoryVisibility })));
const Deduplication = lazy(() => import('./components/Deduplication').then(m => ({ default: m.Deduplication })));
const DeadstockControl = lazy(() => import('./components/DeadstockControl').then(m => ({ default: m.DeadstockControl })));
const PRIdentificationView = lazy(() => import('./components/PRIdentificationView').then(m => ({ default: m.PRIdentificationView })));
const ProcurementIntelligence = lazy(() => import('./components/ProcurementIntelligence').then(m => ({ default: m.ProcurementIntelligence })));
const BelsungMonitoring = lazy(() => import('./components/BelsungMonitoring').then(m => ({ default: m.BelsungMonitoring })));

const TotalInventoryBreakdownModal = lazy(() => import('./components/TotalInventoryBreakdownModal').then(m => ({ default: m.TotalInventoryBreakdownModal })));
const GoogleDriveConnectorModal = lazy(() => import('./components/GoogleDriveConnectorModal').then(m => ({ default: m.GoogleDriveConnectorModal })));
const UploadDatabaseModal = lazy(() => import('./components/UploadDatabaseModal').then(m => ({ default: m.UploadDatabaseModal })));
const StorageManagerModal = lazy(() => import('./components/StorageManagerModal').then(m => ({ default: m.StorageManagerModal })));

// Lucide icons
import {
  LayoutDashboard,
  Eye,
  Scan,
  Coins,
  FileCheck,
  SearchCheck,
  FileSpreadsheet,
  ClipboardList,
  Globe,
  Bell,
  Search,
  User,
  ShieldAlert,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Table,
  HardDrive,
  Upload,
  X,
  Zap,
} from 'lucide-react';

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [activePersona, setActivePersona] = useState<UserPersona>('Material Master Team');
  const [globalSearch, setGlobalSearch] = useState<string>('');
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const userName = "Ing. Candra F."; // Dynamic user reference

  // Live collections from DB
  const [materials, setMaterials] = useState<Material[]>([]);
  const [duplicates, setDuplicates] = useState<DuplicatePair[]>([]);
  const [prs, setPrs] = useState<PurchaseRequisition[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  // Shared PR records between Transmittal (kertas kerja yang diisi user) and PR Identification (surat dari transmittal)
  // Sesuai permintaan user: "coba ini kosong dulu sebelum user memasukkan matcode"
  // Default selalu dimulai dari array kosong ([]) agar kertas kerja transmittal benar-benar kosong saat dibuka
  const [prRecords, setPrRecords] = useState<PRIdentificationRecord[]>([]);
  const [sapDatasets, setSapDatasets] = useState<SapDatasetsState>({
    mb52: [],
    me54: [],
    me2n: [],
    mb25: [],
  });

  const saveTimeoutRef = useRef<any>(null);
  const handleUpdatePrRecords = (nextRecords: PRIdentificationRecord[]) => {
    setPrRecords(nextRecords);
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    if (nextRecords.length === 0) {
      try {
        localStorage.removeItem('mro_transmittal_user_records_v1');
      } catch (_) {}
      return;
    }
    saveTimeoutRef.current = setTimeout(() => {
      try {
        // Strip oversized or redundant nested structures to save browser storage
        const leanRecords = nextRecords.map(r => ({
          id: r.id,
          noMr: r.noMr,
          kodeMr: r.kodeMr,
          noSurat: r.noSurat,
          noDof: r.noDof,
          kodeDof: r.kodeDof,
          tanggalSurat: r.tanggalSurat,
          tanggalDisposisi: r.tanggalDisposisi,
          requestor: r.requestor,
          itemNo: r.itemNo,
          stockType: r.stockType,
          matcode: r.matcode,
          desc: r.desc,
          equipment: r.equipment,
          plant: r.plant,
          abc: r.abc,
          qor: r.qor,
          uom: r.uom,
          noOrder: r.noOrder,
          agreement: r.agreement,
          qoh: r.qoh,
          noPr: r.noPr,
          qtyPr: r.qtyPr,
          noPo: r.noPo,
          qtyPo: r.qtyPo,
          noReservasi: r.noReservasi || '',
          prPoJalan: r.prPoJalan,
          tglButuh: r.tglButuh,
          revisi: r.revisi,
          mrpType: r.mrpType,
          hasilIdentifikasi: r.hasilIdentifikasi,
        }));
        localStorage.setItem('mro_transmittal_user_records_v1', JSON.stringify(leanRecords));
      } catch (e: any) {
        console.warn('Storage limit reached or failed to save transmittal records', e);
        // Automatic cleanup of legacy/temporary storage if quota hit
        try {
          const obsoleteKeys = ['mro_temp_cache', 'temp_preview', 'draft_upload_cache', 'tmp_pdf_blob'];
          obsoleteKeys.forEach(k => localStorage.removeItem(k));
        } catch (_) {}
      }
    }, 300);
  };

  const [selectedPRMatcode, setSelectedPRMatcode] = useState<string>('');

  // Modals and Alerts
  const [showNotifications, setShowNotifications] = useState(false);
  const [showGoogleDriveModal, setShowGoogleDriveModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showTotalBreakdownModal, setShowTotalBreakdownModal] = useState(false);
  const [showStorageModal, setShowStorageModal] = useState(false);
  const [breakdownInitialType, setBreakdownInitialType] = useState<string>('ALL');

  // Sync data from Express API
  const fetchAllData = async () => {
    try {
      const [resMat, resDup, resPr, resAud, resSap] = await Promise.all([
        fetch('/api/materials').then(r => r.ok ? r.json() : null).catch(() => null),
        fetch('/api/duplicates').then(r => r.ok ? r.json() : null).catch(() => null),
        fetch('/api/prs').then(r => r.ok ? r.json() : null).catch(() => null),
        fetch('/api/audit-logs').then(r => r.ok ? r.json() : null).catch(() => null),
        fetch('/api/sap-datasets').then(r => r.ok ? r.json() : null).catch(() => null),
      ]);

      if (Array.isArray(resMat)) setMaterials(resMat);
      if (Array.isArray(resDup)) setDuplicates(resDup);
      if (Array.isArray(resPr)) setPrs(resPr);
      if (Array.isArray(resAud)) setAuditLogs(resAud);
      if (resSap && typeof resSap === 'object') {
        setSapDatasets({
          mb52: Array.isArray(resSap.mb52) ? resSap.mb52 : [],
          me54: Array.isArray(resSap.me54) ? resSap.me54 : [],
          me2n: Array.isArray(resSap.me2n) ? resSap.me2n : [],
          mb25: Array.isArray(resSap.mb25) ? resSap.mb25 : [],
          updatedAt: resSap.updatedAt,
        });
      }
    } catch (err) {
      console.error('Failed to parse API backend payloads on startup:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Purge any obsolete storage keys on startup to ensure lean storage and empty starting state
    try {
      const obsoleteKeys = ['mro_temp_cache', 'temp_preview', 'draft_upload_cache', 'mro_transmittal_user_records_v1'];
      obsoleteKeys.forEach(k => localStorage.removeItem(k));
    } catch (_) {}

    fetchAllData();
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  // Compute live responsive metrics to propagate to KPI widgets (memoized to avoid expensive recalcs)
  const currentMetrics = useMemo(() => computeMetrics(materials, duplicates), [materials, duplicates]);

  const t = i18n[lang];

  const tabs = [
    { id: 'dashboard', label: t.navDashboard, icon: LayoutDashboard },
    { id: 'visibility', label: t.navVisibility, icon: Eye },
    { id: 'duplicates', label: t.navDuplicates, icon: Scan },
    { id: 'deadstock', label: t.navDeadstock, icon: Coins },
    { id: 'pr-identification', label: t.navPRIdentification || 'Identifikasi Permintaan PR', icon: SearchCheck },
    { id: 'procurement', label: t.navProcurement || 'Transmittal Permintaan PR', icon: FileSpreadsheet },
    { id: 'belsung', label: t.navBelsung || 'Monitoring Belsung', icon: ClipboardList },
  ];

  const personas: UserPersona[] = [
    'Material Master Team',
    'Inventory Controller',
    'Warehouse Manager',
    'Procurement Officer',
    'Maintenance Planner',
    'Management',
  ];

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 flex font-sans antialiased overflow-x-hidden selection:bg-blue-500/10 selection:text-slate-900">
      
      {/* LEFT NAVIGATION DRAWER RAILS (DESKTOP) */}
      <aside
        className={`bg-white border-r border-slate-200 flex flex-col justify-between shrink-0 transition-all duration-300 ease-in-out hidden md:flex ${
          isSidebarOpen ? 'w-64 opacity-100' : 'w-0 border-r-0 opacity-0 overflow-hidden pointer-events-none'
        }`}
      >
        <div className="w-64 p-5 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-xl">🏭</span>
              <div>
                <h1 className="text-xs font-black text-slate-800 tracking-wider leading-none uppercase">
                  {t.title}
                </h1>
                <p className="text-[9px] text-slate-500 font-mono mt-1">
                  {t.subtitle}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsSidebarOpen(false)}
              className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer transition-colors"
              title={lang === 'id' ? 'Tutup Menu' : 'Collapse Menu'}
            >
              <PanelLeftClose size={15} />
            </button>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] text-slate-400 font-mono uppercase tracking-widest pl-3 block mb-2">Modules</span>
            <nav className="space-y-1">
              {tabs.map((tab) => {
                const isAct = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 cursor-pointer transition-all border ${
                      isAct
                        ? 'bg-blue-50 text-blue-700 border-blue-100/60 shadow-sm'
                        : 'text-slate-600 hover:bg-slate-50 border-transparent hover:text-slate-900'
                    }`}
                  >
                    <tab.icon size={15} />
                    {tab.label}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="w-64 p-4 border-t border-slate-200 bg-slate-50/50 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-xs font-mono">
            CF
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-800 truncate">{userName}</p>
            <p className="text-[10px] text-slate-500 font-mono truncate">{activePersona}</p>
          </div>
        </div>
      </aside>

      {/* MOBILE NAVIGATION DRAWER OVERLAY */}
      {isSidebarOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex"
          onClick={() => setIsSidebarOpen(false)}
        >
          <div
            className="w-72 bg-white h-full shadow-2xl flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-xl">🏭</span>
                  <div>
                    <h1 className="text-xs font-black text-slate-800 tracking-wider leading-none uppercase">
                      {t.title}
                    </h1>
                    <p className="text-[9px] text-slate-500 font-mono mt-1">
                      {t.subtitle}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSidebarOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
                  title="Tutup Menu"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-1">
                <span className="text-[10px] text-slate-400 font-mono uppercase tracking-widest pl-3 block mb-2">Modules</span>
                <nav className="space-y-1">
                  {tabs.map((tab) => {
                    const isAct = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => {
                          setActiveTab(tab.id);
                          setIsSidebarOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-2.5 cursor-pointer transition-all border ${
                          isAct
                            ? 'bg-blue-50 text-blue-700 border-blue-100/60 shadow-sm'
                            : 'text-slate-600 hover:bg-slate-50 border-transparent hover:text-slate-900'
                        }`}
                      >
                        <tab.icon size={15} />
                        {tab.label}
                      </button>
                    );
                  })}
                </nav>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50/50 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-xs font-mono">
                CF
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-800 truncate">{userName}</p>
                <p className="text-[10px] text-slate-500 font-mono truncate">{activePersona}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CORE DISPLAY WORKSPACE CONTAINER */}
      <main className="flex-1 flex flex-col min-w-0">
        
        {/* TOP COMMAND BAR */}
        <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex justify-between items-center shrink-0 z-30">
          <div className="flex items-center gap-3">
            {!isSidebarOpen && (
              <button
                type="button"
                onClick={() => setIsSidebarOpen(true)}
                className="p-1.5 text-slate-600 hover:text-blue-700 bg-slate-50 hover:bg-blue-50 rounded-lg border border-slate-200 hover:border-blue-200 cursor-pointer flex items-center gap-1.5 text-xs font-semibold transition-all shadow-2xs"
                title={lang === 'id' ? 'Buka Menu / Fitur' : 'Open Menu'}
              >
                <PanelLeftOpen size={16} className="text-blue-600" />
                <span className="hidden md:inline font-mono text-[11px] font-bold">MENU</span>
              </button>
            )}
            <div className="relative w-full hidden sm:block w-72">
              <span className="absolute left-2.5 top-2 text-slate-400">
                <Search size={14} />
              </span>
              <input
                type="text"
                placeholder={t.searchPlaceholder}
                value={globalSearch}
                onChange={(e) => {
                  setGlobalSearch(e.target.value);
                  if (activeTab !== 'visibility') setActiveTab('visibility');
                }}
                className="w-full bg-slate-50 text-[11px] text-slate-800 pl-8 pr-7 py-1.5 rounded-md border border-slate-200 focus:border-blue-500 focus:bg-white focus:outline-none transition-all placeholder:text-slate-400 font-sans"
                onFocus={() => {
                  // Switch to search view naturally if they type
                  if (activeTab !== 'visibility') setActiveTab('visibility');
                }}
              />
              {globalSearch && (
                <button
                  type="button"
                  onClick={() => setGlobalSearch('')}
                  className="absolute right-2 top-2 p-0.5 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
                  title="Clear search"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          {/* RIGHT SIDE WORKSPACE BAR OPTIONS */}
          <div className="flex items-center gap-4 text-xs font-sans">
            
            {/* PERSONA RBAC SELECT BAR */}
            <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-md border border-slate-200">
              <span className="text-[11px] text-slate-500 font-mono hidden lg:inline">{t.personaLabel}:</span>
              <select
                value={activePersona}
                onChange={(e) => {
                  const val = e.target.value as UserPersona;
                  setActivePersona(val);
                  // Push logging
                  fetch('/api/audit-logs', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      user: userName,
                      persona: val,
                      action: 'ROLE_CLEARANCE_PIVOTED',
                      module: 'Governance',
                      details: `Pivoted workspace credentials view clearance context to ${val}.`,
                      status: 'SUCCESS'
                    })
                  }).then(() => fetchAllData());
                }}
                className="bg-transparent border-none text-slate-800 font-semibold text-[11px] focus:outline-none"
              >
                {personas.map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            {/* SYSTEM STORAGE EFFICIENCY INDICATOR & OPTIMIZER */}
            <button
              onClick={() => setShowStorageModal(true)}
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-250 rounded-md text-[11px] font-bold shadow-2xs cursor-pointer transition-all active:scale-95"
              title={lang === 'id' ? 'Pusat Efisiensi Penyimpanan & Memori (Kompresi 95%)' : 'Storage & Memory Efficiency (95% Compression)'}
            >
              <Zap size={13} className="text-emerald-600" />
              <span>{lang === 'id' ? 'Sistem Ringan' : 'Lean System'}</span>
            </button>

            {/* SINGLE UPLOAD DATA TRIGGER ICON */}
            <button
              id="btn-upload-data"
              onClick={() => setShowUploadModal(true)}
              className="p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md font-semibold flex items-center justify-center shadow-2xs cursor-pointer transition-all hover:scale-105 active:scale-95"
              title={t.importData || "Upload Database / Import Data"}
              aria-label="Upload Data"
            >
              <Upload size={14} />
            </button>

            {/* BILINGUAL LANGUAGE SWITCHER */}
            <div className="flex bg-slate-50 rounded-md border border-slate-200 overflow-hidden">
              <button
                onClick={() => setLang('en')}
                className={`px-2 py-1 text-[10px] font-mono font-bold cursor-pointer transition-colors ${
                  lang === 'en' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                EN
              </button>
              <button
                onClick={() => setLang('id')}
                className={`px-2 py-1 text-[10px] font-mono font-bold cursor-pointer transition-colors ${
                  lang === 'id' ? 'bg-blue-600 text-white' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                ID
              </button>
            </div>

            {/* MRO ALERTS BELL */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-1.5 rounded-md border border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900 cursor-pointer transition-colors"
              >
                <Bell size={14} />
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-slate-200 bg-white p-4 shadow-xl z-50 text-xs text-slate-800">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-2 mb-2">
                    <span className="font-bold text-slate-800">{t.notifications}</span>
                    <button onClick={() => setShowNotifications(false)} className="text-slate-400 hover:text-slate-650">✕</button>
                  </div>
                  <div className="space-y-2">
                    <div className="p-2 rounded bg-amber-50 border border-amber-100 text-zinc-700">
                      <p className="font-semibold text-amber-800">Deduplication Flag</p>
                      <p className="text-[10px] text-zinc-500 mt-0.5">3 active catalog duplicate anomalies detected on SAP MM.</p>
                    </div>
                    <div className="p-2 rounded bg-rose-50 border border-rose-100 text-zinc-700">
                      <p className="font-semibold text-rose-800">Critical Obsolete alert</p>
                      <p className="text-[10px] text-zinc-500 mt-0.5">Rp 56,000 boiler tube bundle classified obsolete due to preheater decommissioning.</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* USER PORTRAIT */}
            <div className="flex items-center gap-2 border-l border-slate-200 pl-4">
              <div className="w-7 h-7 rounded-full bg-blue-100 border border-blue-200 flex items-center justify-center text-xs text-blue-700 font-bold">
                CF
              </div>
              <div className="hidden lg:block text-left leading-none">
                <span className="text-[11px] font-bold text-slate-800 block">{userName}</span>
                <span className="text-[9px] text-slate-550 font-mono">Principal SCM</span>
              </div>
            </div>

            {/* OPSI UNTUK MENUTUP DAN MEMBUKA BAGIAN MENU/FITUR (KANAN ATAS) */}
            <div className="flex items-center border-l border-slate-200 pl-3">
              <button
                id="btn-toggle-menu-top-right"
                type="button"
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 border transition-all cursor-pointer shadow-2xs ${
                  isSidebarOpen
                    ? 'bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-300 hover:border-slate-400'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 shadow-md ring-2 ring-emerald-500/20'
                }`}
                title={
                  isSidebarOpen
                    ? (lang === 'id' ? 'Tutup Menu Navigasi & Fitur' : 'Close / Collapse Menu')
                    : (lang === 'id' ? 'Buka Menu Navigasi & Fitur' : 'Open / Expand Menu')
                }
                aria-label="Toggle Menu dan Fitur"
              >
                {isSidebarOpen ? (
                  <>
                    <PanelLeftClose size={15} className="text-slate-600" />
                    <span className="hidden sm:inline font-medium">
                      {lang === 'id' ? 'Tutup Menu' : 'Hide Menu'}
                    </span>
                  </>
                ) : (
                  <>
                    <PanelLeftOpen size={15} className="text-white" />
                    <span className="font-bold">
                      {lang === 'id' ? 'Buka Menu' : 'Open Menu'}
                    </span>
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse hidden sm:inline-block" />
                  </>
                )}
              </button>
            </div>

          </div>
        </header>

        {/* WORKSPACE CONTENT AREA */}
        <div className="flex-1 p-6 space-y-6 overflow-y-auto">
          
          {/* Active Workscreen routing */}
          {loading ? (
            <div className="h-64 flex flex-col items-center justify-center font-mono text-xs text-slate-500 gap-2">
              <RefreshCw className="animate-spin text-blue-500" />
              <span>{t.loading}</span>
            </div>
          ) : (
            <Suspense
              fallback={
                <div className="h-64 flex flex-col items-center justify-center font-mono text-xs text-slate-400 gap-2">
                  <RefreshCw className="animate-spin text-emerald-500" size={20} />
                  <span>Memuat modul...</span>
                </div>
              }
            >
              <div className="transition-all duration-200">
                {activeTab === 'dashboard' && (
                  <div className="space-y-6">
                    {/* Top Line KPI Metrics Row (Dashboard Only) */}
                    <MetricCards
                      metrics={currentMetrics}
                      materials={materials}
                      lang={lang}
                      onOpenTotalInventoryBreakdown={(type) => {
                        setBreakdownInitialType(type || 'ALL');
                        setShowTotalBreakdownModal(true);
                      }}
                    />
                    <DashboardOverview
                      materials={materials}
                      duplicates={duplicates}
                      lang={lang}
                      onNavigate={(tab) => setActiveTab(tab)}
                      onOpenTotalInventoryBreakdown={(type) => {
                        setBreakdownInitialType(type || 'ALL');
                        setShowTotalBreakdownModal(true);
                      }}
                    />
                  </div>
                )}
                {activeTab === 'visibility' && (
                  <InventoryVisibility
                    materials={materials}
                    lang={lang}
                    searchQuery={globalSearch}
                    onSearchQueryChange={setGlobalSearch}
                    onOpenGoogleDrive={() => setShowGoogleDriveModal(true)}
                    onOpenUploadDatabase={() => setShowUploadModal(true)}
                    onRefresh={fetchAllData}
                    activePersona={activePersona}
                    userName={userName}
                  />
                )}
                {activeTab === 'duplicates' && (
                  <Deduplication
                    duplicates={duplicates}
                    lang={lang}
                    activePersona={activePersona}
                    userName={userName}
                    onRefresh={fetchAllData}
                  />
                )}
                {activeTab === 'deadstock' && (
                  <DeadstockControl
                    materials={materials}
                    lang={lang}
                    activePersona={activePersona}
                    userName={userName}
                    onActionLogged={() => fetchAllData()}
                  />
                )}
                {activeTab === 'pr-identification' && (
                  <PRIdentificationView
                    materials={materials}
                    lang={lang}
                    activePersona={activePersona}
                    userName={userName}
                    records={prRecords}
                    onUpdateRecords={handleUpdatePrRecords}
                    initialSelectedMatcode={selectedPRMatcode}
                    onNavigateToTransmittal={(matcode) => {
                      if (matcode) setSelectedPRMatcode(matcode);
                      setActiveTab('procurement');
                    }}
                    onOpenUploadDatabase={() => setShowUploadModal(true)}
                    sapDatasets={sapDatasets}
                    onUpdateSapDatasets={setSapDatasets}
                  />
                )}
                {activeTab === 'procurement' && (
                  <ProcurementIntelligence
                    prs={prs}
                    materials={materials}
                    lang={lang}
                    activePersona={activePersona}
                    userName={userName}
                    records={prRecords}
                    onUpdateRecords={handleUpdatePrRecords}
                    onRefresh={fetchAllData}
                    onOpenUploadDatabase={() => setShowUploadModal(true)}
                    onNavigateToPRIdentification={(matcode) => {
                      if (matcode) setSelectedPRMatcode(matcode);
                      setActiveTab('pr-identification');
                    }}
                    sapDatasets={sapDatasets}
                    onUpdateSapDatasets={setSapDatasets}
                  />
                )}
                {activeTab === 'belsung' && (
                  <BelsungMonitoring
                    lang={lang}
                    activePersona={activePersona}
                    userName={userName}
                    materials={materials}
                    prRecords={prRecords}
                    onRefresh={fetchAllData}
                  />
                )}
              </div>
            </Suspense>
          )}

        </div>
      </main>

      {/* TOTAL INVENTORY BREAKDOWN MODAL (MATERIAL TYPE & MONTHLY ANALYSIS) */}
      {showTotalBreakdownModal && (
        <Suspense fallback={null}>
          <TotalInventoryBreakdownModal
            isOpen={showTotalBreakdownModal}
            onClose={() => setShowTotalBreakdownModal(false)}
            materials={materials}
            lang={lang}
            initialType={breakdownInitialType}
          />
        </Suspense>
      )}

      {/* GOOGLE DRIVE INTEGRATION & CONNECTOR MODAL */}
      {showGoogleDriveModal && (
        <Suspense fallback={null}>
          <GoogleDriveConnectorModal
            isOpen={showGoogleDriveModal}
            onClose={() => setShowGoogleDriveModal(false)}
            lang={lang}
            materials={materials}
          />
        </Suspense>
      )}

      {/* UPLOAD DATABASE / SPREADSHEET IMPORT MODAL */}
      {showUploadModal && (
        <Suspense fallback={null}>
          <UploadDatabaseModal
            isOpen={showUploadModal}
            onClose={() => setShowUploadModal(false)}
            lang={lang}
            activePersona={activePersona}
            userName={userName}
            onUploadSuccess={() => fetchAllData()}
          />
        </Suspense>
      )}

      {/* STORAGE & SYSTEM EFFICIENCY MODAL */}
      {showStorageModal && (
        <Suspense fallback={null}>
          <StorageManagerModal
            isOpen={showStorageModal}
            onClose={() => setShowStorageModal(false)}
            lang={lang}
            onMemoryCleaned={() => fetchAllData()}
          />
        </Suspense>
      )}

    </div>
  );
}
