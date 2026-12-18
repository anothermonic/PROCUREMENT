/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo } from 'react';
import { i18n } from '../locales';
import { InventoryMetrics, Language, Material } from '../types';
import { TrendingDown, ShieldAlert, Award, RefreshCw, Zap, Layers, ExternalLink, Activity, Filter, CheckCircle2, Calendar } from 'lucide-react';
import {
  SAP_OFFICIAL_MATERIAL_TYPES,
  SAP_TOTAL_INVENTORY_SUMMARY,
  SAP_MOVEMENT_CLASSIFICATIONS,
  SAP_SERVICE_LEVEL_ABC_DATA,
  SAP_SERVICE_LEVEL_TOTAL,
  FAST_MOVING_AVAILABILITY_DATA,
  LATEST_FAST_MOVING_AVAILABILITY,
  SAVINGS_COMBINED_TOTAL,
  SAVINGS_SUMMARY_2025,
  SAVINGS_SUMMARY_2024,
  SapMovementClassItem,
  SapServiceLevelItem,
  formatRupiah,
} from '../utils/inventoryAnalytics';
import { ServiceLevelBreakdownModal } from './ServiceLevelBreakdownModal';
import { FastMovingAvailabilityModal } from './FastMovingAvailabilityModal';
import { SavingsBreakdownModal } from './SavingsBreakdownModal';

interface MetricCardsProps {
  metrics: InventoryMetrics;
  materials?: Material[];
  lang: Language;
  onOpenTotalInventoryBreakdown?: (initialType?: string) => void;
}

export function MetricCards({
  metrics,
  lang,
  onOpenTotalInventoryBreakdown,
}: MetricCardsProps) {
  const t = i18n[lang];
  const [selectedCardType, setSelectedCardType] = useState<string>('ALL');
  const [selectedMovementClass, setSelectedMovementClass] = useState<string>('C');
  const [selectedSavingsYear, setSelectedSavingsYear] = useState<'ALL' | '2025' | '2024'>('ALL');
  const [selectedServiceLevel, setSelectedServiceLevel] = useState<string>('TOTAL');
  const [selectedFastMovingDate, setSelectedFastMovingDate] = useState<string>('24-Aug-2026');
  const [isServiceLevelModalOpen, setIsServiceLevelModalOpen] = useState<boolean>(false);
  const [isFastMovingModalOpen, setIsFastMovingModalOpen] = useState<boolean>(false);
  const [isSavingsModalOpen, setIsSavingsModalOpen] = useState<boolean>(false);

  // Dynamic Total Inventory calculation from official SAP material types (excluding Finished Product)
  const { displayTotalVal, displaySub, activeTypeName } = useMemo(() => {
    if (selectedCardType === 'ALL') {
      return {
        displayTotalVal: formatRupiah(SAP_TOTAL_INVENTORY_SUMMARY.stockEnding, true),
        displaySub: lang === 'id'
          ? 'Total 4 Tipe Material (Ekskl. ZFP)'
          : 'Total 4 Material Types (Excl. ZFP)',
        activeTypeName: lang === 'id' ? 'Semua Tipe' : 'All Types',
      };
    }
    const matched = SAP_OFFICIAL_MATERIAL_TYPES.find(
      (t) => t.code === selectedCardType || t.fullName === selectedCardType
    );
    if (matched) {
      return {
        displayTotalVal: formatRupiah(matched.stockEnding, true),
        displaySub: `${matched.sharePercentage.toFixed(1)}% ${lang === 'id' ? 'dari total aset stok' : 'of total plant stock'}`,
        activeTypeName: matched.code,
      };
    }
    return {
      displayTotalVal: formatRupiah(SAP_TOTAL_INVENTORY_SUMMARY.stockEnding, true),
      displaySub: 'Total 4 Material Types',
      activeTypeName: selectedCardType,
    };
  }, [selectedCardType, lang]);

  // Dynamic Non Moving / Movement Classification (A, B, C, D, E, X) calculation
  const movementInfo = useMemo(() => {
    const matched = SAP_MOVEMENT_CLASSIFICATIONS.find((m) => m.code === selectedMovementClass);
    if (matched) {
      return {
        code: matched.code,
        label: matched.label,
        name: matched.name,
        displayVal: formatRupiah(matched.value, true),
        subText: `${matched.percentage.toFixed(1)}% dari total inventaris`,
        detailDesc: matched.description,
      };
    }
    // Fallback if 'ALL' or other
    const totalVal = SAP_MOVEMENT_CLASSIFICATIONS.reduce((sum, item) => sum + item.value, 0);
    return {
      code: 'ALL',
      label: 'Semua Kategori (A-X)',
      name: 'Semua Status Mutasi',
      displayVal: formatRupiah(totalVal, true),
      subText: '100% dari total inventaris',
      detailDesc: 'Total mutasi stok pergerakan A-X',
    };
  }, [selectedMovementClass]);

  // Dynamic Service Level (A, B, C, D, E, TOTAL) calculation from reservation fulfillment data
  const serviceLevelInfo = useMemo(() => {
    if (selectedServiceLevel === 'TOTAL') {
      return {
        code: 'TOTAL',
        label: 'TOTAL',
        name: 'Total SLA',
        percentageStr: `${SAP_SERVICE_LEVEL_TOTAL.serviceLevel.toFixed(2).replace('.', ',')}%`,
        subText: `${SAP_SERVICE_LEVEL_TOTAL.tersedia100.toLocaleString('id-ID')} / ${SAP_SERVICE_LEVEL_TOTAL.itemReservasi.toLocaleString('id-ID')} item reservasi`,
        slaStatus: 'Target: 90.0%',
      };
    }
    const matched = SAP_SERVICE_LEVEL_ABC_DATA.find((s) => s.code === selectedServiceLevel);
    if (matched) {
      return {
        code: matched.code,
        label: matched.indicator,
        name: matched.name,
        percentageStr: `${matched.serviceLevel.toFixed(2).replace('.', ',')}%`,
        subText: `${matched.tersedia100.toLocaleString('id-ID')} / ${matched.itemReservasi.toLocaleString('id-ID')} item (100% full)`,
        slaStatus: `Tidak tersedia: ${matched.tidakTersedia} item`,
      };
    }
    return {
      code: 'TOTAL',
      label: 'TOTAL',
      name: 'Total SLA',
      percentageStr: `${SAP_SERVICE_LEVEL_TOTAL.serviceLevel.toFixed(2).replace('.', ',')}%`,
      subText: `${SAP_SERVICE_LEVEL_TOTAL.tersedia100.toLocaleString('id-ID')} / ${SAP_SERVICE_LEVEL_TOTAL.itemReservasi.toLocaleString('id-ID')} item reservasi`,
      slaStatus: 'Target: 90.0%',
    };
  }, [selectedServiceLevel]);

  // Dynamic Identified Savings Pool calculation (Combined 2024 + 2025, 2025, or 2024)
  const savingsInfo = useMemo(() => {
    if (selectedSavingsYear === '2025') {
      return {
        year: '2025',
        label: 'Tahun 2025',
        displayVal: formatRupiah(SAVINGS_SUMMARY_2025.totalPotensiPenghematan, true),
        fullValStr: `Rp ${SAVINGS_SUMMARY_2025.totalPotensiPenghematan.toLocaleString('id-ID')}`,
        subText: `${SAVINGS_SUMMARY_2025.totalTidakTerbitPR} Item Tidak Terbit PR (Target CRP Rp 1,5 M)`,
        tagText: 'Target CRP 255.9%',
      };
    }
    if (selectedSavingsYear === '2024') {
      return {
        year: '2024',
        label: 'Tahun 2024',
        displayVal: formatRupiah(SAVINGS_SUMMARY_2024.totalPotensiPenghematan, true),
        fullValStr: `Rp ${SAVINGS_SUMMARY_2024.totalPotensiPenghematan.toLocaleString('id-ID')}`,
        subText: `${SAVINGS_SUMMARY_2024.totalTidakTerbitPR} Item Tidak Terbit PR (1.174 PR)`,
        tagText: '75 PR Dibatalkan',
      };
    }
    // Default: Total 2024 + 2025
    return {
      year: 'ALL',
      label: 'Total 2024 + 2025',
      displayVal: formatRupiah(SAVINGS_COMBINED_TOTAL.totalPotensiPenghematan, true),
      fullValStr: `Rp ${SAVINGS_COMBINED_TOTAL.totalPotensiPenghematan.toLocaleString('id-ID')}`,
      subText: `Total 2024 + 2025 (${SAVINGS_COMBINED_TOTAL.totalTidakTerbitPR} Item Tidak Terbit PR)`,
      tagText: '2024 + 2025 Total',
    };
  }, [selectedSavingsYear]);

  // Dynamic Fast Moving Availability calculation from official SAP spreadsheet snapshots
  const fastMovingInfo = useMemo(() => {
    const matched = FAST_MOVING_AVAILABILITY_DATA.find((s) => s.date === selectedFastMovingDate) || LATEST_FAST_MOVING_AVAILABILITY;
    return {
      date: matched.date,
      percentageStr: `${matched.persenTersedia.toFixed(2).replace('.', ',')}%`,
      tersedia: matched.tersedia,
      totalSku: matched.totalSku,
      tidakTersedia: matched.tidakTersedia,
      subText: `${matched.tersedia.toLocaleString('id-ID')} / ${matched.totalSku.toLocaleString('id-ID')} SKU (${matched.persenTidakTersedia.toFixed(2).replace('.', ',')}% Out)`,
      status: matched.status,
    };
  }, [selectedFastMovingDate]);

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        
        {/* CARD 1: TOTAL INVENTORY (WITH MATERIAL TYPE DROPDOWN & DRILL-DOWN) */}
        <div
          id="kpi-card-total-inventory"
          onClick={() => onOpenTotalInventoryBreakdown?.(selectedCardType)}
          className="p-3.5 rounded-xl border border-blue-200 bg-linear-to-b from-blue-50/50 via-white to-white flex flex-col justify-between h-34 hover:border-blue-400 hover:shadow-md transition-all duration-200 shadow-2xs group relative cursor-pointer"
          title={lang === 'id' ? 'Klik untuk melihat rincian per tipe dan per bulan' : 'Click to view breakdown per type and per month'}
        >
          <div className="flex justify-between items-start gap-1">
            {/* MATERIAL TYPE DROPDOWN */}
            <div
              className="flex items-center gap-1 bg-white border border-slate-200 hover:border-blue-400 rounded-md px-1.5 py-0.5 shadow-2xs transition-colors"
              onClick={(e) => e.stopPropagation()}
            >
              <Layers size={11} className="text-blue-600 shrink-0" />
              <select
                value={selectedCardType}
                onChange={(e) => setSelectedCardType(e.target.value)}
                className="text-[10px] font-bold text-slate-700 bg-transparent border-none outline-hidden cursor-pointer max-w-[110px] truncate"
                title="Pilih Tipe Material"
              >
                <option value="ALL">
                  {lang === 'id' ? '★ Semua Tipe (Total)' : '★ All Types (Total)'}
                </option>
                {SAP_OFFICIAL_MATERIAL_TYPES.map((mt, idx) => (
                  <option key={`mt-opt-${mt.code}-${idx}`} value={mt.code}>
                    {mt.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1">
              <span className="text-[9px] font-mono font-bold text-blue-600 bg-blue-100/80 px-1.5 py-0.5 rounded opacity-80 group-hover:opacity-100 flex items-center gap-0.5">
                <span>Per Type / Mo</span>
                <ExternalLink size={9} />
              </span>
              <div className="p-1.5 rounded border text-blue-600 bg-blue-50 border-blue-100 flex items-center justify-center shrink-0">
                <RefreshCw size={13} />
              </div>
            </div>
          </div>

          <div>
            <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-tight line-clamp-1 mt-1">
              {t.kpiTotalInventory} ({activeTypeName})
            </div>
            <h3 className="text-2xl font-bold font-sans tracking-tight text-blue-950 mb-0.5">
              {displayTotalVal}
            </h3>
            <p className="text-[10px] text-blue-600 font-mono truncate group-hover:underline font-semibold">
              {displaySub}
            </p>
          </div>
        </div>

        {/* CARD 2: NON MOVING / MOVEMENT CLASSIFICATION (WITH DROPDOWN FOR A, B, C, D, E, X) */}
        <div
          id="kpi-card-1"
          className="p-3.5 rounded-xl border border-amber-200/80 bg-linear-to-b from-amber-50/40 via-white to-white flex flex-col justify-between h-34 hover:border-amber-400 hover:shadow-md transition-all duration-200 shadow-2xs group relative"
        >
          <div className="flex justify-between items-start gap-1">
            {/* MOVEMENT CLASSIFICATION DROPDOWN A, B, C, D, E, X */}
            <div
              className="flex items-center gap-1 bg-white border border-slate-200 hover:border-amber-400 rounded-md px-1.5 py-0.5 shadow-2xs transition-colors"
              onClick={(e) => e.stopPropagation()}
            >
              <Filter size={11} className="text-amber-600 shrink-0" />
              <select
                value={selectedMovementClass}
                onChange={(e) => setSelectedMovementClass(e.target.value)}
                className="text-[10px] font-bold text-slate-700 bg-transparent border-none outline-hidden cursor-pointer max-w-[110px] truncate"
                title="Pilih Klasifikasi Mutasi (A, B, C, D, E, X)"
              >
                {SAP_MOVEMENT_CLASSIFICATIONS.map((cls, idx) => (
                  <option key={`cls-opt-${cls.code}-${idx}`} value={cls.code}>
                    {cls.code} - {cls.name}
                  </option>
                ))}
                <option value="ALL">★ All (A-X Total)</option>
              </select>
            </div>

            <div className="p-1.5 rounded border text-amber-600 bg-amber-50 border-amber-100 flex items-center justify-center shrink-0">
              <ShieldAlert size={13} />
            </div>
          </div>

          <div>
            <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-tight line-clamp-1 mt-1">
              {movementInfo.name} ({movementInfo.code})
            </div>
            <h3 className="text-2xl font-bold font-sans tracking-tight text-slate-900 mb-0.5">
              {movementInfo.displayVal}
            </h3>
            <p className="text-[10px] text-amber-700 font-mono truncate font-medium" title={movementInfo.detailDesc}>
              {movementInfo.subText}
            </p>
          </div>
        </div>

        {/* CARD 3: IDENTIFIED SAVINGS POOL (POTENSI PENGHEMATAN 2024 + 2025) */}
        <div
          id="kpi-card-2"
          onClick={() => setIsSavingsModalOpen(true)}
          className="p-3.5 rounded-xl border border-emerald-200/90 bg-linear-to-b from-emerald-50/40 via-white to-white flex flex-col justify-between h-34 hover:border-emerald-400 hover:shadow-md transition-all duration-200 shadow-2xs group relative cursor-pointer"
          title={lang === 'id' ? 'Klik untuk melihat rincian tabel potensi penghematan tahun 2024 & 2025' : 'Click to view potential savings breakdown table for 2024 & 2025'}
        >
          <div className="flex justify-between items-start gap-1">
            {/* SAVINGS YEAR DROPDOWN (ALL, 2025, 2024) */}
            <div
              className="flex items-center gap-1 bg-white border border-slate-200 hover:border-emerald-400 rounded-md px-1.5 py-0.5 shadow-2xs transition-colors"
              onClick={(e) => e.stopPropagation()}
            >
              <Zap size={11} className="text-emerald-600 shrink-0" />
              <select
                value={selectedSavingsYear}
                onChange={(e) => setSelectedSavingsYear(e.target.value as 'ALL' | '2025' | '2024')}
                className="text-[10px] font-bold text-slate-700 bg-transparent border-none outline-hidden cursor-pointer max-w-[110px] truncate"
                title="Pilih Tahun Potensi Penghematan"
              >
                <option value="ALL">★ 2024 + 2025 (Total)</option>
                <option value="2025">Tahun 2025 (Rp 3,84 M)</option>
                <option value="2024">Tahun 2024 (Rp 9,08 M)</option>
              </select>
            </div>

            <div className="flex items-center gap-1">
              <span className="text-[9px] font-mono font-bold text-emerald-700 bg-emerald-100/80 px-1.5 py-0.5 rounded opacity-80 group-hover:opacity-100 flex items-center gap-0.5">
                <span>Table</span>
                <ExternalLink size={9} />
              </span>
              <div className="p-1.5 rounded border text-emerald-700 bg-emerald-50 border-emerald-100 flex items-center justify-center shrink-0">
                <Zap size={13} />
              </div>
            </div>
          </div>

          <div>
            <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-tight line-clamp-1 mt-1">
              {t.kpiPotentialSavings} ({savingsInfo.year === 'ALL' ? '24+25' : savingsInfo.year})
            </div>
            <h3 className="text-2xl font-bold font-sans tracking-tight text-emerald-950 mb-0.5" title={savingsInfo.fullValStr}>
              {savingsInfo.displayVal}
            </h3>
            <p className="text-[10px] text-emerald-700 font-mono truncate font-medium group-hover:underline" title={savingsInfo.subText}>
              {savingsInfo.subText}
            </p>
          </div>
        </div>

        {/* CARD 4: SERVICE LEVEL (WITH ABC INDICATOR DROPDOWN A, B, C, D, E, TOTAL) */}
        <div
          id="kpi-card-3"
          onClick={() => setIsServiceLevelModalOpen(true)}
          className="p-3.5 rounded-xl border border-emerald-200/80 bg-linear-to-b from-emerald-50/40 via-white to-white flex flex-col justify-between h-34 hover:border-emerald-400 hover:shadow-md transition-all duration-200 shadow-2xs group relative cursor-pointer"
          title="Klik untuk melihat tabel rincian pemenuhan reservasi & SLA"
        >
          <div className="flex justify-between items-start gap-1">
            {/* SERVICE LEVEL ABC DROPDOWN */}
            <div
              className="flex items-center gap-1 bg-white border border-slate-200 hover:border-emerald-400 rounded-md px-1.5 py-0.5 shadow-2xs transition-colors"
              onClick={(e) => e.stopPropagation()}
            >
              <Award size={11} className="text-emerald-600 shrink-0" />
              <select
                value={selectedServiceLevel}
                onChange={(e) => setSelectedServiceLevel(e.target.value)}
                className="text-[10px] font-bold text-slate-700 bg-transparent border-none outline-hidden cursor-pointer max-w-[110px] truncate"
                title="Pilih ABC Indicator (A, B, C, D, E, TOTAL)"
              >
                <option value="TOTAL">★ TOTAL (Semua)</option>
                {SAP_SERVICE_LEVEL_ABC_DATA.map((item, idx) => (
                  <option key={`sl-opt-${item.code}-${idx}`} value={item.code}>
                    {item.code} - {item.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1">
              <span className="text-[9px] font-mono font-bold text-emerald-700 bg-emerald-100/80 px-1.5 py-0.5 rounded opacity-80 group-hover:opacity-100 flex items-center gap-0.5">
                <span>Table</span>
                <ExternalLink size={9} />
              </span>
              <div className="p-1.5 rounded border text-emerald-700 bg-emerald-50 border-emerald-100 flex items-center justify-center shrink-0">
                <Award size={13} />
              </div>
            </div>
          </div>

          <div>
            <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-tight line-clamp-1 mt-1">
              {t.kpiServiceLevel} ({serviceLevelInfo.name})
            </div>
            <h3 className="text-2xl font-bold font-sans tracking-tight text-emerald-950 mb-0.5">
              {serviceLevelInfo.percentageStr}
            </h3>
            <p className="text-[10px] text-emerald-700 font-mono truncate font-medium group-hover:underline">
              {serviceLevelInfo.subText}
            </p>
          </div>
        </div>

        {/* CARD 5: AVAILABILITY FAST MOVING (FROM OFFICIAL 1.210 FAST MOVING SAP MONITOR) */}
        <div
          id="kpi-card-4"
          onClick={() => setIsFastMovingModalOpen(true)}
          className="p-3.5 rounded-xl border border-blue-200/90 bg-linear-to-b from-blue-50/40 via-white to-white flex flex-col justify-between h-34 hover:border-blue-400 hover:shadow-md transition-all duration-200 shadow-2xs group relative cursor-pointer"
          title={lang === 'id' ? 'Klik untuk melihat tabel monitoring ketersediaan fast moving' : 'Click to view fast moving availability monitoring table'}
        >
          <div className="flex justify-between items-start gap-1">
            {/* SNAPSHOT DATE DROPDOWN (11-Aug vs 24-Aug) */}
            <div
              className="flex items-center gap-1 bg-white border border-slate-200 hover:border-blue-400 rounded-md px-1.5 py-0.5 shadow-2xs transition-colors"
              onClick={(e) => e.stopPropagation()}
            >
              <Calendar size={11} className="text-blue-600 shrink-0" />
              <select
                value={selectedFastMovingDate}
                onChange={(e) => setSelectedFastMovingDate(e.target.value)}
                className="text-[10px] font-bold text-slate-700 bg-transparent border-none outline-hidden cursor-pointer max-w-[110px] truncate"
                title="Pilih Tanggal Snapshot"
              >
                {FAST_MOVING_AVAILABILITY_DATA.map((snap, idx) => (
                  <option key={`fm-snap-opt-${snap.date}-${idx}`} value={snap.date}>
                    {snap.date}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1">
              <span className="text-[9px] font-mono font-bold text-blue-700 bg-blue-100/80 px-1.5 py-0.5 rounded opacity-80 group-hover:opacity-100 flex items-center gap-0.5">
                <span>Table</span>
                <ExternalLink size={9} />
              </span>
              <div className="p-1.5 rounded border text-blue-700 bg-blue-50 border-blue-100 flex items-center justify-center shrink-0">
                <Activity size={13} />
              </div>
            </div>
          </div>

          <div>
            <div className="text-[10px] font-semibold text-slate-500 uppercase tracking-tight line-clamp-1 mt-1">
              {t.kpiAvailabilityFastMoving || 'Availability Fast Moving'}
            </div>
            <h3 className="text-2xl font-bold font-sans tracking-tight text-blue-950 mb-0.5">
              {fastMovingInfo.percentageStr}
            </h3>
            <p className="text-[10px] text-blue-700 font-mono truncate font-medium group-hover:underline">
              {fastMovingInfo.subText}
            </p>
          </div>
        </div>

      </div>

      {/* SERVICE LEVEL ABC BREAKDOWN MODAL */}
      <ServiceLevelBreakdownModal
        isOpen={isServiceLevelModalOpen}
        onClose={() => setIsServiceLevelModalOpen(false)}
        lang={lang}
        selectedCode={selectedServiceLevel}
        onSelectCode={(code) => setSelectedServiceLevel(code)}
      />

      {/* FAST MOVING AVAILABILITY BREAKDOWN MODAL */}
      <FastMovingAvailabilityModal
        isOpen={isFastMovingModalOpen}
        onClose={() => setIsFastMovingModalOpen(false)}
        lang={lang}
        selectedDate={selectedFastMovingDate}
        onSelectDate={(date) => setSelectedFastMovingDate(date)}
      />

      {/* IDENTIFIED SAVINGS POOL (POTENSI PENGHEMATAN 2024 & 2025) BREAKDOWN MODAL */}
      <SavingsBreakdownModal
        isOpen={isSavingsModalOpen}
        onClose={() => setIsSavingsModalOpen(false)}
        lang={lang}
        initialYear={selectedSavingsYear}
      />
    </>
  );
}
