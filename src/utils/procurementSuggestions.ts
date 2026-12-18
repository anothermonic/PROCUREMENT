/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Helper for structured suggestion and decision workflow strictly adhering to procurement rules:
// - Bila terdapat QOH disarankan memanfaatkan QOH yang ada, qty penerbitan PR disarankan sisa (QOR-QOH), JIKA MINUS = 0.
// - Bila terdapat PR berjalan/PO berjalan agar dapat dikonfirmasi terlebih dahulu ke requester apakah PR/PO berjalan tersebut sudah memenuhi kebutuhan. Quantity PR menyesuaikan sisa kekurangan.
//   * Bila hasil konfirmasi tetap memakai PR/PO berjalan agar dapat dikonfirmasi ke Departemen Pengadaan Barang apakah PR/PO berjalan tsb masih valid.
//   * Bila hasil konfirmasi tetap dilanjutkan maka penerbitan PR sesuai dengan QOR yg diminta.

export interface SuggestionDetails {
  safeQor: number;
  safeQoh: number;
  safePr: number;
  safePo: number;
  sisaPr: number;
  hasPrPo: boolean;
  hasPr: boolean;
  hasPo: boolean;
  prPoDetail: string;
  qohSuggestion: string;
  prPoMainNotice: string | null;
  prPoSubPoints: string[];
  fullSummaryText: string;
}

export function generateSuggestionDetails(
  qor: number,
  qoh: number,
  qtyPr: number = 0,
  qtyPo: number = 0,
  uom: string = 'EA'
): SuggestionDetails {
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
  // "bila terdapat QOH disarankan memanfaatkan QOH yang ada."
  const qohSuggestion = safeQoh > 0
    ? `Bila terdapat QOH (${safeQoh} ${uom}) disarankan memanfaatkan QOH yang ada.`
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
}

export function generateAnalysisPoints(
  revisi: string = '-',
  noDof: string = '-',
  kodeDof: string = '-',
  tanggalSurat: string = '-',
  qor: number = 0,
  uom: string = 'EA',
  qoh: number = 0,
  agreement: string = '-',
  qtyPr: number = 0,
  qtyPo: number = 0,
  noPr?: string,
  noPo?: string,
  noReservasi?: string
): string[] {
  const points: string[] = [];

  // 1. Ada revisi atau tidak
  if (revisi && revisi !== '-' && revisi.toLowerCase() !== 'tidak' && revisi.toLowerCase() !== 'no') {
    points.push(`Terdapat revisi spesifikasi teknis (${revisi})`);
  } else {
    points.push('Tidak ada permintaan revisi spesifikasi');
  }

  // 2. Last requirement (bila ada tampilkan no dof, kode dof, tanggal surat, qty)
  if (noDof && noDof !== '-') {
    points.push(`Last Requirement: No DOF ${noDof}, Kode ${kodeDof}, Surat Tanggal ${tanggalSurat}, Qty ${qor} ${uom}`);
  } else {
    points.push('Last Requirement: -');
  }

  // 3. QOH (jika ada tampilkan qty) (jika tidak ada = 0)
  if (qoh > 0) {
    points.push(`QOH: ${qoh} ${uom}`);
  } else {
    points.push('QOH: 0');
  }

  // 4. Agreement
  if (agreement && agreement !== '-') {
    points.push(`Agreement: ${agreement}`);
  } else {
    points.push('Agreement: -');
  }

  // 5. PR Berjalan (jika ada tampilkan qty & no) (PR=0)
  if (qtyPr > 0) {
    points.push(`PR Berjalan: ${qtyPr} ${uom}${noPr && noPr !== '-' ? ` (No: ${noPr})` : ''}`);
  } else {
    points.push('PR Berjalan: PR=0');
  }

  // 6. PO berjalan (jika ada tampilkan qty & no) jika tidak ada = 0 (PO=0)
  if (qtyPo > 0) {
    points.push(`PO Berjalan: ${qtyPo} ${uom}${noPo && noPo !== '-' ? ` (No: ${noPo})` : ''}`);
  } else {
    points.push('PO Berjalan: PO=0');
  }

  // 7. No Reservasi (MB25) bila tersedia
  if (noReservasi && noReservasi.trim() !== '' && noReservasi.trim() !== '-') {
    points.push(`No Reservasi (MB25): ${noReservasi.trim()}`);
  }

  return points;
}

/**
 * Menghasilkan 3 poin rekomendasi / suggestion pengadaan per matcode / item:
 * 1. Pemanfaatan QOH (tanpa 'qty penerbitan pr disarankan sisa QOR-QOH JIKA MINUS=0' sesuai instruksi user)
 * 2. Konfirmasi PR berjalan / PO berjalan ke Requester & kuantitas PR
 * 3. Konfirmasi validitas ke Departemen Pengadaan & penerbitan PR jika dilanjutkan
 */
export function getItemSuggestionThreePoints(rec: {
  qor: number;
  qoh?: number;
  qtyPr?: number;
  qtyPo?: number;
  noPr?: string;
  noPo?: string;
  uom?: string;
}): string[] {
  const safeQor = Math.max(0, rec.qor || 0);
  const safeQoh = Math.max(0, rec.qoh || 0);
  const safePr = Math.max(0, rec.qtyPr || 0);
  const safePo = Math.max(0, rec.qtyPo || 0);
  const uom = rec.uom || 'EA';

  const prPoParts: string[] = [];
  if (safePr > 0) prPoParts.push(`PR Berjalan (${safePr} ${uom}${rec.noPr ? ` No: ${rec.noPr}` : ''})`);
  if (safePo > 0) prPoParts.push(`PO Berjalan (${safePo} ${uom}${rec.noPo ? ` No: ${rec.noPo}` : ''})`);
  const prPoInfo = prPoParts.length > 0 ? prPoParts.join(' dan ') : '';

  // Poin 1: Pemanfaatan QOH
  const point1 = safeQoh > 0
    ? `Bila terdapat QOH disarankan memanfaatkan QOH yang ada (Terdapat QOH ${safeQoh} ${uom} di gudang).`
    : `Bila terdapat QOH disarankan memanfaatkan QOH yang ada (Stok QOH saat ini: 0 ${uom}, gudang kosong).`;

  // Poin 2: Konfirmasi PR / PO Berjalan
  const point2 = safePr > 0 || safePo > 0
    ? `BILA TERDAPAT PR BERJALAN/PO BERJALAN (${prPoInfo}) AGAR DAPAT DIKONFIRMASI TERLEBIH DAHULU KE REQUESTER APAKAH PR/PO BERJALAN TERSEBUT SUDAH MEMENUHI KEBUTUHAN. QUANTITY PR MENYESUAIKAN SISA KEKURANGAN.`
    : `BILA TERDAPAT PR BERJALAN/PO BERJALAN AGAR DAPAT DIKONFIRMASI TERLEBIH DAHULU KE REQUESTER APAKAH PR/PO BERJALAN TERSEBUT SUDAH MEMENUHI KEBUTUHAN. QUANTITY PR MENYESUAIKAN SISA KEKURANGAN (Kondisi saat ini: tidak terdapat PR maupun PO berjalan).`;

  // Poin 3: Hasil konfirmasi validasi Departemen Pengadaan & kelanjutan PR
  const point3 = `BILA HASIL KONFIRMASI TETAP MEMAKAI PR/PO BERJALAN AGAR DAPAT DIKONFIRMASI KE DEPARTEMEN PENGADAAN BARANG APAKAH PR/PO BERJALAN TSB MASIH VALID. BILA HASIL KONFIRMASI TETAP DILANJUTKAN MAKA PENERBITAN PR SESUAI DENGAN QOR YG DIMINTA (${safeQor} ${uom}).`;

  return [point1, point2, point3];
}

