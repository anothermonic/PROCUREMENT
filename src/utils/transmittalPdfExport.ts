/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { PRIdentificationRecord } from '../data/procurementRecords';
import { generateSuggestionDetails } from './procurementSuggestions';

export interface TransmittalPdfMeta {
  noMr: string;
  kodeMr: string;
  kodeDof?: string;
  tanggalSurat: string;
  requestor: string;
  plant: string;
  userName?: string;
}

/**
 * Export formal Transmittal Permintaan PR document to PDF
 */
export function exportTransmittalToPdf(
  records: PRIdentificationRecord[],
  meta: TransmittalPdfMeta
) {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Header banner / title
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(14, 10, pageWidth - 28, 20, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('MEMORANDUM TRANSMITTAL PERMINTAAN PURCHASE REQUISITION (PR)', 18, 19);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text('PT PUPUK SRIWIDJAJA PALEMBANG - SISTEM IDENTIFIKASI & PENGADAAN MATERIAL MRO', 18, 25);

  // Metadata block
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text(`No. Transmittal / MR : ${meta.noMr || 'PSP/MR/2026'}`, 14, 36);
  doc.text(`Kode DOF             : ${records[0]?.kodeDof || 'F/PL/F2032/IT/2026'}`, 14, 41);
  doc.text(`Tanggal              : ${meta.tanggalSurat || records[0]?.tanggalSurat || '15-Jan-2026'}`, 14, 46);

  doc.text(`Requestor / Unit     : ${meta.requestor || records[0]?.requestor || 'RENHAR'}`, pageWidth / 2, 36);
  doc.text(`Plant / Area Operasi : ${meta.plant || records[0]?.plant || 'Pusri PIIB'}`, pageWidth / 2, 41);

  // Divider
  doc.setDrawColor(203, 213, 225);
  doc.line(14, 48, pageWidth - 14, 48);

  // Table Data Preparation
  const tableData = records.map((rec, index) => {
    const sugg = generateSuggestionDetails(
      rec.qor,
      rec.qoh,
      rec.qtyPr,
      rec.qtyPo,
      rec.uom
    );

    const usulanQty = rec.qoh > 0 ? sugg.sisaPr : sugg.safeQor;
    const dOfCode = rec.kodeDof || rec.kodeMr || meta.kodeDof || records[0]?.kodeDof || 'PSP/MR/2026';
    const eqText = rec.equipment && rec.equipment !== '-' ? rec.equipment : '-';

    return [
      (index + 1).toString(),
      rec.matcode,
      rec.desc,
      `${rec.plant}\n${eqText !== '-' ? `Eq: ${eqText}` : '-'}`,
      rec.noOrder || '-',
      rec.tglButuh || '-',
      `${rec.qor} ${rec.uom}`,
      `${rec.qoh}`,
      rec.qtyPr > 0 ? `No: ${rec.noPr || '-'}\nQty: ${rec.qtyPr}` : '-',
      rec.qtyPo > 0 ? `No: ${rec.noPo || '-'}\nQty: ${rec.qtyPo}` : '-',
      `${dOfCode}\nQty: ${usulanQty} ${rec.uom}`,
    ];
  });

  autoTable(doc, {
    startY: 51,
    head: [[
      'No',
      'Matcode',
      'Deskripsi Material',
      'Plant/Equipment',
      'No Order',
      'Tgl Butuh',
      'QOR',
      'QOH',
      'PR Jalan',
      'PO Jalan',
      'Permintaan PR',
    ]],
    body: tableData,
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: 2.5,
      valign: 'middle',
      textColor: [15, 23, 42],
    },
    headStyles: {
      fillColor: [16, 185, 129], // emerald-600
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 9 },
      1: { halign: 'center', fontStyle: 'bold', cellWidth: 22 },
      2: { cellWidth: 'auto' },
      3: { cellWidth: 28 },
      4: { halign: 'center', cellWidth: 25 },
      5: { halign: 'center', fontStyle: 'bold', cellWidth: 22 },
      6: { halign: 'center', fontStyle: 'bold', cellWidth: 18 },
      7: { halign: 'center', fontStyle: 'bold', cellWidth: 16 },
      8: { halign: 'center', cellWidth: 24 },
      9: { halign: 'center', cellWidth: 24 },
      10: { halign: 'center', fontStyle: 'bold', cellWidth: 32 },
    },
    didDrawPage: (data) => {
      // Footer page number
      const str = `Halaman ${doc.getNumberOfPages()}`;
      doc.setFontSize(8);
      doc.setTextColor(100);
      doc.text(str, pageWidth - 30, pageHeight - 8);
    },
  });

  // Calculate final Y position after table
  const finalY = (doc as any).lastAutoTable ? (doc as any).lastAutoTable.finalY : 160;

  // If table fits on page with space for signatures, draw them; otherwise add page
  let sigY = finalY + 12;
  if (sigY + 35 > pageHeight) {
    doc.addPage();
    sigY = 20;
  }

  // Summary box
  const totalQor = records.reduce((sum, r) => sum + r.qor, 0);
  const totalUsulan = records.reduce((sum, r) => {
    const s = generateSuggestionDetails(r.qor, r.qoh, r.qtyPr, r.qtyPo, r.uom);
    return sum + (r.qoh > 0 ? s.sisaPr : s.safeQor);
  }, 0);

  doc.setFillColor(241, 245, 249); // slate-100
  doc.rect(14, sigY - 7, pageWidth - 28, 8, 'F');
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59);
  doc.text(
    `Rekapitulasi: Total ${records.length} Matcode Permintaan | Total QOR: ${totalQor} | Total Usulan PR: ${totalUsulan} | Efisiensi QOH: ${Math.max(0, totalQor - totalUsulan)} Unit`,
    18,
    sigY - 2
  );

  sigY += 3;

  // Suggestion Pedoman Pengadaan Box (Pengganti TTD)
  let boxY = sigY;
  const boxX = 14;
  const boxW = pageWidth - 28;
  const boxH = 36;

  if (boxY + boxH > pageHeight - 10) {
    doc.addPage();
    boxY = 16;
  }

  // Container styling
  doc.setFillColor(248, 250, 252); // slate-50
  doc.setDrawColor(203, 213, 225); // slate-300
  doc.roundedRect(boxX, boxY, boxW, boxH, 1.5, 1.5, 'FD');

  // Header banner for Suggestion
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(boxX, boxY, boxW, 5.5, 'F');
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text('SUGGESTION:', boxX + 4, boxY + 4);

  // Body content
  doc.setFontSize(7.5);
  doc.setTextColor(30, 41, 59);

  let lineY = boxY + 9.5;
  doc.setFont('helvetica', 'bold');
  doc.text('1. Pemanfaatan QOH Gudang:', boxX + 4, lineY);
  doc.setFont('helvetica', 'normal');
  doc.text(
    'Bila terdapat QOH disarankan memanfaatkan QOH yang ada.',
    boxX + 48,
    lineY
  );

  lineY += 4.8;
  doc.setFont('helvetica', 'bold');
  doc.text('2. PR / PO Berjalan:', boxX + 4, lineY);
  doc.setFont('helvetica', 'normal');

  const prPoBulletPoints1 = [
    'BILA TERDAPAT PR BERJALAN/PO BERJALAN AGAR DAPAT DIKONFIRMASI TERLEBIH DAHULU KE REQUESTER APAKAH PR/PO BERJALAN TERSEBUT SUDAH MEMENUHI KEBUTUHAN. QUANTITY PR MENYESUAIKAN SISA KEKURANGAN.',
    'BILA HASIL KONFIRMASI TETAP MEMAKAI PR/PO BERJALAN AGAR DAPAT DIKONFIRMASI KE DEPARTEMEN PENGADAAN BARANG APAKAH PR/PO BERJALAN TSB MASIH VALID.',
    'BILA HASIL KONFIRMASI TETAP DILANJUTKAN MAKA PENERBITAN PR SESUAI DENGAN QOR YG DIMINTA.',
  ];

  prPoBulletPoints1.forEach((point) => {
    const wrapped = doc.splitTextToSize(`• ${point}`, boxW - 52);
    doc.text(wrapped, boxX + 48, lineY);
    lineY += wrapped.length * 3.4 + 1.2;
  });

  // Save the PDF
  const filename = `Transmittal_Permintaan_PR_${meta.noMr || 'MR'}_${Date.now()}.pdf`;
  doc.save(filename);
}

/**
 * Export Surat Hasil Identifikasi Permintaan PR document to PDF
 */
export function exportSuratIdentifikasiPdf(
  records: PRIdentificationRecord[],
  meta: {
    tanggalSurat: string;
    noSurat?: string;
    noDof?: string;
    kodeDof?: string;
    plant?: string;
    requestor?: string;
    userName?: string;
  }
) {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Header banner / title
  doc.setFillColor(6, 78, 59); // emerald-900
  doc.rect(14, 10, pageWidth - 28, 22, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('SURAT HASIL IDENTIFIKASI PERMINTAAN PURCHASE REQUISITION (PR)', 18, 19);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text('SUMBER DATA: KERTAS KERJA TRANSMITTAL PENGADAAN MATERIAL MRO - PT PUPUK SRIWIDJAJA', 18, 26);

  // Metadata block
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  const displayNoSurat = meta.noSurat || meta.noDof || records[0]?.noSurat || records[0]?.noDof || '-';
  doc.text(`No. Surat Permintaan : ${displayNoSurat}`, 14, 38);
  doc.text(`Tanggal Surat        : ${meta.tanggalSurat || records[0]?.tanggalSurat || '-'}`, 14, 43);
  doc.text(`Kode DOF / Ref       : ${meta.kodeDof || records[0]?.kodeDof || '-'}`, 14, 48);

  doc.text(`Unit Peminta / Req   : ${meta.requestor || records[0]?.requestor || 'RENHAR'}`, pageWidth / 2, 38);
  doc.text(`Plant / Area Operasi : ${meta.plant || records[0]?.plant || 'Pusri PIIB'}`, pageWidth / 2, 43);
  doc.text(`Total Permintaan     : ${records.length} Item Material (Kertas Kerja Transmittal)`, pageWidth / 2, 48);

  // Divider
  doc.setDrawColor(203, 213, 225);
  doc.line(14, 52, pageWidth - 14, 52);

  // Table Data Preparation
  const tableData = records.map((rec, index) => {
    const sugg = generateSuggestionDetails(
      rec.qor,
      rec.qoh,
      rec.qtyPr,
      rec.qtyPo,
      rec.uom
    );

    const usulanQty = rec.qoh > 0 ? sugg.sisaPr : sugg.safeQor;

    return [
      (index + 1).toString(),
      rec.matcode,
      `${rec.desc}\nOrder: ${rec.noOrder || '-'} | Eq: ${rec.equipment || '-'}`,
      `${rec.qor} ${rec.uom}`,
      `${rec.qoh} ${rec.uom}`,
      rec.qtyPr > 0 ? `No: ${rec.noPr || '-'}\nQty: ${rec.qtyPr}` : '0',
      rec.qtyPo > 0 ? `No: ${rec.noPo || '-'}\nQty: ${rec.qtyPo}` : '0',
      rec.tglButuh || '-',
      `${usulanQty} ${rec.uom}`,
      rec.hasilIdentifikasi?.[0] || 'Sesuai Spesifikasi',
    ];
  });

  autoTable(doc, {
    startY: 55,
    head: [[
      'No',
      'Matcode',
      'Deskripsi Material & Order',
      'QOR',
      'QOH (MB52)',
      'PR Jalan',
      'PO Jalan',
      'Tgl Butuh',
      'Usulan PR',
      'Catatan / Status',
    ]],
    body: tableData,
    theme: 'grid',
    styles: {
      fontSize: 8,
      cellPadding: 2.2,
      valign: 'middle',
      textColor: [15, 23, 42],
    },
    headStyles: {
      fillColor: [5, 150, 105], // emerald-600
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    columnStyles: {
      0: { halign: 'center', cellWidth: 8 },
      1: { halign: 'center', fontStyle: 'bold', cellWidth: 24 },
      2: { cellWidth: 'auto' },
      3: { halign: 'center', fontStyle: 'bold', cellWidth: 18 },
      4: { halign: 'center', fontStyle: 'bold', cellWidth: 18 },
      5: { halign: 'center', cellWidth: 22 },
      6: { halign: 'center', cellWidth: 22 },
      7: { halign: 'center', cellWidth: 20 },
      8: { halign: 'center', fontStyle: 'bold', cellWidth: 28 },
      9: { cellWidth: 32 },
    },
    didDrawPage: (data) => {
      const str = `Halaman ${doc.getNumberOfPages()}`;
      doc.setFontSize(8);
      doc.setTextColor(100);
      doc.text(str, pageWidth - 30, pageHeight - 8);
    },
  });

  const finalY = (doc as any).lastAutoTable ? (doc as any).lastAutoTable.finalY : 160;

  let sigY = finalY + 10;
  if (sigY + 35 > pageHeight) {
    doc.addPage();
    sigY = 20;
  }

  // Summary box
  const totalQor = records.reduce((sum, r) => sum + r.qor, 0);
  const totalUsulan = records.reduce((sum, r) => {
    const s = generateSuggestionDetails(r.qor, r.qoh, r.qtyPr, r.qtyPo, r.uom);
    return sum + (r.qoh > 0 ? s.sisaPr : s.safeQor);
  }, 0);

  doc.setFillColor(240, 253, 244); // emerald-50
  doc.rect(14, sigY - 6, pageWidth - 28, 8, 'F');
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(6, 78, 59);
  doc.text(
    `Kesimpulan Identifikasi: ${records.length} Item Permintaan Surat | Total QOR: ${totalQor} | Total Usulan Terbit PR: ${totalUsulan} | Penghematan Stok (QOH): ${Math.max(0, totalQor - totalUsulan)} Unit`,
    18,
    sigY - 1
  );

  sigY += 3;

  // Suggestion Pedoman Pengadaan Box (Pengganti TTD)
  let boxY = sigY;
  const boxX = 14;
  const boxW = pageWidth - 28;
  const boxH = 36;

  if (boxY + boxH > pageHeight - 10) {
    doc.addPage();
    boxY = 16;
  }

  // Container styling
  doc.setFillColor(240, 253, 244); // emerald-50
  doc.setDrawColor(167, 243, 208); // emerald-200
  doc.roundedRect(boxX, boxY, boxW, boxH, 1.5, 1.5, 'FD');

  // Header banner for Suggestion
  doc.setFillColor(6, 78, 59); // emerald-900
  doc.rect(boxX, boxY, boxW, 5.5, 'F');
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text('SUGGESTION:', boxX + 4, boxY + 4);

  // Body content
  doc.setFontSize(7.5);
  doc.setTextColor(30, 41, 59);

  let lineY = boxY + 9.5;
  doc.setFont('helvetica', 'bold');
  doc.text('1. Pemanfaatan QOH Gudang:', boxX + 4, lineY);
  doc.setFont('helvetica', 'normal');
  doc.text(
    'Bila terdapat QOH disarankan memanfaatkan QOH yang ada.',
    boxX + 48,
    lineY
  );

  lineY += 4.8;
  doc.setFont('helvetica', 'bold');
  doc.text('2. PR / PO Berjalan:', boxX + 4, lineY);
  doc.setFont('helvetica', 'normal');

  const prPoBulletPoints2 = [
    'BILA TERDAPAT PR BERJALAN/PO BERJALAN AGAR DAPAT DIKONFIRMASI TERLEBIH DAHULU KE REQUESTER APAKAH PR/PO BERJALAN TERSEBUT SUDAH MEMENUHI KEBUTUHAN. QUANTITY PR MENYESUAIKAN SISA KEKURANGAN.',
    'BILA HASIL KONFIRMASI TETAP MEMAKAI PR/PO BERJALAN AGAR DAPAT DIKONFIRMASI KE DEPARTEMEN PENGADAAN BARANG APAKAH PR/PO BERJALAN TSB MASIH VALID.',
    'BILA HASIL KONFIRMASI TETAP DILANJUTKAN MAKA PENERBITAN PR SESUAI DENGAN QOR YG DIMINTA.',
  ];

  prPoBulletPoints2.forEach((point) => {
    const wrapped = doc.splitTextToSize(`• ${point}`, boxW - 52);
    doc.text(wrapped, boxX + 48, lineY);
    lineY += wrapped.length * 3.4 + 1.2;
  });

  // Save the PDF
  const cleanDate = (meta.tanggalSurat || 'Surat').replace(/[^a-zA-Z0-9]/g, '_');
  const filename = `Surat_Identifikasi_PR_${cleanDate}_${Date.now()}.pdf`;
  doc.save(filename);
}
