/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Convert Indonesian date string (e.g. '31-Des-26', '15-Jan-2025') or ISO string to 'YYYY-MM-DD'
 */
export function parseToDateInputValue(dateStr: string): string {
  if (!dateStr || dateStr === '-' || dateStr.toLowerCase().includes('asap')) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) return dateStr.trim();

  const monthMap: Record<string, string> = {
    jan: '01', feb: '02', mar: '03', apr: '04', mei: '05', may: '05',
    jun: '06', jul: '07', agu: '08', ags: '08', aug: '08', sep: '09',
    okt: '10', oct: '10', nov: '11', des: '12', dec: '12'
  };

  const parts = dateStr.trim().split(/[-/\s]/);
  if (parts.length === 3) {
    const day = parts[0].padStart(2, '0');
    const monKey = parts[1].toLowerCase().slice(0, 3);
    const month = monthMap[monKey] || '01';
    let year = parts[2];
    if (year.length === 2) {
      year = parseInt(year, 10) > 50 ? `19${year}` : `20${year}`;
    }
    return `${year}-${month}-${day}`;
  }
  return '';
}

/**
 * Convert 'YYYY-MM-DD' date value back to Indonesian format (e.g. '31-Des-26')
 */
export function formatFromDateInput(isoDate: string): string {
  if (!isoDate) return '';
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const parts = isoDate.split('-');
  if (parts.length === 3) {
    const year = parts[0];
    const monthIdx = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    const monthStr = monthNames[monthIdx] || parts[1];
    return `${day < 10 ? '0' + day : day}-${monthStr}-${year.length === 4 ? year.slice(-2) : year}`;
  }
  return isoDate;
}
