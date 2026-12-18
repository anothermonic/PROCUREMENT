/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ItoMaterialTypeItem {
  code: string;
  name: string;
  fullName: string;
  meanValStockValue: number; // Mean val.stock value (Rp.)
  totalUsageValue: number;   // Total Usage Value (Rp.)
  itoKomulatifJuly: number;  // ITO Komulatif (Turns / Kali)
  daysOfInventory: number;   // DSI (Hari)
  color: string;
  percentageShare: number;   // % share dari Total Usage Value
  status: 'EXCELLENT' | 'ON_TRACK' | 'MAINTENANCE_CYCLE' | 'NEEDS_ATTENTION';
}

export interface ItoPlantItem {
  plantId: string;
  plantName: string;
  shortName: string;
  meanValStockValue: number;
  totalUsageValue: number;
  itoKomulatifJuly: number;
  daysOfInventory: number;
  color: string;
  percentageShare: number;
}

export interface ItoCategoryItem {
  code: string;
  label: string;
  name: string;
  meanValStockValue: number;
  totalUsageValue: number;
  itoKomulatifJuly: number;
  color: string;
}

/**
 * Exact Official July 2026 Cumulative Inventory Turnover (ITO Komulatif Juli)
 * Directly matching user's official master SAP spreadsheet
 */
export const ITO_KOMULATIF_JULY_MATERIAL_TYPES: ItoMaterialTypeItem[] = [
  {
    code: 'ZRM',
    name: 'Raw Material',
    fullName: 'zrm (Raw Material / Bahan Baku)',
    meanValStockValue: 16121263992,
    totalUsageValue: 1797158400227,
    itoKomulatifJuly: 111.48,
    daysOfInventory: 2,
    color: '#8b5cf6', // Violet
    percentageShare: 87.82,
    status: 'EXCELLENT',
  },
  {
    code: 'ZSM',
    name: 'Supporting Material',
    fullName: 'zsm (Supporting Material / Bahan Penolong)',
    meanValStockValue: 68378334149,
    totalUsageValue: 90322655461,
    itoKomulatifJuly: 1.32,
    daysOfInventory: 159,
    color: '#f59e0b', // Amber
    percentageShare: 4.41,
    status: 'ON_TRACK',
  },
  {
    code: 'ZSP',
    name: 'Spare Part',
    fullName: 'zsp (Spare Part / Suku Cadang)',
    meanValStockValue: 490151794697,
    totalUsageValue: 96177144960,
    itoKomulatifJuly: 0.20,
    daysOfInventory: 1069,
    color: '#2563eb', // Blue
    percentageShare: 4.70,
    status: 'MAINTENANCE_CYCLE',
  },
  {
    code: 'ZPM',
    name: 'Packaging Material',
    fullName: 'zpm (Packaging Material / Bahan Kemas)',
    meanValStockValue: 76334732284,
    totalUsageValue: 62718184806,
    itoKomulatifJuly: 0.82,
    daysOfInventory: 256,
    color: '#10b981', // Emerald
    percentageShare: 3.07,
    status: 'ON_TRACK',
  },
];

/**
 * July 2026 Total Aggregate ITO
 */
export const ITO_TOTAL_JULY_SUMMARY = {
  month: 'Juli 2026',
  periodLabel: 'ITO Komulatif s.d. Juli 2026',
  totalMeanValStockValue: 650986125122,
  totalUsageValue: 2046376385454,
  totalItoKomulatif: 3.14, // Exact 2.046.376.385.454 / 650.986.125.122
  overallDsi: 67, // Days Sales of Inventory across combined inventory
};

/**
 * July 2026 ITO Distribution by Operating Plants (aligned with ~650.98B stock / 2.046T usage)
 */
export const ITO_KOMULATIF_JULY_PLANTS: ItoPlantItem[] = [
  {
    plantId: 'PL-01',
    plantName: 'Pusri PIB',
    shortName: 'P-IB',
    meanValStockValue: 182276115034,
    totalUsageValue: 654840443345,
    itoKomulatifJuly: 3.59,
    daysOfInventory: 58,
    color: '#2563eb',
    percentageShare: 32.0,
  },
  {
    plantId: 'PL-02',
    plantName: 'Pusri PIIB',
    shortName: 'P-IIB',
    meanValStockValue: 143216947526,
    totalUsageValue: 470666568654,
    itoKomulatifJuly: 3.29,
    daysOfInventory: 64,
    color: '#6366f1',
    percentageShare: 23.0,
  },
  {
    plantId: 'PL-03',
    plantName: 'Pusri PIII',
    shortName: 'P-III',
    meanValStockValue: 104157780019,
    totalUsageValue: 327420221672,
    itoKomulatifJuly: 3.14,
    daysOfInventory: 67,
    color: '#0ea5e9',
    percentageShare: 16.0,
  },
  {
    plantId: 'PL-04',
    plantName: 'Pusri PIV',
    shortName: 'P-IV',
    meanValStockValue: 78118335014,
    totalUsageValue: 245565166254,
    itoKomulatifJuly: 3.14,
    daysOfInventory: 67,
    color: '#10b981',
    percentageShare: 12.0,
  },
  {
    plantId: 'PL-05',
    plantName: 'Pusri PPU',
    shortName: 'PPU',
    meanValStockValue: 65098612512,
    totalUsageValue: 184173874690,
    itoKomulatifJuly: 2.83,
    daysOfInventory: 74,
    color: '#8b5cf6',
    percentageShare: 9.0,
  },
  {
    plantId: 'PL-06',
    plantName: 'Pusri NPK1',
    shortName: 'NPK1',
    meanValStockValue: 39059167507,
    totalUsageValue: 102318819272,
    itoKomulatifJuly: 2.62,
    daysOfInventory: 80,
    color: '#f59e0b',
    percentageShare: 5.0,
  },
  {
    plantId: 'PL-07',
    plantName: 'Pusri NPK2',
    shortName: 'NPK2',
    meanValStockValue: 26039445004,
    totalUsageValue: 40927527709,
    itoKomulatifJuly: 1.57,
    daysOfInventory: 134,
    color: '#f43f5e',
    percentageShare: 2.0,
  },
  {
    plantId: 'PL-08',
    plantName: 'General / Central',
    shortName: 'General',
    meanValStockValue: 13019722506,
    totalUsageValue: 20463763858,
    itoKomulatifJuly: 1.57,
    daysOfInventory: 134,
    color: '#64748b',
    percentageShare: 1.0,
  },
];

/**
 * July 2026 ITO by Movement ABC Classification
 */
export const ITO_KOMULATIF_JULY_ABC: ItoCategoryItem[] = [
  {
    code: 'A',
    label: 'A - Fast Moving',
    name: 'Fast Moving',
    meanValStockValue: 130197225024,
    totalUsageValue: 1841738746908,
    itoKomulatifJuly: 14.15,
    color: '#10b981',
  },
  {
    code: 'B',
    label: 'B - Slow Moving',
    name: 'Slow Moving',
    meanValStockValue: 247374727546,
    totalUsageValue: 163710110836,
    itoKomulatifJuly: 0.66,
    color: '#f59e0b',
  },
  {
    code: 'C',
    label: 'C - Non Moving',
    name: 'Non Moving',
    meanValStockValue: 98354077531,
    totalUsageValue: 2046376385,
    itoKomulatifJuly: 0.02,
    color: '#ef4444',
  },
  {
    code: 'D',
    label: 'D - Insurance',
    name: 'Insurance Spares',
    meanValStockValue: 2734639573,
    totalUsageValue: 0,
    itoKomulatifJuly: 0.00,
    color: '#6366f1',
  },
  {
    code: 'E',
    label: 'E - New Item',
    name: 'New Item',
    meanValStockValue: 150369816450,
    totalUsageValue: 38881151325,
    itoKomulatifJuly: 0.26,
    color: '#0ea5e9',
  },
  {
    code: 'X',
    label: 'X - Obsolete',
    name: 'Obsolete Spares',
    meanValStockValue: 21951638998,
    totalUsageValue: 0,
    itoKomulatifJuly: 0.00,
    color: '#94a3b8',
  },
];
