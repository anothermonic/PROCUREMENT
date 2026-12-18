/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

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

export interface PRIdentificationRecord {
  id: string;
  noMr?: string;
  kodeMr?: string;
  noSurat?: string;           // No Surat Permintaan PR (e.g. 11983, 02680, 02972)
  noDof: string;              // No DOF / No Surat Permintaan (e.g. 02680, 02972, 11983)
  kodeDof: string;            // Kode DOF / Kode Surat (e.g. F/PL/F2032/IT/2024, PSP/MR/2026)
  tanggalSurat: string;       // Surat Tanggal (e.g. 11-Jan-24, 12-Jan-24, 15-Jan-24)
  tanggalDisposisi?: string;  // Tanggal Disposisi
  requestor: string;          // Requestor (e.g. RENHAR, RENPRO)
  itemNo?: number;            // Item No
  stockType?: string;         // Stock / Non-Stock
  matcode: string;            // Matcode (e.g. 6215326, 6093115, 4002470)
  desc: string;               // Material Description
  equipment: string;          // Equipment (e.g. F6U-GA204, GTG, STG-BB)
  plant: string;              // Plant / Unit (e.g. MEKANIK AL UREA P-II, Pusri - NPK1)
  abc: 'A' | 'B' | 'C' | 'D' | 'E'; // ABC Indicator
  qor: number;                // Quantity of Request (QOR)
  uom: string;                // UOM (EA, DR, SET, PC, PCS)
  noOrder: string;            // No Order (e.g. 800000015972, 800000014693, 800000014844)
  agreement?: string;         // No Agreement / Outline Agreement / Kontrak Payung (e.g. 4600001289, -)
  qoh: number;                // Quantity on Hand
  noPr?: string;              // No PR Berjalan (e.g. 10002931, -)
  qtyPr: number;              // Qty PR
  noPo?: string;              // No PO Berjalan (e.g. 4500012891, -)
  qtyPo: number;              // Qty PO
  prPoJalan: string;          // PR/PO Jalan (e.g. '-', '5500039761')
  noReservasi?: string;       // No Reservasi (dari SAP MB25)
  tglButuh: string;           // Tanggal Butuh (e.g. 31-Des-26, 15-Feb-25)
  revisi: string;             // Revisi (e.g. 'X', '-')
  mrpType: string;            // MRP Type (e.g. 'PD', 'V1', 'VB')
  hasilIdentifikasi: string[];// Analysis (Hasil Identifikasi bullet points)
}

export const INITIAL_PR_IDENTIFICATION_RECORDS: PRIdentificationRecord[] = [
  {
    id: 'pr-11983',
    noMr: '11983',
    kodeMr: 'PSP/MR/2026',
    noDof: '11983',
    kodeDof: 'PSP/MR/2026',
    tanggalSurat: '15-Jan-26',
    tanggalDisposisi: '16-Jan-26',
    requestor: 'RENHAR',
    itemNo: 1,
    stockType: 'stock',
    matcode: '6215326',
    desc: 'GASKET,SPW:RD;FIL;514 X 540 X 4.5MM;PTFE',
    equipment: 'F6U-GA204',
    plant: 'Pusri PIIB',
    abc: 'E',
    qor: 4,
    uom: 'EA',
    noOrder: '800000015972',
    agreement: '4600001289',
    qoh: 0,
    qtyPr: 0,
    qtyPo: 0,
    prPoJalan: '-',
    tglButuh: '31-Des-26',
    revisi: 'X',
    mrpType: 'PD',
    hasilIdentifikasi: [
      'Terdapat revisi spesifikasi teknis (X)',
      'Last Requirement: No DOF 11983, Kode PSP/MR/2026, Surat Tanggal 15-Jan-26, Qty 4 EA',
      'QOH: 0',
      'Agreement: 4600001289',
      'PR Berjalan: PR=0',
      'PO Berjalan: PO=0'
    ]
  },
  {
    id: 'pr-02680',
    noMr: '02680',
    kodeMr: 'PSP/MR/2024',
    noDof: '02680',
    kodeDof: 'F/PL/F2032/IT/2024',
    tanggalSurat: '11-Jan-24',
    tanggalDisposisi: '12-Jan-24',
    requestor: 'RENHAR',
    itemNo: 1,
    stockType: 'stock',
    matcode: '6093115',
    desc: 'Solenoid Valve (20SV)',
    equipment: 'GTG',
    plant: 'Pusri PIB',
    abc: 'B',
    qor: 4,
    uom: 'EA',
    noOrder: '800000014693',
    agreement: '-',
    qoh: 0,
    qtyPr: 0,
    qtyPo: 0,
    prPoJalan: '-',
    tglButuh: '28-Feb-25',
    revisi: '-',
    mrpType: 'PD',
    hasilIdentifikasi: [
      'Tidak ada permintaan revisi spesifikasi',
      'Last Requirement: No DOF 02680, Kode F/PL/F2032/IT/2024, Surat Tanggal 11-Jan-24, Qty 4 EA',
      'QOH: 0',
      'Agreement: -',
      'PR Berjalan: PR=0',
      'PO Berjalan: PO=0'
    ]
  },
  {
    id: 'pr-02972-1',
    noMr: '02972',
    kodeMr: 'PSP/MR/2024',
    noDof: '02972',
    kodeDof: 'F/PL/F2032/IT/2024',
    tanggalSurat: '12-Jan-24',
    tanggalDisposisi: '15-Jan-24',
    requestor: 'RENHAR',
    itemNo: 1,
    stockType: 'stock',
    matcode: '6214991',
    desc: 'PULLEY,FLAT:DRIVE;626 X 1350MM;10MM',
    equipment: 'STG-BB',
    plant: 'Pusri PIIB',
    abc: 'E',
    qor: 1,
    uom: 'EA',
    noOrder: '800000014844',
    agreement: '4600001420',
    qoh: 0,
    qtyPr: 0,
    qtyPo: 0,
    prPoJalan: '-',
    tglButuh: '30-Jun-25',
    revisi: 'X',
    mrpType: 'PD',
    hasilIdentifikasi: [
      'Terdapat revisi spesifikasi teknis (X)',
      'Last Requirement: No DOF 02972, Kode F/PL/F2032/IT/2024, Surat Tanggal 12-Jan-24, Qty 1 EA',
      'QOH: 0',
      'Agreement: 4600001420',
      'PR Berjalan: PR=0',
      'PO Berjalan: PO=0'
    ]
  },
  {
    id: 'pr-02972-2',
    noMr: '02972',
    kodeMr: 'PSP/MR/2024',
    noDof: '02972',
    kodeDof: 'F/PL/F2032/IT/2024',
    tanggalSurat: '12-Jan-24',
    tanggalDisposisi: '15-Jan-24',
    requestor: 'RENHAR',
    itemNo: 2,
    stockType: 'stock',
    matcode: '6214990',
    desc: 'PULLEY,FLAT:SNUB;422 X 1350MM;10MM',
    equipment: 'STG-BB',
    plant: 'Pusri PIIB',
    abc: 'E',
    qor: 2,
    uom: 'EA',
    noOrder: '800000014844',
    agreement: '4600001420',
    qoh: 0,
    qtyPr: 0,
    qtyPo: 0,
    prPoJalan: '-',
    tglButuh: '30-Jun-25',
    revisi: '-',
    mrpType: 'PD',
    hasilIdentifikasi: [
      'Tidak ada permintaan revisi spesifikasi',
      'Last Requirement: No DOF 02972, Kode F/PL/F2032/IT/2024, Surat Tanggal 12-Jan-24, Qty 2 EA',
      'QOH: 0',
      'Agreement: 4600001420',
      'PR Berjalan: PR=0',
      'PO Berjalan: PO=0'
    ]
  },
  {
    id: 'pr-02972-3',
    noMr: '02972',
    kodeMr: 'PSP/MR/2024',
    noDof: '02972',
    kodeDof: 'F/PL/F2032/IT/2024',
    tanggalSurat: '12-Jan-24',
    tanggalDisposisi: '15-Jan-24',
    requestor: 'RENHAR',
    itemNo: 3,
    stockType: 'stock',
    matcode: '6214989',
    desc: 'PULLEY,FLAT:DRIVE;730MM X 1350MM;10MM',
    equipment: 'STG-BB',
    plant: 'Pusri PIIB',
    abc: 'E',
    qor: 1,
    uom: 'EA',
    noOrder: '800000014844',
    agreement: '4600001420',
    qoh: 0,
    qtyPr: 0,
    qtyPo: 0,
    prPoJalan: '-',
    tglButuh: '30-Jun-25',
    revisi: '-',
    mrpType: 'PD',
    hasilIdentifikasi: [
      'Tidak ada permintaan revisi spesifikasi',
      'Last Requirement: No DOF 02972, Kode F/PL/F2032/IT/2024, Surat Tanggal 12-Jan-24, Qty 1 EA',
      'QOH: 0',
      'Agreement: 4600001420',
      'PR Berjalan: PR=0',
      'PO Berjalan: PO=0'
    ]
  },
  {
    id: 'pr-03252',
    noMr: '03252',
    kodeMr: 'PSP/MR/2024',
    noDof: '03252',
    kodeDof: 'F/PL/F2032/IT/2024',
    tanggalSurat: '15-Jan-24',
    tanggalDisposisi: '15-Jan-24',
    requestor: 'RENHAR',
    itemNo: 1,
    stockType: 'stock',
    matcode: '6164339',
    desc: 'ROLLER,CONVEYOR:IMPACT;76.3X275MM;A53-B',
    equipment: 'Pusri - NPK1',
    plant: 'Pusri NPK1',
    abc: 'B',
    qor: 50,
    uom: 'EA',
    noOrder: '-',
    agreement: '4600002105',
    qoh: 15,
    qtyPr: 0,
    qtyPo: 0,
    prPoJalan: '-',
    tglButuh: '15-Mei-24',
    revisi: '-',
    mrpType: 'V1',
    hasilIdentifikasi: [
      'Tidak ada permintaan revisi spesifikasi',
      'Last Requirement: No DOF 03252, Kode F/PL/F2032/IT/2024, Surat Tanggal 15-Jan-24, Qty 50 EA',
      'QOH: 15 EA',
      'Agreement: 4600002105',
      'PR Berjalan: PR=0',
      'PO Berjalan: PO=0'
    ]
  },
  {
    id: 'pr-65457',
    noMr: '65457',
    kodeMr: 'PSP/MR/2023',
    noDof: '65457',
    kodeDof: 'F/PD/F2021/IT/2023',
    tanggalSurat: '30-Okt-23',
    tanggalDisposisi: '15-Jan-24',
    requestor: 'RENPRO',
    itemNo: 1,
    stockType: 'stock',
    matcode: '6167991',
    desc: 'FILTER ELEMENT,WATER:RO;90%',
    equipment: 'STG BB dan P-IIB',
    plant: 'Pusri PIIB',
    abc: 'B',
    qor: 160,
    uom: 'EA',
    noOrder: '-',
    agreement: 'OA-2024-0089',
    qoh: 40,
    noPr: '100084920',
    qtyPr: 60,
    noPo: '-',
    qtyPo: 0,
    prPoJalan: 'PR 100084920',
    tglButuh: '31-Mar-24',
    revisi: '-',
    mrpType: 'V1',
    hasilIdentifikasi: [
      'Tidak ada permintaan revisi spesifikasi',
      'Last Requirement: No DOF 65457, Kode F/PD/F2021/IT/2023, Surat Tanggal 30-Okt-23, Qty 160 EA',
      'QOH: 40 EA',
      'Agreement: OA-2024-0089',
      'PR Berjalan: 60 EA',
      'PO Berjalan: PO=0'
    ]
  },
  {
    id: 'pr-03400-1',
    noMr: '03400',
    kodeMr: 'PSP/MR/2024',
    noDof: '03400',
    kodeDof: 'F/PL/F2032/IT/2024',
    tanggalSurat: '15-Jan-24',
    tanggalDisposisi: '16-Jan-24',
    requestor: 'RENHAR',
    itemNo: 1,
    stockType: 'stock',
    matcode: '6177715',
    desc: 'BLADDER,ACCLMTR:NXQ-A-10/20-F-Y',
    equipment: 'F6P-1343RMA/RMB',
    plant: 'Pusri PIV',
    abc: 'E',
    qor: 3,
    uom: 'PC',
    noOrder: '800000014843',
    agreement: '-',
    qoh: 0,
    qtyPr: 0,
    qtyPo: 0,
    prPoJalan: '-',
    tglButuh: '31-Jul-25',
    revisi: 'X',
    mrpType: 'PD',
    hasilIdentifikasi: [
      'Terdapat revisi spesifikasi teknis (X)',
      'Last Requirement: No DOF 03400, Kode F/PL/F2032/IT/2024, Surat Tanggal 15-Jan-24, Qty 3 PC',
      'QOH: 0',
      'Agreement: -',
      'PR Berjalan: PR=0',
      'PO Berjalan: PO=0'
    ]
  },
  {
    id: 'pr-03400-2',
    noMr: '03400',
    kodeMr: 'PSP/MR/2024',
    noDof: '03400',
    kodeDof: 'F/PL/F2032/IT/2024',
    tanggalSurat: '15-Jan-24',
    tanggalDisposisi: '16-Jan-24',
    requestor: 'RENHAR',
    itemNo: 2,
    stockType: 'stock',
    matcode: '6187192',
    desc: 'COALMILL:LOADING CYLINDER;BPEG ZGM95N',
    equipment: 'F6P-1343RMA/RMB',
    plant: 'Pusri PIV',
    abc: 'B',
    qor: 3,
    uom: 'SET',
    noOrder: '800000014843',
    agreement: '4600003011',
    qoh: 0,
    noPr: '-',
    qtyPr: 0,
    noPo: '4500029811',
    qtyPo: 1,
    prPoJalan: 'PO 4500029811',
    tglButuh: '31-Jul-25',
    revisi: '-',
    mrpType: 'PD',
    hasilIdentifikasi: [
      'Tidak ada permintaan revisi spesifikasi',
      'Last Requirement: No DOF 03400, Kode F/PL/F2032/IT/2024, Surat Tanggal 15-Jan-24, Qty 3 SET',
      'QOH: 0',
      'Agreement: 4600003011',
      'PR Berjalan: PR=0',
      'PO Berjalan: PO=1 (No: 4500029811)'
    ]
  },
  {
    id: 'pr-03400-3',
    noMr: '03400',
    kodeMr: 'PSP/MR/2024',
    noDof: '03400',
    kodeDof: 'F/PL/F2032/IT/2024',
    tanggalSurat: '15-Jan-24',
    tanggalDisposisi: '16-Jan-24',
    requestor: 'RENHAR',
    itemNo: 3,
    stockType: 'stock',
    matcode: '6168397',
    desc: 'HINGED SHAFT & MOUNTING ACC:ZGM95N',
    equipment: 'F6P-1343RMA/RMB',
    plant: 'Pusri PIV',
    abc: 'B',
    qor: 3,
    uom: 'SET',
    noOrder: '800000014843',
    agreement: '4600003011',
    qoh: 0,
    qtyPr: 0,
    qtyPo: 0,
    prPoJalan: '-',
    tglButuh: '31-Jul-25',
    revisi: '-',
    mrpType: 'PD',
    hasilIdentifikasi: [
      'Tidak ada permintaan revisi spesifikasi',
      'Last Requirement: No DOF 03400, Kode F/PL/F2032/IT/2024, Surat Tanggal 15-Jan-24, Qty 3 SET',
      'QOH: 0',
      'Agreement: 4600003011',
      'PR Berjalan: PR=0',
      'PO Berjalan: PO=0'
    ]
  },
  {
    id: 'pr-03555-1',
    noMr: '03555',
    kodeMr: 'PSP/MR/2024',
    noDof: '03555',
    kodeDof: 'F/PL/F2032/IT/2024',
    tanggalSurat: '16-Jan-24',
    tanggalDisposisi: '17-Jan-24',
    requestor: 'RENHAR',
    itemNo: 1,
    stockType: 'stock',
    matcode: '6178651',
    desc: 'KIT,PUMP:CPLNG SHAFT;GOULDS VIT-FF 15X18',
    equipment: 'F6P-4006JA/JB',
    plant: 'Pusri PPU',
    abc: 'E',
    qor: 2,
    uom: 'EA',
    noOrder: '800000014843',
    agreement: '4600002874',
    qoh: 0,
    qtyPr: 0,
    qtyPo: 0,
    prPoJalan: '-',
    tglButuh: '31-Jul-25',
    revisi: 'X',
    mrpType: 'PD',
    hasilIdentifikasi: [
      'Terdapat revisi spesifikasi teknis (X)',
      'Last Requirement: No DOF 03555, Kode F/PL/F2032/IT/2024, Surat Tanggal 16-Jan-24, Qty 2 EA',
      'QOH: 0',
      'Agreement: 4600002874',
      'PR Berjalan: PR=0',
      'PO Berjalan: PO=0'
    ]
  },
  {
    id: 'pr-03555-2',
    noMr: '03555',
    kodeMr: 'PSP/MR/2024',
    noDof: '03555',
    kodeDof: 'F/PL/F2032/IT/2024',
    tanggalSurat: '16-Jan-24',
    tanggalDisposisi: '17-Jan-24',
    requestor: 'RENHAR',
    itemNo: 2,
    stockType: 'stock',
    matcode: '6178598',
    desc: 'KIT,PUMP:SHAFT;GOULDS VIT-FF 15X18',
    equipment: 'F6P-4006JA/JB',
    plant: 'Pusri PPU',
    abc: 'E',
    qor: 1,
    uom: 'EA',
    noOrder: '800000014843',
    agreement: '4600002874',
    qoh: 0,
    qtyPr: 0,
    qtyPo: 0,
    prPoJalan: '-',
    tglButuh: '31-Jul-25',
    revisi: 'X',
    mrpType: 'PD',
    hasilIdentifikasi: [
      'Terdapat revisi spesifikasi teknis (X)',
      'Last Requirement: No DOF 03555, Kode F/PL/F2032/IT/2024, Surat Tanggal 16-Jan-24, Qty 1 EA',
      'QOH: 0',
      'Agreement: 4600002874',
      'PR Berjalan: PR=0',
      'PO Berjalan: PO=0'
    ]
  },
  {
    id: 'pr-4002470',
    noMr: '11984',
    kodeMr: 'PSP/MR/2026',
    noDof: '04120',
    kodeDof: 'F/PL/F2032/IT/2026',
    tanggalSurat: '20-Feb-26',
    tanggalDisposisi: '21-Feb-26',
    requestor: 'RENHAR',
    itemNo: 1,
    stockType: 'stock',
    matcode: '4002470',
    desc: 'LUBE OIL,HYDRAULIC:STEELO B220;200L',
    equipment: 'HYDRAULIC POWER UNIT',
    plant: 'Pusri PIII',
    abc: 'A',
    qor: 48,
    uom: 'DR',
    noOrder: '800000016010',
    agreement: '4600001850',
    qoh: 48,
    qtyPr: 0,
    qtyPo: 0,
    prPoJalan: '-',
    tglButuh: '30-Apr-26',
    revisi: '-',
    mrpType: 'V1',
    hasilIdentifikasi: [
      'Tidak ada permintaan revisi spesifikasi',
      'Last Requirement: No DOF 04120, Kode F/PL/F2032/IT/2026, Surat Tanggal 20-Feb-26, Qty 48 DR',
      'QOH: 48 DR',
      'Agreement: 4600001850',
      'PR Berjalan: PR=0',
      'PO Berjalan: PO=0'
    ]
  }
];

export function findPRIdentification(query: string): PRIdentificationRecord[] {
  if (!query || !query.trim()) return INITIAL_PR_IDENTIFICATION_RECORDS;
  const q = query.trim().toLowerCase();
  return INITIAL_PR_IDENTIFICATION_RECORDS.filter(r =>
    r.matcode.toLowerCase().includes(q) ||
    r.noDof.toLowerCase().includes(q) ||
    (r.noMr && r.noMr.toLowerCase().includes(q)) ||
    (r.noOrder && r.noOrder.toLowerCase().includes(q)) ||
    (r.agreement && r.agreement.toLowerCase().includes(q)) ||
    r.desc.toLowerCase().includes(q) ||
    r.equipment.toLowerCase().includes(q) ||
    r.plant.toLowerCase().includes(q)
  );
}
