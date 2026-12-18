/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Material, PlantStock } from '../types';

export interface DriveSpreadsheetFile {
  id: string;
  name: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export interface SheetTab {
  sheetId: number;
  title: string;
  rowCount?: number;
  columnCount?: number;
}

export interface SpreadsheetDetails {
  spreadsheetId: string;
  title: string;
  sheets: SheetTab[];
}

/**
 * Extracts spreadsheet ID from either a raw ID or full Google Sheets URL
 */
export function extractSpreadsheetId(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) {
    return match[1];
  }
  return trimmed;
}

/**
 * List Google Sheets spreadsheets from user's Google Drive
 */
export async function listDriveSpreadsheets(
  accessToken: string,
  searchQuery?: string
): Promise<DriveSpreadsheetFile[]> {
  let q = "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false";
  if (searchQuery && searchQuery.trim()) {
    const escaped = searchQuery.replace(/'/g, "\\'");
    q += ` and name contains '${escaped}'`;
  }

  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
    q
  )}&fields=files(id,name,modifiedTime,webViewLink)&orderBy=modifiedTime desc&pageSize=25`;

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(
      errData?.error?.message || `Google Drive API error (${res.status})`
    );
  }

  const data = await res.json();
  return data.files || [];
}

/**
 * Fetch metadata for a specific spreadsheet (tabs / worksheets)
 */
export async function getSpreadsheetDetails(
  accessToken: string,
  spreadsheetId: string
): Promise<SpreadsheetDetails> {
  const cleanId = extractSpreadsheetId(spreadsheetId);
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${cleanId}?fields=spreadsheetId,properties.title,sheets.properties(sheetId,title,gridProperties)`;

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(
      errData?.error?.message || `Google Sheets API error (${res.status})`
    );
  }

  const data = await res.json();
  const sheets: SheetTab[] = (data.sheets || []).map((s: any) => ({
    sheetId: s.properties.sheetId,
    title: s.properties.title,
    rowCount: s.properties.gridProperties?.rowCount,
    columnCount: s.properties.gridProperties?.columnCount,
  }));

  return {
    spreadsheetId: data.spreadsheetId,
    title: data.properties?.title || 'Untitled Spreadsheet',
    sheets,
  };
}

/**
 * Fetch cell values from a sheet tab / range
 */
export async function getSheetValues(
  accessToken: string,
  spreadsheetId: string,
  sheetTitle: string,
  range = 'A1:Z500'
): Promise<any[][]> {
  const cleanId = extractSpreadsheetId(spreadsheetId);
  const fullRange = `${sheetTitle}!${range}`;
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${cleanId}/values/${encodeURIComponent(
    fullRange
  )}`;

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(
      errData?.error?.message || `Google Sheets API error (${res.status})`
    );
  }

  const data = await res.json();
  return data.values || [];
}

/**
 * Convert 2D rows into normalized object array for MRO material parsing
 */
export function convertSheetRowsToObjects(rows: any[][]): Record<string, any>[] {
  if (!rows || rows.length < 2) return [];

  const headers = rows[0].map((h: any) => String(h || '').trim());
  const objects: Record<string, any>[] = [];

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length === 0 || row.every((cell) => cell === '' || cell === undefined)) {
      continue;
    }

    const obj: Record<string, any> = {};
    headers.forEach((header, colIdx) => {
      if (header) {
        obj[header] = row[colIdx] !== undefined ? row[colIdx] : '';
      }
    });

    objects.push(obj);
  }

  return objects;
}

/**
 * Create a new styled Google Sheet in the user's Google Drive with MRO inventory data
 */
export async function exportMaterialsToGoogleSheet(
  accessToken: string,
  sheetTitle: string,
  materials: Material[]
): Promise<{ spreadsheetId: string; spreadsheetUrl: string }> {
  // Step 1: Create Spreadsheet via Google Sheets API
  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: {
        title: sheetTitle,
      },
      sheets: [
        {
          properties: {
            title: 'MRO_Material_Catalog',
            gridProperties: {
              frozenRowCount: 1,
            },
          },
        },
      ],
    }),
  });

  if (!createRes.ok) {
    const errData = await createRes.json().catch(() => ({}));
    throw new Error(
      errData?.error?.message || `Failed to create Google Spreadsheet (${createRes.status})`
    );
  }

  const sheetData = await createRes.json();
  const spreadsheetId = sheetData.spreadsheetId;
  const spreadsheetUrl =
    sheetData.spreadsheetUrl ||
    `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;

  // Step 2: Prepare rows
  const headers = [
    'SAP Code',
    'Material Description',
    'Category',
    'Manufacturer',
    'OEM Part Number',
    'Unit of Measure',
    'Plant ID',
    'Plant Name',
    'Location',
    'Stock On Hand',
    'Blocked Stock',
    'In Transit',
    'Open PO',
    'Reserved',
    'Unit Price (Rp)',
    'Total Valuation (Rp)',
    'ABC Classification',
    'Critical Spare',
  ];

  const rows: any[][] = [headers];

  materials.forEach((m) => {
    if (m.stocks && m.stocks.length > 0) {
      m.stocks.forEach((st: PlantStock) => {
        rows.push([
          m.sapCode,
          m.name,
          m.category,
          m.manufacturer,
          m.partNumber,
          m.uom,
          st.plantId,
          st.plantName,
          st.location,
          st.onHand,
          st.blocked,
          st.inTransit,
          st.openPO,
          st.reserved,
          st.unitPrice,
          st.onHand * st.unitPrice,
          m.classification,
          m.criticalSpare ? 'YES' : 'NO',
        ]);
      });
    } else {
      rows.push([
        m.sapCode,
        m.name,
        m.category,
        m.manufacturer,
        m.partNumber,
        m.uom,
        'PL-01',
        'Pusri PIB',
        'Central Warehouse',
        0,
        0,
        0,
        0,
        0,
        0,
        0,
        m.classification,
        m.criticalSpare ? 'YES' : 'NO',
      ]);
    }
  });

  // Step 3: Populate values
  const writeRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/MRO_Material_Catalog!A1:R${rows.length}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        range: `MRO_Material_Catalog!A1:R${rows.length}`,
        majorDimension: 'ROWS',
        values: rows,
      }),
    }
  );

  if (!writeRes.ok) {
    const errData = await writeRes.json().catch(() => ({}));
    throw new Error(
      errData?.error?.message || `Failed to write values into Google Sheet (${writeRes.status})`
    );
  }

  return { spreadsheetId, spreadsheetUrl };
}
