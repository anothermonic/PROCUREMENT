import React, { useState, useRef } from 'react';
import {
  Upload,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle2,
  X,
  Download,
  Loader2,
  RefreshCw,
  Layers,
  FileText,
  HelpCircle,
  Database,
  ArrowRight,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { Material, Language, UserPersona, PlantStock } from '../types';
import { i18n } from '../locales';
import { getAccessToken } from '../lib/firebaseAuth';

interface UploadDatabaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  activePersona?: UserPersona;
  userName?: string;
  onUploadSuccess?: () => void;
}

export function UploadDatabaseModal({
  isOpen,
  onClose,
  lang,
  activePersona,
  userName,
  onUploadSuccess,
}: UploadDatabaseModalProps) {
  const t = i18n[lang] || i18n.en;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [dragActive, setDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedMaterials, setParsedMaterials] = useState<Material[]>([]);
  const [parsedRawRows, setParsedRawRows] = useState<any[]>([]);
  const [detectedColumns, setDetectedColumns] = useState<string[]>([]);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  const [replaceMode, setReplaceMode] = useState<'replace' | 'append'>('replace');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccessMessage, setUploadSuccessMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processSelectedFile(e.target.files[0]);
    }
  };

  const processSelectedFile = async (file: File) => {
    setSelectedFile(file);
    setIsProcessingFile(true);
    setParseError(null);
    setUploadSuccessMessage(null);

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const jsonData: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

      if (!jsonData || jsonData.length === 0) {
        throw new Error('Spreadsheet appears to be empty or contains no data rows.');
      }

      const columns = Object.keys(jsonData[0] || {});
      setDetectedColumns(columns);
      setParsedRawRows(jsonData.slice(0, 10));

      const materials: Material[] = parseRowsToMaterials(jsonData);
      if (materials.length === 0) {
        throw new Error('No valid material records could be parsed. Ensure headers include SAP Code / Material Number.');
      }

      setParsedMaterials(materials);
    } catch (err: any) {
      console.error('File parsing error:', err);
      setParseError(err.message || 'Failed to parse file. Please check format.');
      setParsedMaterials([]);
    } finally {
      setIsProcessingFile(false);
    }
  };

  const parseRowsToMaterials = (rows: any[]): Material[] => {
    const materialMap = new Map<string, Material>();

    rows.forEach((row, idx) => {
      // Find key matching SAP Code / Matcode
      const sapCode = String(
        row['SAP Code'] ||
        row['Material Number'] ||
        row['Material'] ||
        row['MATCODE'] ||
        row['Matcode'] ||
        row['Code'] ||
        row['Item Code'] ||
        row['Kode Material'] ||
        `MRO-${10000 + idx}`
      ).trim();

      if (!sapCode) return;

      const name = String(
        row['Description'] ||
        row['Material Description'] ||
        row['Name'] ||
        row['Nama Material'] ||
        row['Item Description'] ||
        row['Short Text'] ||
        `Material ${sapCode}`
      ).trim();

      const category = String(
        row['Category'] ||
        row['Material Group'] ||
        row['Material Type'] ||
        row['Kategori'] ||
        'Mechanical'
      ).trim();

      const manufacturer = String(
        row['Manufacturer'] ||
        row['Brand'] ||
        row['Vendor'] ||
        row['Pabrikan'] ||
        'Standard OEM'
      ).trim();

      const partNumber = String(
        row['Part Number'] ||
        row['MPN'] ||
        row['Nomor Part'] ||
        row['Model'] ||
        ''
      ).trim();

      const uom = String(
        row['UOM'] ||
        row['Unit'] ||
        row['Base UOM'] ||
        row['Satuan'] ||
        'PCS'
      ).trim().toUpperCase();

      const plantId = String(
        row['Plant'] ||
        row['Plant ID'] ||
        row['Location'] ||
        row['Pabrik'] ||
        'P-1B'
      ).trim();

      const plantName = plantId.includes('Pusri') ? plantId : `Pusri ${plantId}`;
      const location = String(row['Storage Location'] || row['SLoc'] || row['Gudang'] || 'Warehouse Central').trim();

      const onHand = Number(row['Quantity'] || row['Stock'] || row['On Hand'] || row['QOH'] || row['Stok'] || 0) || 0;
      const unitPrice = Number(row['Unit Price'] || row['Price'] || row['Harga Satuan'] || row['Moving Price'] || row['Standard Price'] || 0) || 0;
      const blocked = Number(row['Blocked'] || row['Stok Diblokir'] || 0) || 0;
      const inTransit = Number(row['In Transit'] || row['Dalam Perjalanan'] || 0) || 0;
      const openPO = Number(row['Open PO'] || row['PO Terbuka'] || 0) || 0;
      const reserved = Number(row['Reserved'] || row['Reservasi'] || 0) || 0;

      const rawClass = String(row['Classification'] || row['Klasifikasi'] || row['Category Movement'] || '').trim().toUpperCase();
      let classification: Material['classification'] = 'B (Slow Moving)';
      if (rawClass.startsWith('A') || rawClass.includes('FAST')) classification = 'A (Fast Moving)';
      else if (rawClass.startsWith('C') || rawClass.includes('NON')) classification = 'C (Non Moving)';
      else if (rawClass.startsWith('D') || rawClass.includes('SCP') || rawClass.includes('INSUR')) classification = 'D (SCP)';
      else if (rawClass.startsWith('E') || rawClass.includes('NEW') || rawClass.includes('IDLE')) classification = 'E (New Item)';
      else if (rawClass.startsWith('X') || rawClass.includes('OBS') || rawClass.includes('SCRAP')) classification = 'X (Obsolete)';

      const plantStock: PlantStock = {
        plantId,
        plantName,
        location,
        onHand,
        blocked,
        inTransit,
        openPO,
        reserved,
        unitPrice,
      };

      if (materialMap.has(sapCode)) {
        const existing = materialMap.get(sapCode)!;
        existing.stocks.push(plantStock);
      } else {
        materialMap.set(sapCode, {
          id: sapCode,
          sapCode,
          name,
          description: name,
          category,
          manufacturer,
          partNumber,
          uom,
          stocks: [plantStock],
          criticalSpare: rawClass.includes('INSUR') || rawClass.includes('CRIT') || name.toLowerCase().includes('critical'),
          classification,
        });
      }
    });

    return Array.from(materialMap.values());
  };

  const handleUploadSubmit = async () => {
    if (parsedMaterials.length === 0) return;

    setIsUploading(true);
    setParseError(null);
    setUploadSuccessMessage(null);

    try {
      const token = getAccessToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch('/api/materials/bulk-import', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          materials: parsedMaterials,
          replaceMode,
          operator: userName || 'Material Master Team',
          persona: activePersona || 'Material Master Team',
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || `Server returned error (${res.status})`);
      }

      const data = await res.json();
      setUploadSuccessMessage(
        `Successfully imported ${parsedMaterials.length} materials into database! Total active catalog: ${data.count || parsedMaterials.length} items.`
      );

      if (onUploadSuccess) {
        onUploadSuccess();
      }
    } catch (err: any) {
      console.error('Bulk upload error:', err);
      setParseError(err.message || 'Failed to upload materials to server.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownloadTemplate = () => {
    const sampleData = [
      {
        'SAP Code': 'MRO-10042',
        'Description': 'Mechanical Seal Cartridge Type 3.5 inch - Carbon/SiC',
        'Category': 'Mechanical',
        'Manufacturer': 'EagleBurgmann',
        'Part Number': 'EA560-85-SIC',
        'UOM': 'SET',
        'Plant': 'P-1B',
        'Storage Location': 'Warehouse Central Palembang',
        'Quantity': 8,
        'Unit Price': 45000000,
        'Classification': 'A (Fast Moving)',
      },
      {
        'SAP Code': 'MRO-10043',
        'Description': 'Globe Valve 4 inch Class 300 RF Flanged WCB Body',
        'Category': 'Valves',
        'Manufacturer': 'Crane Valve',
        'Part Number': 'CR-GV-300RF-4',
        'UOM': 'PCS',
        'Plant': 'P-2B',
        'Storage Location': 'Chemical Storage 2',
        'Quantity': 4,
        'Unit Price': 28500000,
        'Classification': 'B (Slow Moving)',
      },
      {
        'SAP Code': 'MRO-10044',
        'Description': 'Centrifugal Pump Impeller SS316 250mm',
        'Category': 'Rotating Equipment',
        'Manufacturer': 'Sulzer',
        'Part Number': 'SZ-IMP-SS316-250',
        'UOM': 'PCS',
        'Plant': 'P-3',
        'Storage Location': 'Mechanical Spares Yard',
        'Quantity': 2,
        'Unit Price': 72000000,
        'Classification': 'C (Non Moving)',
      },
    ];

    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template_MRO_Catalog');
    XLSX.writeFile(wb, 'MRO_Inventory_Upload_Template.xlsx');
  };

  const totalCalculatedValue = parsedMaterials.reduce((acc, m) => {
    const mVal = m.stocks.reduce((sAcc, s) => sAcc + s.onHand * s.unitPrice, 0);
    return acc + mVal;
  }, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-lg text-white">
              <Upload size={22} />
            </div>
            <div>
              <h2 className="text-lg font-bold">{t.importModalTitle}</h2>
              <p className="text-xs text-slate-300">{t.importModalSub}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {/* Top Info & Template Download Bar */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-xl">
            <div className="flex items-center gap-2 text-xs text-slate-700">
              <HelpCircle size={15} className="text-blue-600 shrink-0" />
              <span>Supports Excel (<code>.xlsx</code>, <code>.xls</code>), CSV, or SAP MM exports.</span>
            </div>
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 shadow-2xs"
            >
              <Download size={13} className="text-blue-600" />
              <span>{t.downloadTemplate}</span>
            </button>
          </div>

          {/* Drag and Drop Zone */}
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
              dragActive
                ? 'border-blue-500 bg-blue-50/50 scale-[1.005]'
                : selectedFile
                ? 'border-emerald-400 bg-emerald-50/20'
                : 'border-slate-300 hover:border-blue-400 bg-slate-50/50'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx, .xls, .csv, .json"
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mx-auto mb-3">
              {isProcessingFile ? (
                <Loader2 size={24} className="animate-spin" />
              ) : selectedFile ? (
                <FileSpreadsheet size={24} className="text-emerald-600" />
              ) : (
                <Upload size={24} />
              )}
            </div>

            {selectedFile ? (
              <div>
                <p className="text-sm font-bold text-slate-900">{selectedFile.name}</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {(selectedFile.size / 1024).toFixed(1)} KB &bull; Click or drop another file to replace
                </p>
              </div>
            ) : (
              <div>
                <p className="text-sm font-bold text-slate-800">{t.dragDropTitle}</p>
                <p className="text-xs text-slate-500 mt-1">{t.dragDropText}</p>
              </div>
            )}
          </div>

          {/* Error Message */}
          {parseError && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-700">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Upload Error</p>
                <p className="mt-0.5">{parseError}</p>
              </div>
            </div>
          )}

          {/* Success Message */}
          {uploadSuccessMessage && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-2.5 text-xs text-emerald-800">
              <CheckCircle2 size={16} className="shrink-0 mt-0.5 text-emerald-600" />
              <div>
                <p className="font-bold">Database Updated Successfully</p>
                <p className="mt-0.5">{uploadSuccessMessage}</p>
              </div>
            </div>
          )}

          {/* Parsed Summary & Import Strategy */}
          {parsedMaterials.length > 0 && (
            <div className="space-y-4">
              {/* Stat Chips */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-[11px] text-slate-500 font-medium">{t.importTotalRows}</span>
                  <p className="text-lg font-bold text-slate-900 mt-0.5">{parsedMaterials.length.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <span className="text-[11px] text-slate-500 font-medium">{t.importColumnsDetected}</span>
                  <p className="text-lg font-bold text-slate-900 mt-0.5">{detectedColumns.length} Cols</p>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl col-span-2">
                  <span className="text-[11px] text-slate-500 font-medium">{t.importTotalValPreview}</span>
                  <p className="text-lg font-bold text-blue-600 mt-0.5">
                    Rp {totalCalculatedValue.toLocaleString('id-ID')}
                  </p>
                </div>
              </div>

              {/* Import Strategy Radio Group */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                <p className="text-xs font-bold text-slate-900 uppercase tracking-wide flex items-center gap-1.5">
                  <Layers size={14} className="text-slate-600" />
                  {t.importModeLabel}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label
                    onClick={() => setReplaceMode('replace')}
                    className={`p-3 rounded-lg border flex items-start gap-3 cursor-pointer transition-all ${
                      replaceMode === 'replace'
                        ? 'border-blue-500 bg-white ring-1 ring-blue-500 shadow-2xs'
                        : 'border-slate-200 bg-white/70 hover:bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="importStrategy"
                      checked={replaceMode === 'replace'}
                      onChange={() => setReplaceMode('replace')}
                      className="mt-0.5 text-blue-600"
                    />
                    <div>
                      <p className="text-xs font-bold text-slate-900">{t.importModeReplace}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{t.importModeReplaceDesc}</p>
                    </div>
                  </label>

                  <label
                    onClick={() => setReplaceMode('append')}
                    className={`p-3 rounded-lg border flex items-start gap-3 cursor-pointer transition-all ${
                      replaceMode === 'append'
                        ? 'border-blue-500 bg-white ring-1 ring-blue-500 shadow-2xs'
                        : 'border-slate-200 bg-white/70 hover:bg-white'
                    }`}
                  >
                    <input
                      type="radio"
                      name="importStrategy"
                      checked={replaceMode === 'append'}
                      onChange={() => setReplaceMode('append')}
                      className="mt-0.5 text-blue-600"
                    />
                    <div>
                      <p className="text-xs font-bold text-slate-900">{t.importModeAppend}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{t.importModeAppendDesc}</p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Data Preview Table */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <FileText size={14} className="text-slate-500" />
                  {t.importPreviewTitle} ({parsedMaterials.length} items parsed)
                </p>
                <div className="border border-slate-200 rounded-xl overflow-hidden max-h-48 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-700 sticky top-0 font-semibold border-b border-slate-200">
                      <tr>
                        <th className="p-2.5">SAP Code</th>
                        <th className="p-2.5">Description</th>
                        <th className="p-2.5">Category</th>
                        <th className="p-2.5">Manufacturer</th>
                        <th className="p-2.5 text-center">Class</th>
                        <th className="p-2.5 text-right">Qty</th>
                        <th className="p-2.5 text-right">Unit Price</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
                      {parsedMaterials.slice(0, 5).map((m, idx) => {
                        const stock0 = m.stocks[0] || { onHand: 0, unitPrice: 0 };
                        return (
                          <tr key={`upload-preview-${m.sapCode || m.id}-${idx}`} className="hover:bg-slate-50">
                            <td className="p-2.5 font-semibold text-blue-600">{m.sapCode}</td>
                            <td className="p-2.5 truncate max-w-xs">{m.name}</td>
                            <td className="p-2.5">{m.category}</td>
                            <td className="p-2.5">{m.manufacturer || '-'}</td>
                            <td className="p-2.5 text-center">
                              <span className="px-1.5 py-0.5 bg-slate-100 rounded text-[10px] font-semibold">
                                {m.classification}
                              </span>
                            </td>
                            <td className="p-2.5 text-right font-medium">{stock0.onHand} {m.uom}</td>
                            <td className="p-2.5 text-right">Rp {stock0.unitPrice.toLocaleString('id-ID')}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleUploadSubmit}
            disabled={parsedMaterials.length === 0 || isUploading}
            className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow-xs flex items-center gap-2 transition-all cursor-pointer"
          >
            {isUploading ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                <span>Importing to Database...</span>
              </>
            ) : (
              <>
                <Database size={14} />
                <span>{t.importBtnSubmit}</span>
                <ArrowRight size={14} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
