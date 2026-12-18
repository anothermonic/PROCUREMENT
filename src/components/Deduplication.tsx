/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { i18n } from '../locales';
import { DuplicatePair, Language, UserPersona } from '../types';
import { AlertCircle, Layers, Check, X, CornerDownRight } from 'lucide-react';

interface DeduplicationProps {
  duplicates: DuplicatePair[];
  lang: Language;
  activePersona: UserPersona;
  userName: string;
  onRefresh: () => void;
}

export function Deduplication({ duplicates, lang, activePersona, userName, onRefresh }: DeduplicationProps) {
  const t = i18n[lang];
  const safeDuplicates = Array.isArray(duplicates) ? duplicates : [];

  const [selectedPairId, setSelectedPairId] = useState<string | null>(safeDuplicates[0]?.id || null);
  const [mergeComments, setMergeComments] = useState('');
  const [busy, setBusy] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const selectedPair = safeDuplicates.find(d => d && d.id === selectedPairId);

  // States for user input when standardizing
  const [customStandardizedDesc, setCustomStandardizedDesc] = useState('');

  const handleSelectPair = (p: DuplicatePair) => {
    setSelectedPairId(p.id);
    setCustomStandardizedDesc(p.suggestedStandardDescription);
    setMergeComments('');
    setSuccessMsg('');
  };

  const handleAction = async (status: 'MERGED' | 'RESOLVED_REJECTED') => {
    if (!selectedPair) return;
    setBusy(true);
    setSuccessMsg('');

    try {
      const response = await fetch('/api/duplicates/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedPair.id,
          status,
          operator: userName,
          persona: activePersona,
          comments: mergeComments || `Deduplicated via MRO Platform. Status altered to ${status}.`,
          m1Id: selectedPair.materials.m1.id,
          m2Id: selectedPair.materials.m2.id,
          replacementDesc: customStandardizedDesc,
        }),
      });
      const data = await response.json();
      if (data.success) {
        setSuccessMsg(status === 'MERGED' ? t.dupSuccessMergeMsg : "Flag successfully dismissed.");
        onRefresh();
      }
    } catch (err) {
      console.error('Error of duplicate merge resolution:', err);
    } finally {
      setBusy(false);
    }
  };

  const activeDuplicates = safeDuplicates.filter(d => d && d.status === 'PENDING');
  const resolvedDuplicates = safeDuplicates.filter(d => d && d.status !== 'PENDING');

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-800 tracking-tight">{t.dupTitle}</h2>
        <p className="text-xs text-slate-500 mt-0.5">{t.dupSub}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Hand: Duplicate list */}
        <div className="space-y-4">
          <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-sm">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
              {t.dupHighConf} ({activeDuplicates.length})
            </h3>
            
            {activeDuplicates.length === 0 ? (
              <p className="text-xs text-slate-400 font-mono py-4 text-center">No pending catalog anomalies detected.</p>
            ) : (
              <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                {activeDuplicates.map((p, idx) => {
                  const isCur = p.id === selectedPairId;
                  return (
                    <div
                      key={`act-dup-${p.id}-${idx}`}
                      onClick={() => handleSelectPair(p)}
                      className={`p-3 rounded-lg border text-left cursor-pointer transition-all ${
                        isCur
                          ? 'border-blue-500 bg-blue-50/50'
                          : 'border-slate-100 bg-slate-50/40 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex justify-between items-center mb-1.5">
                        <span className="text-[10px] font-mono text-blue-600 font-bold">{p.id}</span>
                        <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                          p.confidence >= 0.95 ? 'text-rose-700 bg-rose-50 border-rose-100' : 'text-amber-805 bg-amber-50 border-amber-100'
                        }`}>
                          {t.confidence}: {(p.confidence * 100).toFixed(0)}%
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-800 line-clamp-1">{p.materials.m1.name}</p>
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-mono mt-1">
                        <CornerDownRight size={10} className="text-slate-400" />
                        <span className="truncate">{p.materials.m2.name}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Resolved list */}
          <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-sm">
            <h3 className="text-xs font-bold text-slate-550 uppercase tracking-wider mb-2">History Log ({resolvedDuplicates.length})</h3>
            <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
              {resolvedDuplicates.map((p, idx) => (
                <div key={`res-dup-${p.id}-${idx}`} className="p-2.5 rounded border border-slate-150 bg-slate-50/50 text-[10px] flex justify-between items-center">
                  <div>
                    <p className="font-bold text-slate-700 truncate max-w-[150px]">{p.materials.m1.name}</p>
                    <p className="text-[9px] text-slate-400 font-mono">Consolidated via {p.id}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[9px] font-mono border ${
                    p.status === 'MERGED'
                      ? 'text-emerald-700 bg-emerald-50 border-emerald-100'
                      : 'text-slate-500 bg-slate-50 border-slate-150'
                  }`}>
                    {p.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right side: Cleansening workspace details page */}
        <div className="lg:col-span-2 space-y-4">
          {selectedPair ? (
            <div className="p-5 rounded-xl border border-slate-200 bg-white shadow-sm space-y-6">
              
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-200 pb-3">
                <div>
                  <h3 className="text-md font-bold text-slate-800 flex items-center gap-2">
                    <Layers size={18} className="text-blue-600" />
                    {t.dupMergeWorkspace}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">Cleasening indices: {selectedPair.materials.m1.sapCode} with {selectedPair.materials.m2.sapCode}</p>
                </div>
                <div className="p-2 bg-slate-50 border border-slate-200 rounded-lg">
                  <span className="text-[9px] font-mono text-slate-450 block uppercase font-bold">Confidence Index</span>
                  <span className="text-xs font-bold text-amber-700 font-mono flex items-center gap-1">
                    🎯 {(selectedPair.confidence * 100).toFixed(0)}% Sure match
                  </span>
                </div>
              </div>

              {/* Pair side by side comparison */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Material A */}
                <div className="p-3 rounded-xl border border-slate-150 bg-slate-50/50 space-y-3">
                  <span className="text-[10px] text-emerald-800 font-bold tracking-wider uppercase font-mono bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                    {t.dupOriginalMaterial}
                  </span>
                  <div>
                    <h5 className="text-[11px] font-mono text-slate-450 uppercase font-bold">Description Name</h5>
                    <p className="text-xs font-bold text-slate-800 mt-0.5">{selectedPair.materials.m1.name}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-slate-450 font-mono block">Mfr Range</span>
                      <span className="text-slate-700 font-semibold">{selectedPair.materials.m1.manufacturer}</span>
                    </div>
                    <div>
                      <span className="text-slate-450 font-mono block">OEM Part No</span>
                      <span className="text-slate-700 font-mono">{selectedPair.materials.m1.partNumber}</span>
                    </div>
                    <div>
                      <span className="text-slate-450 font-mono block">Unit Price</span>
                      <span className="text-slate-700 font-mono">Rp {selectedPair.materials.m1.stocks[0]?.unitPrice?.toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-slate-450 font-mono block">Catalog Group</span>
                      <span className="text-slate-700 truncate block">{selectedPair.materials.m1.category}</span>
                    </div>
                  </div>
                </div>

                {/* Material B */}
                <div className="p-3 rounded-xl border border-slate-150 bg-slate-50/50 space-y-3">
                  <span className="text-[10px] text-amber-800 font-bold tracking-wider uppercase font-mono bg-amber-50 px-2 py-0.5 rounded border border-amber-100">
                    {t.dupDuplicateMaterial}
                  </span>
                  <div>
                    <h5 className="text-[11px] font-mono text-slate-450 uppercase font-bold">Description Name</h5>
                    <p className="text-xs font-bold text-slate-800 mt-0.5">{selectedPair.materials.m2.name}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-slate-450 font-mono block">Mfr Range</span>
                      <span className="text-slate-700 font-semibold">{selectedPair.materials.m2.manufacturer}</span>
                    </div>
                    <div>
                      <span className="text-slate-450 font-mono block">OEM Part No</span>
                      <span className="text-slate-700 font-mono">{selectedPair.materials.m2.partNumber}</span>
                    </div>
                    <div>
                      <span className="text-slate-450 font-mono block">Unit Price</span>
                      <span className="text-slate-700 font-mono">Rp {selectedPair.materials.m2.stocks[0]?.unitPrice?.toLocaleString()}</span>
                    </div>
                    <div>
                      <span className="text-slate-450 font-mono block">Catalog Group</span>
                      <span className="text-slate-700 truncate block">{selectedPair.materials.m2.category}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* SCM Intelligence Reasoning Box */}
              <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-100">
                <h4 className="text-xs font-bold text-blue-800 flex items-center gap-1.5">
                  <AlertCircle size={14} className="text-blue-600" />
                  Match Evaluation: {selectedPair.reasonId}
                </h4>
                <p className="text-xs text-slate-600 mt-2 leading-relaxed font-sans">{selectedPair.reason}</p>
              </div>

              {/* Standardisation Proposals */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-205 space-y-4">
                <span className="text-[10px] bg-indigo-50 border border-indigo-150 text-indigo-750 font-mono font-bold px-2 py-1 rounded uppercase">Proposed Standard Compliance (SAP ECC Formats)</span>
                
                <div className="space-y-3 text-xs">
                  <div>
                    <label className="text-[10px] font-mono text-slate-500 block mb-1">Standardized Description</label>
                    <input
                      type="text"
                      value={customStandardizedDesc}
                      onChange={(e) => setCustomStandardizedDesc(e.target.value)}
                      className="w-full bg-white border border-slate-205 text-slate-800 font-semibold py-1.5 px-3 rounded text-xs focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Confirmation Action Button Panel */}
              <div className="space-y-4 border-t border-slate-250 pt-4">
                {successMsg && (
                  <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-lg text-emerald-700 text-xs font-semibold">
                    {successMsg}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    onClick={() => handleAction('MERGED')}
                    disabled={busy || !activePersona.includes('Team') && !activePersona.includes('Controller') && !activePersona.includes('Admin')}
                    className="flex-1 bg-gradient-to-r from-emerald-600 to-emerald-550 text-white hover:from-emerald-500 hover:to-emerald-450 font-semibold text-xs py-2 rounded-lg cursor-pointer transition-all flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Check size={14} /> {t.dupBtnMerge}
                  </button>
                  <button
                    onClick={() => handleAction('RESOLVED_REJECTED')}
                    disabled={busy || !activePersona.includes('Team') && !activePersona.includes('Controller') && !activePersona.includes('Admin')}
                    className="bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs py-2 px-4 rounded-lg cursor-pointer transition-colors flex items-center justify-center gap-1.5 border border-slate-205 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                  >
                    <X size={14} /> {t.dupBtnReject}
                  </button>
                </div>
                <p className="text-[10px] text-slate-450 text-center font-mono">
                  NB: To proceed with deduplication, your persona must have catalog editing clearances (Material Master Team / Inventory Controller).
                </p>
              </div>

            </div>
          ) : (
            <div className="p-10 rounded-xl border border-slate-200 bg-slate-50 text-center text-slate-450 font-mono">
              Please choose a catalog flag on the left list to initiate standard comparison.
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
