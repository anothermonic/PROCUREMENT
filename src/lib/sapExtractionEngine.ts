/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PRIdentificationRecord } from '../data/procurementRecords';

/**
 * Interface representing SAP MB52 Warehouse Stock Record
 * Rule: Extract UNRESTRICTED and BASE UNIT OF MEASUREMENT
 */
export interface SapMb52Record {
  material: string;                     // Material Number / Matcode (e.g. '6215326', '20004521')
  materialDesc?: string;
  plant: string;                        // Plant ID / Location
  sloc?: string;                        // Storage Location
  unrestricted: number;                 // UNRESTRICTED -> mapped to QOH
  baseUnitOfMeasurement: string;        // BASE UNIT OF MEASUREMENT -> mapped to UoM
  valueUnrestrictedIdr?: number;
}

/**
 * Interface representing SAP ME5A Purchase Requisition Record
 * Rule: Extract PURCHASE REQ, QTY REQUESTED, UOM
 */
export interface SapMe5aRecord {
  purchaseReq: string;                  // PURCHASE REQ -> mapped to noPr / prPoJalan
  itemPr?: string;
  material: string;                     // Material Number / Matcode
  materialDesc?: string;
  qtyRequested: number;                 // QTY REQUESTED -> mapped to qtyPr
  uom: string;                          // UOM -> mapped to UoM
  reqDate?: string;
  requisitioner?: string;
}

/**
 * Interface representing SAP ME2N Purchase Order Record
 * Rule: Extract PURCHASING DOCS, ORDER QTY, ORDER UNIT
 */
export interface SapMe2nRecord {
  purchasingDocs: string;               // PURCHASING DOCS -> mapped to noPo / prPoJalan
  itemPo?: string;
  material: string;                     // Material Number / Matcode
  materialDesc?: string;
  orderQty: number;                     // ORDER QTY -> mapped to qtyPo
  orderUnit: string;                    // ORDER UNIT -> mapped to UoM
  netPriceIdr?: number;
  vendorName?: string;
}

/**
 * Interface representing SAP MB25 Reservation Record
 * Rule: Extract RESERVATION (No Reservasi) by Material / Order / Plant
 */
export interface SapMb25Record {
  reservation: string;                  // RESERVATION -> mapped to noReservasi
  itemRes?: string;
  material: string;                     // Material Number / Matcode
  materialDesc?: string;
  plant?: string;
  reqmtQty?: number;                    // REQMT QTY
  uom?: string;
  orderNo?: string;                     // ORDER / No Order
  reqDate?: string;
  recipient?: string;
}

/**
 * Master Reference Data for SAP MB52 (Warehouse Stock / QOH)
 * Live snapshot matching Pusri Holding MRO Material Database
 */
export const SAP_MB52_DATABASE: SapMb52Record[] = [
  { material: '6215326', materialDesc: 'GASKET,SPW:RD;FIL;514 X 540 X 4.5MM;PTFE', plant: 'MEKANIK AL UREA P-II', unrestricted: 0, baseUnitOfMeasurement: 'EA' },
  { material: '6093115', materialDesc: 'GASKET,INS:SET;1/2IN;150LB;RTJ;PHENOLIC', plant: 'PL-01 GTG AREA', unrestricted: 3, baseUnitOfMeasurement: 'SET' },
  { material: '4002470', materialDesc: 'SEAL,MECH:SGL;CART;3.5IN;SIC/SIC/VITON', plant: 'BOILER & TURBINE STG', unrestricted: 0, baseUnitOfMeasurement: 'SET' },
  { material: '4002471', materialDesc: 'BEARING,BALL:DGR;6208-2RS1/C3;40X80X18', plant: 'Pusri - NPK1', unrestricted: 12, baseUnitOfMeasurement: 'PC' },
  { material: '20004521', materialDesc: 'IMPELLER CLOSE TYPE D240MM SS316 FOR P-2343', plant: 'MEKANIK AL UREA P-II', unrestricted: 0, baseUnitOfMeasurement: 'PC' },
  { material: '20004522', materialDesc: 'SHAFT SLEEVE SS316 HARD CHROME 45X60X120', plant: 'MEKANIK AL UREA P-II', unrestricted: 4, baseUnitOfMeasurement: 'PC' },
  { material: '20004523', materialDesc: 'MECHANICAL SEAL CAR/SIC/VITON 45MM CARTRIDGE', plant: 'MEKANIK AL UREA P-II', unrestricted: 1, baseUnitOfMeasurement: 'SET' },
  { material: '20004524', materialDesc: 'O-RING FKM 75 SHORE 65X3.5MM', plant: 'MEKANIK AL UREA P-II', unrestricted: 0, baseUnitOfMeasurement: 'EA' },
  { material: '20004525', materialDesc: 'BALL BEARING SKF 6309 C3', plant: 'MEKANIK AL UREA P-II', unrestricted: 6, baseUnitOfMeasurement: 'PC' },
  { material: '20004526', materialDesc: 'COUPLING INSERT ROTEX GR-42 PUR 98 SHORE', plant: 'MEKANIK AL UREA P-II', unrestricted: 0, baseUnitOfMeasurement: 'PC' },
  { material: '20004527', materialDesc: 'CASING GASKET GRAPHITE WITH SS316 INSERT', plant: 'MEKANIK AL UREA P-II', unrestricted: 8, baseUnitOfMeasurement: 'EA' },
  { material: '20004528', materialDesc: 'STUD BOLT ASTM A193 B7 WITH 2 NUTS 2H 5/8X90', plant: 'MEKANIK AL UREA P-II', unrestricted: 0, baseUnitOfMeasurement: 'SET' },
  { material: '20004529', materialDesc: 'OIL SEAL NBR DOUBLE LIP 45X65X10', plant: 'MEKANIK AL UREA P-II', unrestricted: 2, baseUnitOfMeasurement: 'PC' },
  { material: '20004530', materialDesc: 'PRESSURE GAUGE 0-25 BAR BOTTOM 1/2 NPT GLYCERIN', plant: 'MEKANIK AL UREA P-II', unrestricted: 0, baseUnitOfMeasurement: 'PC' },
  { material: '20004531', materialDesc: 'IMPELLER OPEN TYPE D185MM DUPLEX FOR P-4006', plant: 'F6P-4006JA/JB', unrestricted: 0, baseUnitOfMeasurement: 'PC' },
  { material: '20004532', materialDesc: 'PUMP SHAFT SAF 2205 PRECISION GROUND D50X850', plant: 'F6P-4006JA/JB', unrestricted: 1, baseUnitOfMeasurement: 'PC' },
  { material: '20004533', materialDesc: 'GLAND PACKING PTFE GRAPHITE 12.7MM (1/2 INCH)', plant: 'F6P-4006JA/JB', unrestricted: 0, baseUnitOfMeasurement: 'KG' },
  { material: '20004534', materialDesc: 'THROTTLING BUSHING STAINLESS STEEL 316L', plant: 'F6P-4006JA/JB', unrestricted: 0, baseUnitOfMeasurement: 'PC' },
  { material: '20004535', materialDesc: 'BEARING ISOLATOR INPRO/SEAL 50MM SHAFT', plant: 'F6P-4006JA/JB', unrestricted: 2, baseUnitOfMeasurement: 'SET' },
  { material: '20004536', materialDesc: 'HEX BOLT SS316 FULL THREAD M16X50MM', plant: 'F6P-4006JA/JB', unrestricted: 50, baseUnitOfMeasurement: 'PC' },
  { material: '20004537', materialDesc: 'TEMPERATURE TRANSMITTER PT100 4-20MA HART', plant: 'F6P-4006JA/JB', unrestricted: 0, baseUnitOfMeasurement: 'PC' },
  { material: '20004538', materialDesc: 'LUBRICATING GREASE MOBILITH SHC 220 SYNTHETIC', plant: 'F6P-4006JA/JB', unrestricted: 0, baseUnitOfMeasurement: 'DR' },
  { material: '20004539', materialDesc: 'FLANGE ADAPTER ANSI 150# RF 3 INCH TO 2 INCH', plant: 'F6P-4006JA/JB', unrestricted: 4, baseUnitOfMeasurement: 'PC' },
  { material: '20004540', materialDesc: 'KEY SHAFT PARALLEL DIN 6885A 14X9X80MM', plant: 'F6P-4006JA/JB', unrestricted: 0, baseUnitOfMeasurement: 'PC' },
  { material: '6011922', materialDesc: 'VALVE,GATE:FLG;4IN;300LB;WCB;TRIM 8;OS&Y', plant: 'PL-01 CENTRAL PLANT', unrestricted: 2, baseUnitOfMeasurement: 'PC' },
  { material: '6014418', materialDesc: 'TRANSMITTER,PRESS:4-20MA;0-10BAR;HART;316SS', plant: 'PL-01 CENTRAL PLANT', unrestricted: 0, baseUnitOfMeasurement: 'EA' },
  { material: '6028810', materialDesc: 'BEARING,ROLLER:SPH;22216 EK;80X140X33;SKF', plant: 'PL-01 CENTRAL PLANT', unrestricted: 5, baseUnitOfMeasurement: 'PC' },
  { material: '6039912', materialDesc: 'SOLENOID,VALVE:24VDC;3/2WAY;EXD;ASCO 8320', plant: 'PL-01 CENTRAL PLANT', unrestricted: 0, baseUnitOfMeasurement: 'EA' },
  { material: '6045511', materialDesc: 'CONVEYOR BELT EP400/3 650MM 4+2 OIL RESISTANT', plant: 'Pusri NPK1', unrestricted: 100, baseUnitOfMeasurement: 'MTR' }
];

/**
 * Master Reference Data for SAP ME5A (Purchase Requisitions / PR)
 * Live snapshot matching Pusri Holding Procurement Pipeline
 */
export const SAP_ME5A_DATABASE: SapMe5aRecord[] = [
  { purchaseReq: '10045821', material: '20004523', materialDesc: 'MECHANICAL SEAL CAR/SIC/VITON 45MM CARTRIDGE', qtyRequested: 2, uom: 'SET', reqDate: '10-Agu-26', requisitioner: 'RENHAR' },
  { purchaseReq: '10045830', material: '20004526', materialDesc: 'COUPLING INSERT ROTEX GR-42 PUR 98 SHORE', qtyRequested: 4, uom: 'PC', reqDate: '12-Agu-26', requisitioner: 'RENHAR' },
  { purchaseReq: '10045890', material: '20004533', materialDesc: 'GLAND PACKING PTFE GRAPHITE 12.7MM (1/2 INCH)', qtyRequested: 10, uom: 'KG', reqDate: '15-Agu-26', requisitioner: 'RENPRO' },
  { purchaseReq: '10046011', material: '4002470', materialDesc: 'SEAL,MECH:SGL;CART;3.5IN;SIC/SIC/VITON', qtyRequested: 2, uom: 'SET', reqDate: '18-Agu-26', requisitioner: 'RENHAR' },
  { purchaseReq: '10046102', material: '6014418', materialDesc: 'TRANSMITTER,PRESS:4-20MA;0-10BAR;HART;316SS', qtyRequested: 1, uom: 'EA', reqDate: '20-Agu-26', requisitioner: 'INSTRUMENT' },
  { purchaseReq: '10046188', material: '6039912', materialDesc: 'SOLENOID,VALVE:24VDC;3/2WAY;EXD;ASCO 8320', qtyRequested: 2, uom: 'EA', reqDate: '22-Agu-26', requisitioner: 'LISTRIK' }
];

/**
 * Master Reference Data for SAP ME2N (Purchase Orders / PO)
 * Live snapshot matching Pusri Holding Open Commitments
 */
export const SAP_ME2N_DATABASE: SapMe2nRecord[] = [
  { purchasingDocs: '4500098214', material: '20004524', materialDesc: 'O-RING FKM 75 SHORE 65X3.5MM', orderQty: 20, orderUnit: 'EA', netPriceIdr: 45000, vendorName: 'PT SEALSINDO UTAMA' },
  { purchasingDocs: '4500098310', material: '20004528', materialDesc: 'STUD BOLT ASTM A193 B7 WITH 2 NUTS 2H 5/8X90', orderQty: 24, orderUnit: 'SET', netPriceIdr: 125000, vendorName: 'PT BAUT FASTENER NUSANTARA' },
  { purchasingDocs: '4500098401', material: '20004537', materialDesc: 'TEMPERATURE TRANSMITTER PT100 4-20MA HART', orderQty: 2, orderUnit: 'PC', netPriceIdr: 18500000, vendorName: 'PT YOKOGAWA INDONESIA' },
  { purchasingDocs: '4500098550', material: '20004540', materialDesc: 'KEY SHAFT PARALLEL DIN 6885A 14X9X80MM', orderQty: 5, orderUnit: 'PC', netPriceIdr: 85000, vendorName: 'PT TEKNIK PRESISI MAKMUR' },
  { purchasingDocs: '5500039761', material: '6093115', materialDesc: 'GASKET,INS:SET;1/2IN;150LB;RTJ;PHENOLIC', orderQty: 10, orderUnit: 'SET', netPriceIdr: 1450000, vendorName: 'PT GASKET INDONESIA' },
  { purchasingDocs: '4500098801', material: '6011922', materialDesc: 'VALVE,GATE:FLG;4IN;300LB;WCB;TRIM 8;OS&Y', orderQty: 2, orderUnit: 'PC', netPriceIdr: 24000000, vendorName: 'PT VALVE UTAMA TEKNIK' }
];

/**
 * Default Reference Data for SAP MB25 (Material Reservations)
 * Dapat diperbarui kapan saja dengan upload / paste data MB25 terbaru dari SAP
 */
export const SAP_MB25_DATABASE: SapMb25Record[] = [];

export interface ApplyExtractionResult {
  records: PRIdentificationRecord[];
  totalUpdated: number;
  mb52Matches: number;
  me5aMatches: number;
  me2nMatches: number;
  mb25Matches: number;
  summaryDetails: {
    qohRule: string;
    prRule: string;
    poRule: string;
    mb25Rule: string;
  };
}

/**
 * Regenerates the standardized analysis points for PR Identification
 */
export function recalculateAnalysisPoints(
  revisi: string,
  noDof: string,
  kodeDof: string,
  tanggalSurat: string,
  qor: number,
  uom: string,
  qoh: number,
  agreement: string,
  qtyPr: number,
  qtyPo: number,
  noPr?: string,
  noPo?: string,
  noReservasi?: string
): string[] {
  const points: string[] = [];

  // Point 1: Spec revision status
  if (revisi === 'X' || revisi === 'YES' || revisi === 'Ya') {
    points.push('Terdapat revisi spesifikasi teknis (X)');
  } else {
    points.push('Spesifikasi sesuai standar tanpa revisi (-)');
  }

  // Point 2: Last requirement
  const dofPart = noDof ? `No DOF ${noDof}` : 'No DOF -';
  const kodePart = kodeDof ? `, Kode ${kodeDof}` : '';
  const tglPart = tanggalSurat ? `, Surat Tanggal ${tanggalSurat}` : '';
  const qtyPart = `, Qty ${qor} ${uom}`;
  points.push(`Last Requirement: ${dofPart}${kodePart}${tglPart}${qtyPart}`);

  // Point 3: QOH (from MB52 UNRESTRICTED)
  points.push(`QOH: ${qoh} ${uom}`);

  // Point 4: Agreement
  if (agreement && agreement !== '-' && agreement.trim() !== '') {
    points.push(`Agreement: ${agreement}`);
  } else {
    points.push('Agreement: -');
  }

  // Point 5: PR Berjalan (from ME5A/ME54 QTY REQUESTED)
  if (qtyPr > 0) {
    points.push(`PR Berjalan: ${qtyPr} ${uom}${noPr && noPr !== '-' ? ` (No: ${noPr})` : ''}`);
  } else {
    points.push('PR Berjalan: PR=0');
  }

  // Point 6: PO Berjalan (from ME2N ORDER QTY)
  if (qtyPo > 0) {
    points.push(`PO Berjalan: ${qtyPo} ${uom}${noPo && noPo !== '-' ? ` (No: ${noPo})` : ''}`);
  } else {
    points.push('PO Berjalan: PO=0');
  }

  // Point 7: No Reservasi (from MB25)
  if (noReservasi && noReservasi.trim() !== '' && noReservasi.trim() !== '-') {
    points.push(`No Reservasi (MB25): ${noReservasi.trim()}`);
  }

  return points;
}

/**
 * Core Rule Execution Engine:
 * 1. QOH: from MB52 -> takes UNRESTRICTED and BASE UNIT OF MEASUREMENT
 * 2. PR: from ME54 / ME5A -> takes PURCHASE REQ, QTY REQUESTED, UOM
 * 3. PO: from ME2N -> takes PURCHASING DOCS, ORDER QTY, ORDER UNIT
 * 4. Reservasi: from MB25 -> takes RESERVATION (No Reservasi) matched by Material (+ Order/Plant priority)
 */
export function applySapExtractionRules(
  currentRecords: PRIdentificationRecord[],
  customMb52?: SapMb52Record[],
  customMe5a?: SapMe5aRecord[],
  customMe2n?: SapMe2nRecord[],
  customMb25?: SapMb25Record[]
): ApplyExtractionResult {
  const mb52List = customMb52 && customMb52.length > 0 ? customMb52 : SAP_MB52_DATABASE;
  const me5aList = customMe5a && customMe5a.length > 0 ? customMe5a : SAP_ME5A_DATABASE;
  const me2nList = customMe2n && customMe2n.length > 0 ? customMe2n : SAP_ME2N_DATABASE;
  const mb25List = customMb25 && customMb25.length > 0 ? customMb25 : SAP_MB25_DATABASE;

  // Build lookup maps by material code / number
  const mb52Map = new Map<string, SapMb52Record>();
  mb52List.forEach((item) => {
    if (item.material) {
      const key = item.material.trim().toLowerCase();
      const prev = mb52Map.get(key);
      if (prev) {
        // Aggregate unrestricted stock if multiple storage locations exist for same material
        mb52Map.set(key, {
          ...prev,
          unrestricted: (Number(prev.unrestricted) || 0) + (Number(item.unrestricted) || 0),
        });
      } else {
        mb52Map.set(key, item);
      }
    }
  });

  const me5aMap = new Map<string, SapMe5aRecord[]>();
  me5aList.forEach((item) => {
    if (item.material) {
      const key = item.material.trim().toLowerCase();
      const list = me5aMap.get(key) || [];
      list.push(item);
      me5aMap.set(key, list);
    }
  });

  const me2nMap = new Map<string, SapMe2nRecord[]>();
  me2nList.forEach((item) => {
    if (item.material) {
      const key = item.material.trim().toLowerCase();
      const list = me2nMap.get(key) || [];
      list.push(item);
      me2nMap.set(key, list);
    }
  });

  const mb25Map = new Map<string, SapMb25Record[]>();
  mb25List.forEach((item) => {
    if (item.material) {
      const key = item.material.trim().toLowerCase();
      const list = mb25Map.get(key) || [];
      list.push(item);
      mb25Map.set(key, list);
    }
  });

  let mb52Matches = 0;
  let me5aMatches = 0;
  let me2nMatches = 0;
  let mb25Matches = 0;
  let totalUpdated = 0;

  const updatedRecords: PRIdentificationRecord[] = currentRecords.map((rec) => {
    const rawMatKey = (rec.matcode || (rec as any).materialNo || '').trim().toLowerCase();
    const recOrder = (rec.noOrder || '').trim().toLowerCase();

    let newQoh = rec.qoh ?? 0;
    let newUom = rec.uom || 'EA';
    let newQtyPr = rec.qtyPr ?? 0;
    let newNoPr = rec.noPr || '';
    let newQtyPo = rec.qtyPo ?? 0;
    let newNoPo = rec.noPo || '';
    let newPrPoJalan = rec.prPoJalan || '-';
    let newNoReservasi = rec.noReservasi || '';

    let changed = false;

    // 1. RULE QOH: MB52 (UNRESTRICTED, BASE UNIT OF MEASUREMENT)
    if (rawMatKey && mb52Map.has(rawMatKey)) {
      const mb52Data = mb52Map.get(rawMatKey)!;
      newQoh = Number(mb52Data.unrestricted) || 0;
      if (mb52Data.baseUnitOfMeasurement) {
        newUom = mb52Data.baseUnitOfMeasurement;
      }
      mb52Matches++;
      changed = true;
    }

    // 2. RULE PR: ME54 / ME5A (PURCHASE REQ, QTY REQUESTED, UOM)
    if (rawMatKey && me5aMap.has(rawMatKey)) {
      const me5aRows = me5aMap.get(rawMatKey)!;
      const totalQtyPr = me5aRows.reduce((s, r) => s + (Number(r.qtyRequested) || 0), 0);
      const prNums = Array.from(new Set(me5aRows.map(r => r.purchaseReq?.trim()).filter(Boolean)));
      newQtyPr = totalQtyPr;
      newNoPr = prNums.join(', ');
      if (me5aRows[0]?.uom) {
        newUom = me5aRows[0].uom;
      }
      newPrPoJalan = newNoPr ? `PR:${newNoPr}` : newPrPoJalan;
      me5aMatches++;
      changed = true;
    }

    // 3. RULE PO: ME2N (PURCHASING DOCS, ORDER QTY, ORDER UNIT)
    if (rawMatKey && me2nMap.has(rawMatKey)) {
      const me2nRows = me2nMap.get(rawMatKey)!;
      const totalQtyPo = me2nRows.reduce((s, r) => s + (Number(r.orderQty) || 0), 0);
      const poNums = Array.from(new Set(me2nRows.map(r => r.purchasingDocs?.trim()).filter(Boolean)));
      newQtyPo = totalQtyPo;
      newNoPo = poNums.join(', ');
      if (me2nRows[0]?.orderUnit) {
        newUom = me2nRows[0].orderUnit;
      }
      newPrPoJalan = newNoPo ? `PO:${newNoPo}` : newPrPoJalan;
      me2nMatches++;
      changed = true;
    }

    // 4. RULE RESERVASI: MB25 (RESERVATION -> noReservasi)
    if (rawMatKey && mb25Map.has(rawMatKey)) {
      const mb25Rows = mb25Map.get(rawMatKey)!;
      // Prefer exact order match if noOrder is specified on both sides
      const orderMatched = recOrder && recOrder !== '-'
        ? mb25Rows.filter(r => r.orderNo && r.orderNo.trim().toLowerCase() === recOrder)
        : [];
      const chosenRows = orderMatched.length > 0 ? orderMatched : mb25Rows;
      const resNums = Array.from(new Set(chosenRows.map(r => r.reservation?.trim()).filter(Boolean)));
      if (resNums.length > 0) {
        newNoReservasi = resNums.join(', ');
        mb25Matches++;
        changed = true;
      }
    }

    if (changed) {
      totalUpdated++;
    }

    // Recalculate analysis points
    const recalculatedAnalysis = recalculateAnalysisPoints(
      rec.revisi || '-',
      rec.noDof,
      rec.kodeDof,
      rec.tanggalSurat,
      rec.qor,
      newUom,
      newQoh,
      rec.agreement || '-',
      newQtyPr,
      newQtyPo,
      newNoPr,
      newNoPo,
      newNoReservasi
    );

    return {
      ...rec,
      qoh: newQoh,
      uom: newUom,
      qtyPr: newQtyPr,
      qtyPo: newQtyPo,
      prPoJalan: newPrPoJalan,
      noPr: newNoPr,
      noPo: newNoPo,
      noReservasi: newNoReservasi,
      hasilIdentifikasi: recalculatedAnalysis,
    };
  });

  return {
    records: updatedRecords,
    totalUpdated,
    mb52Matches,
    me5aMatches,
    me2nMatches,
    mb25Matches,
    summaryDetails: {
      qohRule: 'MB52 -> UNRESTRICTED & BASE UNIT OF MEASUREMENT',
      prRule: 'ME54 / ME5A -> PURCHASE REQ, QTY REQUESTED & UOM',
      poRule: 'ME2N -> PURCHASING DOCS, ORDER QTY & ORDER UNIT',
      mb25Rule: 'MB25 -> RESERVATION (NO RESERVASI)',
    },
  };
}
