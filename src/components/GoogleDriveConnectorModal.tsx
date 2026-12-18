import React, { useState, useEffect } from 'react';
import {
  HardDrive,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Search,
  RefreshCw,
  X,
  FileSpreadsheet,
  LogOut,
  LogIn,
  Download,
  Loader2,
  Folder,
  Calendar,
  Cloud,
} from 'lucide-react';
import { Material, Language } from '../types';
import { i18n } from '../locales';
import {
  googleSignIn,
  getAccessToken,
  setCachedAccessToken,
  auth,
} from '../lib/firebaseAuth';
import {
  listDriveSpreadsheets,
  exportMaterialsToGoogleSheet,
  DriveSpreadsheetFile,
} from '../lib/googleSheetsService';
import { signOut, User } from 'firebase/auth';

interface GoogleDriveConnectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  materials: Material[];
}

export function GoogleDriveConnectorModal({
  isOpen,
  onClose,
  lang,
  materials,
}: GoogleDriveConnectorModalProps) {
  const t = i18n[lang] || i18n.en;

  const [currentUser, setCurrentUser] = useState<User | null>(auth.currentUser);
  const [accessToken, setAccessToken] = useState<string | null>(getAccessToken());
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [driveFiles, setDriveFiles] = useState<DriveSpreadsheetFile[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccessUrl, setExportSuccessUrl] = useState<string | null>(null);

  // Sync auth state
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setCurrentUser(user);
      const token = getAccessToken();
      setAccessToken(token);
      if (user && token && isOpen) {
        loadDriveFiles(token);
      }
    });
    return () => unsubscribe();
  }, [isOpen]);

  // Load drive files on open if authenticated
  useEffect(() => {
    if (isOpen && accessToken) {
      loadDriveFiles(accessToken);
    }
  }, [isOpen, accessToken]);

  const loadDriveFiles = async (token: string, query?: string) => {
    setIsLoadingFiles(true);
    setAuthError(null);
    try {
      const files = await listDriveSpreadsheets(token, query);
      setDriveFiles(files);
    } catch (err: any) {
      console.error('Failed to list Google Drive files:', err);
      setAuthError(err.message || 'Failed to list Google Drive files.');
    } finally {
      setIsLoadingFiles(false);
    }
  };

  const handleConnect = async () => {
    setIsAuthenticating(true);
    setAuthError(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setCurrentUser(result.user);
        setAccessToken(result.accessToken);
        await loadDriveFiles(result.accessToken);
      }
    } catch (err: any) {
      console.error('Google Sign In failed:', err);
      setAuthError(err.message || 'Google Drive authentication failed.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleDisconnect = async () => {
    try {
      await signOut(auth);
      setCachedAccessToken(null);
      setAccessToken(null);
      setCurrentUser(null);
      setDriveFiles([]);
    } catch (err: any) {
      console.error('Google Sign out error:', err);
    }
  };

  const handleExportCatalog = async () => {
    if (!accessToken) {
      handleConnect();
      return;
    }

    setIsExporting(true);
    setExportSuccessUrl(null);
    setAuthError(null);

    try {
      const title = `MRO_Master_Inventory_${new Date().toISOString().slice(0, 10)}`;
      const result = await exportMaterialsToGoogleSheet(accessToken, title, materials);
      setExportSuccessUrl(result.spreadsheetUrl);
      // Reload drive files so the newly created sheet appears in the list
      await loadDriveFiles(accessToken);
    } catch (err: any) {
      console.error('Export error:', err);
      setAuthError(err.message || 'Failed to create Google Sheet in Drive.');
    } finally {
      setIsExporting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-lg text-white">
              <HardDrive size={22} />
            </div>
            <div>
              <h2 className="text-lg font-bold">Connect to Google Drive</h2>
              <p className="text-xs text-slate-300">
                Holding SCM & MRO Inventory Google Drive Integration
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Account & Connection Banner */}
        <div className="p-6 border-b border-slate-200 bg-slate-50">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {currentUser ? (
                <>
                  <img
                    src={currentUser.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                    alt={currentUser.displayName || 'Google Account'}
                    className="w-11 h-11 rounded-full border-2 border-emerald-500 object-cover"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {currentUser.displayName || 'Google User'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                        <CheckCircle2 size={11} /> Connected
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">{currentUser.email}</p>
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-slate-200 flex items-center justify-center text-slate-500">
                    <Cloud size={22} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">Google Drive Not Connected</p>
                    <p className="text-xs text-slate-500">Sign in to browse Drive files and export spreadsheets</p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              {currentUser ? (
                <button
                  type="button"
                  onClick={handleDisconnect}
                  className="px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <LogOut size={13} />
                  <span>Disconnect</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleConnect}
                  disabled={isAuthenticating}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-2 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isAuthenticating ? <Loader2 size={14} className="animate-spin" /> : <LogIn size={14} />}
                  <span>Sign in with Google</span>
                </button>
              )}
            </div>
          </div>

          {authError && (
            <div className="mt-3 p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-start gap-2 text-xs text-rose-700">
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          {exportSuccessUrl && (
            <div className="mt-3 p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between text-xs text-emerald-800">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-emerald-600" />
                <span>Spreadsheet successfully exported to your Google Drive!</span>
              </div>
              <a
                href={exportSuccessUrl}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-emerald-700 hover:underline flex items-center gap-1"
              >
                <span>Open File</span>
                <ExternalLink size={12} />
              </a>
            </div>
          )}
        </div>

        {/* Content: Drive File Browser & Actions */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {/* Quick Action: Export Live Inventory */}
          <div className="p-4 bg-blue-50/70 border border-blue-200 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-xs font-bold text-blue-950 flex items-center gap-1.5">
                <FileSpreadsheet size={15} className="text-blue-600" />
                Export Live Inventory to Google Drive
              </h4>
              <p className="text-xs text-blue-800 mt-0.5">
                Generate a formatted, multi-plant Google Sheet ({(materials?.length || 0).toLocaleString()} items) in your Drive account.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportCatalog}
              disabled={isExporting}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-2 shadow-xs cursor-pointer transition-all shrink-0 disabled:opacity-50"
            >
              {isExporting ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  <span>Exporting to Drive...</span>
                </>
              ) : (
                <>
                  <Download size={13} />
                  <span>Export to Google Drive</span>
                </>
              )}
            </button>
          </div>

          {/* Drive Files Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Folder size={15} className="text-slate-500" />
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                  Recent Spreadsheets in Your Google Drive
                </h3>
              </div>
              {currentUser && (
                <button
                  type="button"
                  onClick={() => accessToken && loadDriveFiles(accessToken, searchQuery)}
                  disabled={isLoadingFiles}
                  className="text-xs font-medium text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw size={12} className={isLoadingFiles ? 'animate-spin' : ''} />
                  <span>Refresh</span>
                </button>
              )}
            </div>

            {/* Search Bar */}
            {currentUser && (
              <div className="relative">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search spreadsheets in Google Drive..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && accessToken) {
                      loadDriveFiles(accessToken, searchQuery);
                    }
                  }}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
                />
              </div>
            )}

            {/* Files List */}
            {!currentUser ? (
              <div className="p-8 text-center border border-dashed border-slate-200 rounded-xl bg-slate-50">
                <HardDrive size={32} className="mx-auto text-slate-300 mb-2" />
                <p className="text-xs font-semibold text-slate-700">Connect Google Drive to View Your Files</p>
                <p className="text-[11px] text-slate-500 mt-1 max-w-sm mx-auto">
                  Sign in with your Google account above to browse spreadsheets, access workbooks, and sync your inventory.
                </p>
              </div>
            ) : isLoadingFiles ? (
              <div className="p-8 text-center border border-slate-100 rounded-xl">
                <Loader2 size={24} className="mx-auto text-blue-600 animate-spin mb-2" />
                <p className="text-xs text-slate-500">Loading Google Drive files...</p>
              </div>
            ) : driveFiles.length === 0 ? (
              <div className="p-6 text-center border border-dashed border-slate-200 rounded-xl text-slate-500 text-xs">
                No Google Sheets spreadsheets found in your Google Drive.
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {driveFiles.map((file, idx) => (
                  <div
                    key={`drive-file-${file.id}-${idx}`}
                    className="p-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between transition-colors gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2 bg-emerald-50 text-emerald-600 rounded-md shrink-0">
                        <FileSpreadsheet size={16} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-800 truncate" title={file.name}>
                          {file.name}
                        </p>
                        {file.modifiedTime && (
                          <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                            <Calendar size={10} />
                            Modified {new Date(file.modifiedTime).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    </div>

                    <a
                      href={file.webViewLink || `https://docs.google.com/spreadsheets/d/${file.id}/edit`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md flex items-center gap-1 transition-colors shrink-0"
                    >
                      <span>Open in Drive</span>
                      <ExternalLink size={11} />
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <span className="text-[11px] text-slate-500">
            Secure Google Workspace OAuth API Integration
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
