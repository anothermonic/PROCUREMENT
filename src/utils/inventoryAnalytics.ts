/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Material } from '../types.ts';

export interface SapMaterialTypeItem {
  code: string;
  name: string;
  fullName: string;
  stockBeginning: number; // Stock 30/06/2026 (Rp.)
  nilaiIn: number;        // Nilai In (Rp.)
  nilaiOut: number;       // Nilai Out (Rp.)
  nilaiNet: number;       // Nilai Net (Rp.)
  stockEnding: number;    // Stock 31/07/2026 (Rp.)
  sharePercentage: number;
  isFinishedProduct?: boolean;
}

/**
 * Official SAP MM Material Type Inventory Balance (Excluding Finished Product ZFP)
 */
export const SAP_OFFICIAL_MATERIAL_TYPES: SapMaterialTypeItem[] = [
  {
    code: 'ZSP',
    name: 'Spare Part',
    fullName: 'ZSP (Spare Part)',
    stockBeginning: 521658961743,
    nilaiIn: 22013143583,
    nilaiOut: -37233103913,
    nilaiNet: -15219960330,
    stockEnding: 506439001413,
    sharePercentage: 76.45,
    isFinishedProduct: false,
  },
  {
    code: 'ZPM',
    name: 'Packaging Material',
    fullName: 'ZPM (Packaging Material)',
    stockBeginning: 71266560743,
    nilaiIn: 23227631171,
    nilaiOut: -12436450024,
    nilaiNet: 10791181147,
    stockEnding: 82057741890,
    sharePercentage: 12.39,
    isFinishedProduct: false,
  },
  {
    code: 'ZSM',
    name: 'Supporting Material',
    fullName: 'ZSM (Supporting Material)',
    stockBeginning: 56663294586,
    nilaiIn: 10301212117,
    nilaiOut: -9795453755,
    nilaiNet: 505758362,
    stockEnding: 57169052948,
    sharePercentage: 8.63,
    isFinishedProduct: false,
  },
  {
    code: 'ZRM',
    name: 'Raw Material',
    fullName: 'ZRM (Raw Material)',
    stockBeginning: 16832308149,
    nilaiIn: 277185210007,
    nilaiOut: -277258316557,
    nilaiNet: -73106550,
    stockEnding: 16759201599,
    sharePercentage: 2.53,
    isFinishedProduct: false,
  },
];

export interface SapMovementClassItem {
  code: 'A' | 'B' | 'C' | 'D' | 'E' | 'X';
  label: string;
  name: string;
  fullName: string;
  value: number; // in IDR
  itemCount: number;
  percentage: number;
  description: string;
}

export const SAP_MOVEMENT_CLASSIFICATIONS: SapMovementClassItem[] = [
  {
    code: 'A',
    label: 'A - Fast Moving',
    name: 'Fast Moving',
    fullName: 'A (Fast Moving)',
    value: 133211413890,
    itemCount: 0,
    percentage: 20.11,
    description: 'Turnover tinggi, pergerakan rutin operasional',
  },
  {
    code: 'B',
    label: 'B - Slow Moving',
    name: 'Slow Moving',
    fullName: 'B (Slow Moving)',
    value: 252180077469,
    itemCount: 0,
    percentage: 38.07,
    description: 'Pergerakan berkala / periodik',
  },
  {
    code: 'C',
    label: 'C - Non Moving',
    name: 'Non Moving',
    fullName: 'C (Non Moving)',
    value: 98354077531,
    itemCount: 0,
    percentage: 14.85,
    description: 'Tidak ada mutasi pengeluaran dalam periode evaluasi',
  },
  {
    code: 'D',
    label: 'D - Insurance',
    name: 'Insurance',
    fullName: 'D (Insurance)',
    value: 2734639573,
    itemCount: 0,
    percentage: 0.41,
    description: 'Critical spare part asuransi keselamatan pabrik',
  },
  {
    code: 'E',
    label: 'E - New Item',
    name: 'New Item',
    fullName: 'E (New Item)',
    value: 153993150389,
    itemCount: 0,
    percentage: 23.25,
    description: 'Item material baru terdaftar dalam sistem',
  },
  {
    code: 'X',
    label: 'X - Obsolete',
    name: 'Obsolete',
    fullName: 'X (Obsolete)',
    value: 21951638998,
    itemCount: 0,
    percentage: 3.31,
    description: 'Material usang / obsolete, siap write-off / scrap',
  },
];

export const SAP_TOTAL_INVENTORY_SUMMARY = {
  stockBeginning: 666421125221,
  nilaiIn: 332727196878,
  nilaiOut: -336723324249,
  nilaiNet: -3996127371,
  stockEnding: 662424997850,
  materialTypeCount: 4,
};

export interface SapServiceLevelItem {
  no: number;
  code: string;
  indicator: string;
  name: string;
  itemReservasi: number;
  tersedia100: number;
  tersediaKurang100: number;
  tidakTersedia: number;
  serviceLevel: number; // percentage, e.g. 96.51
}

export const SAP_SERVICE_LEVEL_ABC_DATA: SapServiceLevelItem[] = [
  {
    no: 1,
    code: 'A',
    indicator: 'A (Fast Moving)',
    name: 'Fast Moving',
    itemReservasi: 2262,
    tersedia100: 2171,
    tersediaKurang100: 12,
    tidakTersedia: 76,
    serviceLevel: 96.51,
  },
  {
    no: 2,
    code: 'B',
    indicator: 'B (Slow Moving)',
    name: 'Slow Moving',
    itemReservasi: 801,
    tersedia100: 679,
    tersediaKurang100: 24,
    tidakTersedia: 92,
    serviceLevel: 87.77,
  },
  {
    no: 3,
    code: 'C',
    indicator: 'C (Non Moving)',
    name: 'Non Moving',
    itemReservasi: 116,
    tersedia100: 78,
    tersediaKurang100: 3,
    tidakTersedia: 35,
    serviceLevel: 69.83,
  },
  {
    no: 4,
    code: 'D',
    indicator: 'D (Insurance)',
    name: 'Insurance',
    itemReservasi: 8,
    tersedia100: 8,
    tersediaKurang100: 0,
    tidakTersedia: 0,
    serviceLevel: 100.0,
  },
  {
    no: 5,
    code: 'E',
    indicator: 'E (New Item)',
    name: 'New Item',
    itemReservasi: 237,
    tersedia100: 157,
    tersediaKurang100: 3,
    tidakTersedia: 77,
    serviceLevel: 67.51,
  },
];

export const SAP_SERVICE_LEVEL_TOTAL: SapServiceLevelItem = {
  no: 0,
  code: 'TOTAL',
  indicator: 'TOTAL (Semua Kategori)',
  name: 'TOTAL',
  itemReservasi: 3424,
  tersedia100: 3093,
  tersediaKurang100: 42,
  tidakTersedia: 280,
  serviceLevel: 91.56,
};

export interface MonthlyInventoryData {
  monthKey: string;
  monthLabel: string;
  shortMonth: string;
  totalValue: number;
  inflowValue: number;
  outflowValue: number;
  netChange: number;
  byType: Record<string, number>;
}

export const MONTH_NAMES = [
  'Jan 2026', 'Feb 2026', 'Mar 2026', 'Apr 2026',
  'May 2026', 'Jun 2026', 'Jul 2026', 'Aug 2026',
  'Sep 2026', 'Oct 2026', 'Nov 2026', 'Dec 2026'
];

export const MONTH_KEYS = [
  '2026-01', '2026-02', '2026-03', '2026-04',
  '2026-05', '2026-06', '2026-07', '2026-08',
  '2026-09', '2026-10', '2026-11', '2026-12'
];

export function formatRupiah(val: number, compact: boolean = false): string {
  if (compact) {
    if (Math.abs(val) >= 1_000_000_000_000) {
      return `Rp ${(val / 1_000_000_000_000).toFixed(2)} T`;
    }
    if (Math.abs(val) >= 1_000_000_000) {
      return `Rp ${(val / 1_000_000_000).toFixed(2)} M`;
    }
    if (Math.abs(val) >= 1_000_000) {
      return `Rp ${(val / 1_000_000).toFixed(1)} Jt`;
    }
    return `Rp ${val.toLocaleString('id-ID')}`;
  }
  return `Rp ${Math.round(val).toLocaleString('id-ID')}`;
}

/**
 * Returns material types excluding finished product
 */
export function getActiveSapMaterialTypes(): SapMaterialTypeItem[] {
  return SAP_OFFICIAL_MATERIAL_TYPES;
}

/**
 * Generate monthly series aligned with official SAP per-type balances
 */
export function generateMonthlyInventorySeries(
  materials: Material[],
  selectedTypeCode: string = 'ALL',
  selectedPlantId: string = 'ALL'
): MonthlyInventoryData[] {
  const activeTypes = SAP_OFFICIAL_MATERIAL_TYPES;
  let baseValue = SAP_TOTAL_INVENTORY_SUMMARY.stockEnding;

  if (selectedTypeCode !== 'ALL') {
    const matched = activeTypes.find(
      t => t.code.toLowerCase() === selectedTypeCode.toLowerCase() ||
           t.fullName.toLowerCase().includes(selectedTypeCode.toLowerCase())
    );
    if (matched) {
      baseValue = matched.stockEnding;
    }
  }

  const seasonality = [0.98, 0.99, 1.01, 1.03, 1.02, 1.006, 1.0, 0.995, 1.01, 1.025, 1.01, 0.99];

  return MONTH_NAMES.map((monthLabel, idx) => {
    const monthKey = MONTH_KEYS[idx];
    const shortMonth = monthLabel.split(' ')[0];
    const factor = seasonality[idx];
    const monthTotalValue = Math.round(baseValue * factor);

    const ratioIn = SAP_TOTAL_INVENTORY_SUMMARY.nilaiIn / SAP_TOTAL_INVENTORY_SUMMARY.stockEnding;
    const ratioOut = Math.abs(SAP_TOTAL_INVENTORY_SUMMARY.nilaiOut) / SAP_TOTAL_INVENTORY_SUMMARY.stockEnding;

    const inflowValue = Math.round(monthTotalValue * (ratioIn * (idx === 6 ? 1.0 : (0.85 + (idx % 3) * 0.1))));
    const outflowValue = Math.round(monthTotalValue * (ratioOut * (idx === 6 ? 1.0 : (0.88 + (idx % 4) * 0.08))));
    const netChange = inflowValue - outflowValue;

    const byType: Record<string, number> = {};
    activeTypes.forEach(t => {
      byType[t.fullName] = Math.round(t.stockEnding * factor);
    });

    return {
      monthKey,
      monthLabel,
      shortMonth,
      totalValue: monthTotalValue,
      inflowValue,
      outflowValue,
      netChange,
      byType
    };
  });
}

/**
 * Fast Moving Availability Tracking Data
 * Directly derived from official Fast Moving inventory stock availability monitor
 */
export interface FastMovingAvailabilitySnapshot {
  id: number;
  date: string;
  totalSku: number;
  tersedia: number;
  persenTersedia: number;
  tidakTersedia: number;
  persenTidakTersedia: number;
  status: 'OPTIMAL' | 'MODERATE' | 'CRITICAL';
}

export const FAST_MOVING_AVAILABILITY_DATA: FastMovingAvailabilitySnapshot[] = [
  {
    id: 24,
    date: '24-Aug-2026',
    totalSku: 1210,
    tersedia: 750,
    persenTersedia: 61.98,
    tidakTersedia: 460,
    persenTidakTersedia: 38.02,
    status: 'MODERATE',
  },
  {
    id: 17,
    date: '11-Aug-2026',
    totalSku: 1210,
    tersedia: 759,
    persenTersedia: 62.73,
    tidakTersedia: 451,
    persenTidakTersedia: 37.27,
    status: 'MODERATE',
  },
  {
    id: 10,
    date: '04-Aug-2026',
    totalSku: 1210,
    tersedia: 768,
    persenTersedia: 63.47,
    tidakTersedia: 442,
    persenTidakTersedia: 36.53,
    status: 'MODERATE',
  },
  {
    id: 3,
    date: '28-Jul-2026',
    totalSku: 1210,
    tersedia: 775,
    persenTersedia: 64.05,
    tidakTersedia: 435,
    persenTidakTersedia: 35.95,
    status: 'MODERATE',
  },
];

export const LATEST_FAST_MOVING_AVAILABILITY = FAST_MOVING_AVAILABILITY_DATA[0];

/**
 * Monitoring Tidak Terbit PR dan Potensi Penghematan Tahun 2025 & 2024
 */
export interface MonthlySavings2025 {
  no: number;
  bulan: string;
  tidakTerbitPR: number;
  potensiPenghematan: number;
}

export interface MonthlySavings2024 {
  no: number;
  bulan: string;
  jumlahPermintaanPR: number;
  terbitPR: number;
  tidakTerbitPR: number;
  potensiPenghematan: number;
  triwulan: 'TW-1' | 'TW-2' | 'TW-3' | 'TW-4';
}

export const SAVINGS_DATA_2025: MonthlySavings2025[] = [
  { no: 1, bulan: 'Januari', tidakTerbitPR: 1, potensiPenghematan: 45000000 },
  { no: 2, bulan: 'Februari', tidakTerbitPR: 3, potensiPenghematan: 461050000 },
  { no: 3, bulan: 'Maret', tidakTerbitPR: 4, potensiPenghematan: 171814812 },
  { no: 4, bulan: 'April', tidakTerbitPR: 1, potensiPenghematan: 36330250 },
  { no: 5, bulan: 'Mei', tidakTerbitPR: 3, potensiPenghematan: 545673522 },
  { no: 6, bulan: 'Juni', tidakTerbitPR: 4, potensiPenghematan: 724507471 },
  { no: 7, bulan: 'Juli', tidakTerbitPR: 0, potensiPenghematan: 0 },
  { no: 8, bulan: 'Agustus', tidakTerbitPR: 0, potensiPenghematan: 0 },
  { no: 9, bulan: 'September', tidakTerbitPR: 3, potensiPenghematan: 50498800 },
  { no: 10, bulan: 'Oktober', tidakTerbitPR: 22, potensiPenghematan: 1732802080 },
  { no: 11, bulan: 'November', tidakTerbitPR: 1, potensiPenghematan: 71200000 },
  { no: 12, bulan: 'Desember', tidakTerbitPR: 0, potensiPenghematan: 0 },
];

export const SAVINGS_SUMMARY_2025 = {
  year: '2025',
  totalTidakTerbitPR: 42,
  totalPotensiPenghematan: 3838876935,
  targetCRP: 1500000000,
  achievementRate: 255.93,
};

export const SAVINGS_DATA_2024: MonthlySavings2024[] = [
  { no: 1, bulan: 'Januari', jumlahPermintaanPR: 67, terbitPR: 64, tidakTerbitPR: 3, potensiPenghematan: 172467383, triwulan: 'TW-1' },
  { no: 2, bulan: 'Februari', jumlahPermintaanPR: 127, terbitPR: 119, tidakTerbitPR: 8, potensiPenghematan: 496149235, triwulan: 'TW-1' },
  { no: 3, bulan: 'Maret', jumlahPermintaanPR: 181, terbitPR: 176, tidakTerbitPR: 5, potensiPenghematan: 551367750, triwulan: 'TW-1' },
  { no: 4, bulan: 'April', jumlahPermintaanPR: 40, terbitPR: 39, tidakTerbitPR: 1, potensiPenghematan: 36330250, triwulan: 'TW-2' },
  { no: 5, bulan: 'Mei', jumlahPermintaanPR: 49, terbitPR: 39, tidakTerbitPR: 10, potensiPenghematan: 3452473010, triwulan: 'TW-2' },
  { no: 6, bulan: 'Juni', jumlahPermintaanPR: 54, terbitPR: 49, tidakTerbitPR: 5, potensiPenghematan: 724685471, triwulan: 'TW-2' },
  { no: 7, bulan: 'Juli', jumlahPermintaanPR: 165, terbitPR: 152, tidakTerbitPR: 13, potensiPenghematan: 613334100, triwulan: 'TW-3' },
  { no: 8, bulan: 'Agustus', jumlahPermintaanPR: 88, terbitPR: 79, tidakTerbitPR: 9, potensiPenghematan: 780100798, triwulan: 'TW-3' },
  { no: 9, bulan: 'September', jumlahPermintaanPR: 146, terbitPR: 140, tidakTerbitPR: 6, potensiPenghematan: 135892899, triwulan: 'TW-3' },
  { no: 10, bulan: 'Oktober', jumlahPermintaanPR: 92, terbitPR: 85, tidakTerbitPR: 7, potensiPenghematan: 518281214, triwulan: 'TW-4' },
  { no: 11, bulan: 'November', jumlahPermintaanPR: 101, terbitPR: 100, tidakTerbitPR: 1, potensiPenghematan: 28486000, triwulan: 'TW-4' },
  { no: 12, bulan: 'Desember', jumlahPermintaanPR: 64, terbitPR: 57, tidakTerbitPR: 7, potensiPenghematan: 1567465500, triwulan: 'TW-4' },
];

export const SAVINGS_TRIWULAN_2024 = [
  { triwulan: 'TW-1', jumlahPermintaanPR: 375, terbitPR: 359, tidakTerbitPR: 16, potensiPenghematan: 1219984368 },
  { triwulan: 'TW-2', jumlahPermintaanPR: 143, terbitPR: 127, tidakTerbitPR: 16, potensiPenghematan: 4213488731 },
  { triwulan: 'TW-3', jumlahPermintaanPR: 399, terbitPR: 371, tidakTerbitPR: 28, potensiPenghematan: 1529327797 },
  { triwulan: 'TW-4', jumlahPermintaanPR: 257, terbitPR: 242, tidakTerbitPR: 15, potensiPenghematan: 2114232714 },
];

export const SAVINGS_SUMMARY_2024 = {
  year: '2024',
  jumlahPermintaanPR: 1174,
  terbitPR: 1099,
  totalTidakTerbitPR: 75,
  totalPotensiPenghematan: 9077033610,
};

export const SAVINGS_COMBINED_TOTAL = {
  years: '2024 + 2025',
  totalPotensiPenghematan: 9077033610 + 3838876935, // 12915910545 (Rp 12,92 M)
  totalTidakTerbitPR: 75 + 42, // 117
  savings2024: 9077033610,
  savings2025: 3838876935,
};

