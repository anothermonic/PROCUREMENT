/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  modifiedTime?: string;
  size?: string;
  iconLink?: string;
  webViewLink?: string;
}

/**
 * Search and list all spreadsheet and data files (.xlsx, .csv, Google Sheets) from user's Google Drive
 */
export async function listDriveFiles(
  accessToken: string,
  searchQuery?: string,
  folderId?: string
): Promise<DriveFileItem[]> {
  // Query for Google Sheets, Excel (.xlsx, .xls), CSV, and JSON data files
  let mimeFilter = `(
    mimeType = 'application/vnd.google-apps.spreadsheet' or
    mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' or
    mimeType = 'application/vnd.ms-excel' or
    mimeType = 'text/csv' or
    mimeType = 'application/json' or
    name contains '.xlsx' or
    name contains '.xls' or
    name contains '.csv' or
    name contains '.json'
  ) and trashed = false`;

  if (folderId) {
    mimeFilter += ` and '${folderId}' in parents`;
  }

  if (searchQuery && searchQuery.trim()) {
    const escaped = searchQuery.replace(/'/g, "\\'");
    mimeFilter += ` and name contains '${escaped}'`;
  }

  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
    mimeFilter
  )}&fields=files(id,name,mimeType,modifiedTime,size,iconLink,webViewLink)&orderBy=modifiedTime desc&pageSize=50`;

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
 * Download raw binary/text contents of an Excel, CSV, or JSON file directly from Google Drive
 */
export async function downloadDriveFileContent(
  accessToken: string,
  fileId: string,
  mimeType?: string
): Promise<ArrayBuffer> {
  let url = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;

  // If it's a native Google Sheet, export it as XLSX stream
  if (mimeType === 'application/vnd.google-apps.spreadsheet') {
    url = `https://www.googleapis.com/drive/v3/files/${fileId}/export?mimeType=application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`;
  }

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(
      errData?.error?.message || `Failed to download file from Google Drive (${res.status})`
    );
  }

  return await res.arrayBuffer();
}
