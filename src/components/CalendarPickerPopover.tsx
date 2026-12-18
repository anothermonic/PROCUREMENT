/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  X,
  Sparkles,
  Clock,
  Check
} from 'lucide-react';
import { parseToDateInputValue, formatFromDateInput } from '../utils/dateUtils';

export interface CalendarPickerPopoverProps {
  isOpen: boolean;
  initialValue: string;
  anchorRect?: { top: number; left: number; bottom: number; right: number };
  onSelectDate: (formattedDate: string) => void;
  onClose: () => void;
  title?: string;
}

const MONTH_NAMES_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const MONTH_ABBR_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'
];

const DAY_NAMES_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

// Presets commonly used in procurement
const QUICK_PRESETS = [
  { label: '31-Des-26', value: '31-Des-26', desc: 'Akhir 2026' },
  { label: '30-Jun-26', value: '30-Jun-26', desc: 'Semester 1 2026' },
  { label: '31-Des-25', value: '31-Des-25', desc: 'Akhir 2025' },
  { label: '30-Jun-25', value: '30-Jun-25', desc: 'Semester 1 2025' },
  { label: '15-Mei-24', value: '15-Mei-24', desc: 'Revisi 2024' },
  { label: 'ASAP (Urgent)', value: 'ASAP (Urgent)', desc: 'Segera' },
];

export function CalendarPickerPopover({
  isOpen,
  initialValue,
  onSelectDate,
  onClose,
  title = 'Pilih Tanggal Kebutuhan (Tgl Butuh)'
}: CalendarPickerPopoverProps) {
  // Parse initial date
  const [viewYear, setViewYear] = useState<number>(() => {
    const iso = parseToDateInputValue(initialValue);
    if (iso) {
      const y = parseInt(iso.split('-')[0], 10);
      if (!isNaN(y)) return y;
    }
    return 2026;
  });

  const [viewMonth, setViewMonth] = useState<number>(() => {
    const iso = parseToDateInputValue(initialValue);
    if (iso) {
      const m = parseInt(iso.split('-')[1], 10) - 1;
      if (!isNaN(m) && m >= 0 && m <= 11) return m;
    }
    return 11; // Default to December
  });

  const [selectedDay, setSelectedDay] = useState<number | null>(() => {
    const iso = parseToDateInputValue(initialValue);
    if (iso) {
      const d = parseInt(iso.split('-')[2], 10);
      if (!isNaN(d)) return d;
    }
    return 31;
  });

  // Direct ISO input value for native date picker fallback
  const [nativeIsoDate, setNativeIsoDate] = useState<string>(() => {
    return parseToDateInputValue(initialValue);
  });

  // Sync state when opened with initialValue
  useEffect(() => {
    if (isOpen) {
      const iso = parseToDateInputValue(initialValue);
      setNativeIsoDate(iso);
      if (iso) {
        const parts = iso.split('-');
        const y = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10) - 1;
        const d = parseInt(parts[2], 10);
        if (!isNaN(y)) setViewYear(y);
        if (!isNaN(m) && m >= 0 && m <= 11) setViewMonth(m);
        if (!isNaN(d)) setSelectedDay(d);
      } else {
        setViewYear(2026);
        setViewMonth(11);
        setSelectedDay(31);
      }
    }
  }, [isOpen, initialValue]);

  // Handle escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Calculate calendar grid days
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay(); // 0 = Sunday
  const daysInCurrentMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

  const prevMonthCells: number[] = [];
  for (let i = firstDayOfWeek - 1; i >= 0; i--) {
    prevMonthCells.push(daysInPrevMonth - i);
  }

  const currentMonthCells: number[] = [];
  for (let i = 1; i <= daysInCurrentMonth; i++) {
    currentMonthCells.push(i);
  }

  const totalGridCells = prevMonthCells.length + currentMonthCells.length;
  const nextMonthCellsNeeded = (7 - (totalGridCells % 7)) % 7;
  const nextMonthCells: number[] = [];
  for (let i = 1; i <= nextMonthCellsNeeded; i++) {
    nextMonthCells.push(i);
  }

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear(viewYear - 1);
    } else {
      setViewMonth(viewMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear(viewYear + 1);
    } else {
      setViewMonth(viewMonth + 1);
    }
  };

  const handleSelectDay = (day: number, month = viewMonth, year = viewYear) => {
    setSelectedDay(day);
    setViewMonth(month);
    setViewYear(year);

    const padDay = day < 10 ? `0${day}` : `${day}`;
    const monthAbbr = MONTH_ABBR_ID[month];
    const shortYear = String(year).slice(-2);
    const formattedDate = `${padDay}-${monthAbbr}-${shortYear}`;

    onSelectDate(formattedDate);
    onClose();
  };

  const handleApplyPreset = (val: string) => {
    onSelectDate(val);
    onClose();
  };

  const handleNativeDateChange = (isoVal: string) => {
    setNativeIsoDate(isoVal);
    if (isoVal) {
      const formatted = formatFromDateInput(isoVal);
      onSelectDate(formatted);
      onClose();
    }
  };

  // Check today
  const today = new Date();
  const isToday = (day: number, month: number, year: number) => {
    return (
      today.getDate() === day &&
      today.getMonth() === month &&
      today.getFullYear() === year
    );
  };

  const isSelected = (day: number, month: number, year: number) => {
    return selectedDay === day && viewMonth === month && viewYear === year;
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
      {/* Backdrop to dismiss on click outside */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Interactive Calendar Dialog Box - Always Centered & Visible */}
      <div
        className="relative w-full max-w-sm bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden font-sans text-slate-800 z-10 animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 p-4 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="p-2 bg-white/20 rounded-lg shrink-0">
                <CalendarIcon size={18} className="text-white" />
              </span>
              <div>
                <h4 className="text-sm font-bold font-mono tracking-wide uppercase text-white">
                  {title}
                </h4>
                <p className="text-xs text-emerald-100">
                  Nilai saat ini:{' '}
                  <strong className="font-mono text-white bg-emerald-800/60 px-2 py-0.5 rounded ml-1">
                    {initialValue || '-'}
                  </strong>
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-emerald-100 hover:text-white hover:bg-white/20 transition-colors cursor-pointer"
              title="Tutup kalender"
            >
              <X size={18} />
            </button>
          </div>

          {/* Direct Date Input Bar */}
          <div className="mt-3 bg-white/10 rounded-lg p-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono text-emerald-100 shrink-0">
              Input Langsung:
            </span>
            <input
              type="date"
              value={nativeIsoDate}
              onChange={(e) => handleNativeDateChange(e.target.value)}
              className="px-2 py-1 bg-white text-slate-800 rounded font-mono text-xs font-bold shadow-xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-300"
            />
          </div>
        </div>

        {/* Month & Year Navigation Bar */}
        <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <button
            type="button"
            onClick={handlePrevMonth}
            className="p-2 hover:bg-slate-200 rounded-lg text-slate-700 transition-colors cursor-pointer active:scale-95"
            title="Bulan sebelumnya"
          >
            <ChevronLeft size={18} />
          </button>

          <div className="flex items-center gap-2 font-mono">
            {/* Month selector */}
            <select
              value={viewMonth}
              onChange={(e) => setViewMonth(parseInt(e.target.value, 10))}
              className="bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-xs font-bold text-slate-800 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-2xs"
            >
              {MONTH_NAMES_ID.map((name, idx) => (
                <option key={name} value={idx}>
                  {name}
                </option>
              ))}
            </select>

            {/* Year selector */}
            <select
              value={viewYear}
              onChange={(e) => setViewYear(parseInt(e.target.value, 10))}
              className="bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-xs font-bold text-slate-800 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-2xs"
            >
              {[2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030].map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleNextMonth}
            className="p-2 hover:bg-slate-200 rounded-lg text-slate-700 transition-colors cursor-pointer active:scale-95"
            title="Bulan berikutnya"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        {/* Day-of-Week Column Headers */}
        <div className="grid grid-cols-7 gap-1 px-3 pt-2 text-center text-[11px] font-mono font-bold text-slate-500 uppercase">
          {DAY_NAMES_ID.map((d, i) => (
            <div key={d} className={i === 0 ? 'text-red-500' : ''}>
              {d}
            </div>
          ))}
        </div>

        {/* Calendar Day Grid */}
        <div className="grid grid-cols-7 gap-1.5 p-3">
          {/* Previous Month Cells */}
          {prevMonthCells.map((day) => {
            const prevM = viewMonth === 0 ? 11 : viewMonth - 1;
            const prevY = viewMonth === 0 ? viewYear - 1 : viewYear;
            return (
              <button
                key={`prev-${day}`}
                type="button"
                onClick={() => handleSelectDay(day, prevM, prevY)}
                className="h-9 rounded-lg text-xs font-mono text-slate-300 hover:bg-slate-100 hover:text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
                title={`Pilih ${day} ${MONTH_NAMES_ID[prevM]} ${prevY}`}
              >
                {day}
              </button>
            );
          })}

          {/* Current Month Cells */}
          {currentMonthCells.map((day) => {
            const selected = isSelected(day, viewMonth, viewYear);
            const todayItem = isToday(day, viewMonth, viewYear);

            return (
              <button
                key={`curr-${day}`}
                type="button"
                onClick={() => handleSelectDay(day, viewMonth, viewYear)}
                className={`h-9 rounded-lg text-xs font-mono font-bold flex items-center justify-center cursor-pointer transition-all ${
                  selected
                    ? 'bg-emerald-600 text-white shadow-md scale-105 ring-2 ring-emerald-400'
                    : todayItem
                    ? 'bg-emerald-50 text-emerald-800 border-2 border-emerald-400 hover:bg-emerald-100'
                    : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-900 active:scale-95'
                }`}
                title={`Klik untuk memilih tanggal ${day} ${MONTH_NAMES_ID[viewMonth]} ${viewYear}`}
              >
                {day}
              </button>
            );
          })}

          {/* Next Month Cells */}
          {nextMonthCells.map((day) => {
            const nextM = viewMonth === 11 ? 0 : viewMonth + 1;
            const nextY = viewMonth === 11 ? viewYear + 1 : viewYear;
            return (
              <button
                key={`next-${day}`}
                type="button"
                onClick={() => handleSelectDay(day, nextM, nextY)}
                className="h-9 rounded-lg text-xs font-mono text-slate-300 hover:bg-slate-100 hover:text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
                title={`Pilih ${day} ${MONTH_NAMES_ID[nextM]} ${nextY}`}
              >
                {day}
              </button>
            );
          })}
        </div>

        {/* Quick Presets / Pilihan Cepat */}
        <div className="p-3 bg-slate-50 border-t border-slate-200">
          <div className="text-[10px] font-mono uppercase font-bold text-slate-500 mb-2 flex items-center gap-1">
            <Sparkles size={12} className="text-emerald-600" />
            <span>Pilihan Cepat Pengadaan:</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {QUICK_PRESETS.map((preset) => {
              const isActive = initialValue === preset.value;
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => handleApplyPreset(preset.value)}
                  className={`px-2 py-1.5 rounded-md text-[11px] font-mono text-center truncate cursor-pointer transition-colors shadow-2xs ${
                    isActive
                      ? 'bg-emerald-600 text-white font-bold'
                      : 'bg-white border border-slate-200 text-slate-700 hover:border-emerald-400 hover:bg-emerald-50'
                  }`}
                  title={`${preset.label} (${preset.desc})`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer with Actions */}
        <div className="px-4 py-3 bg-slate-100 border-t border-slate-200 flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={() => {
              const t = new Date();
              handleSelectDay(t.getDate(), t.getMonth(), t.getFullYear());
            }}
            className="px-3 py-1.5 rounded-lg text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 font-mono font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Clock size={13} />
            Hari Ini
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-mono font-semibold cursor-pointer transition-colors"
            >
              Batal
            </button>
            {selectedDay !== null && (
              <button
                type="button"
                onClick={() => handleSelectDay(selectedDay, viewMonth, viewYear)}
                className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-mono font-bold flex items-center gap-1 shadow-sm cursor-pointer transition-colors"
              >
                <Check size={14} />
                Pilih
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
