/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { i18n } from '../locales';
import { Material, DuplicatePair, Language } from '../types';
import { AlertTriangle, CheckCircle, ArrowRight } from 'lucide-react';
import { ItoAnalyticsSection } from './ItoAnalyticsSection';

interface DashboardProps {
  materials: Material[];
  duplicates: DuplicatePair[];
  lang: Language;
  onNavigate: (tab: string) => void;
  onOpenTotalInventoryBreakdown?: (type?: string) => void;
}

export function DashboardOverview({
  materials,
  duplicates,
  lang,
  onNavigate,
  onOpenTotalInventoryBreakdown,
}: DashboardProps) {
  const t = i18n[lang];

  // Calculate some analytics
  const safeDuplicates = Array.isArray(duplicates) ? duplicates : [];
  const activeDupeFlags = safeDuplicates.filter(d => d && d.status === 'PENDING').length;
  const resolvedDupeFlags = safeDuplicates.filter(d => d && d.status === 'MERGED').length;

  const plantsWithStock = [
    { name: 'Pusri PIB', val: 74200, color: 'bg-blue-600', pct: 28 },
    { name: 'Pusri PIIB', val: 55600, color: 'bg-indigo-500', pct: 22 },
    { name: 'Pusri PIII', val: 37100, color: 'bg-sky-400', pct: 16 },
    { name: 'Pusri PIV', val: 24000, color: 'bg-emerald-500', pct: 12 },
    { name: 'Pusri PPU', val: 18500, color: 'bg-violet-500', pct: 10 },
    { name: 'Pusri NPK1', val: 12000, color: 'bg-amber-500', pct: 6 },
    { name: 'Pusri NPK2', val: 8000, color: 'bg-rose-450 bg-rose-400', pct: 4 },
    { name: 'General', val: 5000, color: 'bg-slate-400', pct: 2 }
  ];

  return (
    <div className="space-y-6">
      {/* ITO (INVENTORY TURNOVER) KOMULATIF JULI - BAR CHART & PIE CHART MODULE */}
      <ItoAnalyticsSection
        lang={lang}
        onOpenTotalInventoryBreakdown={onOpenTotalInventoryBreakdown}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Module: Clean Catalog Progress & Custom Plant Chart */}
        <div className="lg:col-span-2 p-5 rounded-xl border border-slate-200 bg-white shadow-sm space-y-6">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-base font-bold text-slate-800 tracking-tight flex items-center gap-2">
                <CheckCircle size={16} className="text-blue-600" />
                {t.dbDuplicationOverview}
              </h3>
              <p className="text-xs text-slate-500 mt-1">{t.dbDuplicationSub}</p>
            </div>
            <button
              onClick={() => onNavigate('duplicates')}
              className="text-xs text-blue-600 font-sans font-bold hover:text-blue-700 flex items-center gap-1 cursor-pointer transition-colors"
            >
              Merge Clean <ArrowRight size={14} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div
              onClick={() => onOpenTotalInventoryBreakdown?.('ALL')}
              className="p-4 bg-slate-50 hover:bg-blue-50/40 border border-slate-200/60 hover:border-blue-300 rounded-xl flex flex-col justify-center text-center cursor-pointer transition-all duration-150 group"
              title="Click to view Material Type & Monthly Breakdown"
            >
              <div className="flex items-center justify-center gap-1">
                <span className="text-[10px] uppercase tracking-widest font-mono text-slate-500 font-bold group-hover:text-blue-600">
                  Total Materials Indexed
                </span>
                <span className="text-[10px] text-blue-600 font-bold group-hover:translate-x-0.5 transition-transform">↗</span>
              </div>
              <span className="text-3xl font-bold font-sans text-slate-800 group-hover:text-blue-700 mt-2">
                {materials.length || 12}
              </span>
              <span className="text-[10px] text-blue-600/80 font-mono mt-1.5 underline-offset-2 group-hover:underline">
                View Material Types & Months
              </span>
            </div>
            <div className="p-4 bg-amber-50/40 border border-amber-200/40 rounded-xl flex flex-col justify-center text-center">
              <span className="text-[10px] uppercase tracking-widest font-mono text-amber-805 font-bold">Duplicate Flagged</span>
              <span className="text-3xl font-bold font-sans text-amber-800 mt-2">{activeDupeFlags} Pairs</span>
              <span className="text-[10px] text-amber-600 font-mono mt-1.5">Potential duplicate code</span>
            </div>
            <div className="p-4 bg-blue-50/20 border border-blue-100/40 rounded-xl flex flex-col justify-center text-center">
              <span className="text-[10px] uppercase tracking-widest font-mono text-blue-805 font-bold">Deduplicated Items</span>
              <span className="text-3xl font-bold font-sans text-blue-800 mt-2">{resolvedDupeFlags} Items</span>
              <span className="text-[10px] text-blue-600/80 font-mono mt-1.5">SAP MM aligned</span>
            </div>
          </div>

          {/* Asset balance diagram */}
          <div className="pt-2">
            <h4 className="text-xs font-mono uppercase tracking-widest font-bold text-slate-400 mb-3">{t.dbPlantShareValue}</h4>
            <div className="space-y-4">
              <div className="h-2 w-full rounded-full bg-slate-100 flex overflow-hidden border border-slate-200/50">
                {plantsWithStock.map((p, idx) => (
                  <div
                    key={`plant-bar-${p.name}-${idx}`}
                    className={`${p.color} h-full transition-all duration-300`}
                    style={{ width: `${p.pct}%` }}
                    title={`${p.name}: Rp ${p.val.toLocaleString()}`}
                  />
                ))}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4 pt-1">
                {plantsWithStock.map((p, idx) => (
                  <div key={`plant-legend-${p.name}-${idx}`} className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${p.color}`} />
                    <div>
                      <p className="text-xs text-slate-700 font-semibold font-sans">{p.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5">Rp ${(p.val / 1000).toFixed(1)}k ({p.pct}%)</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Module: Critical Intelligence Alerts */}
        <div className="p-5 rounded-xl border border-slate-200 bg-white shadow-sm space-y-6">
          <h3 className="text-base font-bold text-slate-800 tracking-tight flex items-center gap-2">
            <AlertTriangle size={16} className="text-blue-600" />
            {t.dbRecentAlerts}
          </h3>

          <div className="space-y-4 max-h-[340px] overflow-y-auto pr-1">
            {activeDupeFlags > 0 && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-100/80 flex gap-3">
                <div className="text-amber-600 shrink-0 mt-0.5">⚠️</div>
                <div>
                  <h4 className="text-xs font-bold text-amber-950 font-sans">Active Duplicates Unresolved</h4>
                  <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                    {activeDupeFlags} duplicate pairs are waiting in the clean pipeline. Consolidating saves estimated carrying capital.
                  </p>
                </div>
              </div>
            )}

            <div className="p-4 rounded-xl bg-rose-50 border border-rose-100/80 flex gap-3">
              <div className="text-rose-600 shrink-0 mt-0.5">🚨</div>
              <div>
                <h4 className="text-xs font-bold text-rose-950 font-sans">Carbon Steel Tube Bundle Decommissioned</h4>
                <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                  Reheater Boiler 1998 has been dismantled. Rp 56,000 active tube bundle stock at Pusri PIB plant is obsolete and should be scrapped.
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex gap-3">
              <div className="text-slate-600 shrink-0 mt-0.5">ℹ️</div>
              <div>
                <h4 className="text-xs font-bold text-slate-805 font-sans">Urgent PR-2026-00918 Redirect</h4>
                <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                  Fisher 667-EZ requested at Pusri PIB plant. Stock validation confirms 2 spare units exist at Pusri NPK1 plant!
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
