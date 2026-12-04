import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  BS_MAX_YEAR,
  BS_MIN_YEAR,
  BS_MONTHS,
  BS_WEEKDAYS_NP,
  BsDateParts,
  describeInvalidBsDate,
  formatBsDate,
  getBsWeekday,
  getDaysInBsMonth,
  parseBsDate,
  toAsciiDigits,
  toNepaliDigits,
  todayBsParts,
} from '../utils/nepaliDate';

interface NepaliDateInputProps {
  /** Stored B.S. date, e.g. `2082-03-31` (or `2082/03/31` with `separator="/"`). Empty string when unset. */
  value: string;
  onChange: (value: string) => void;
  separator?: '-' | '/';
  /** Sizing / colour classes for the text box. */
  className?: string;
  /** Smaller icon and no helper line, for table cells such as the daybook. */
  compact?: boolean;
  id?: string;
  ariaLabel?: string;
}

const POPOVER_WIDTH = 304;
const POPOVER_HEIGHT = 372;

const toDigits = (text: string) => toAsciiDigits(text).replace(/\D/g, '').slice(0, 8);

/** Formats up to 8 typed digits as YYYY-MM-DD, adding a separator only once digits follow it. */
function maskDigits(digits: string, separator: string): string {
  let out = digits.slice(0, 4);
  if (digits.length > 4) out += separator + digits.slice(4, 6);
  if (digits.length > 6) out += separator + digits.slice(6, 8);
  return out;
}

function partsFromDigits(digits: string): BsDateParts | null {
  if (digits.length !== 8) return null;
  return { year: Number(digits.slice(0, 4)), month: Number(digits.slice(4, 6)), day: Number(digits.slice(6, 8)) };
}

/** Cursor index that sits right after the n-th digit of the masked text. */
function caretAfterDigits(masked: string, digitCount: number): number {
  if (digitCount <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < masked.length; i++) {
    if (/\d/.test(masked[i]) && ++seen === digitCount) return i + 1;
  }
  return masked.length;
}

export const NepaliDateInput: React.FC<NepaliDateInputProps> = ({
  value,
  onChange,
  separator = '-',
  className = '',
  compact = false,
  id,
  ariaLabel,
}) => {
  const displayFor = useCallback((stored: string) => maskDigits(toDigits(stored || ''), separator), [separator]);

  const [text, setText] = useState(() => displayFor(value));
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<{ year: number; month: number }>(() => {
    const p = parseBsDate(value) ?? todayBsParts();
    return { year: p.year, month: p.month };
  });
  const [position, setPosition] = useState<{ top: number; left: number }>({ top: 0, left: 0 });

  const inputRef = useRef<HTMLInputElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const pendingCaret = useRef<number | null>(null);

  // Follow changes made outside this field (loading a sample, picking from the calendar, resets).
  useEffect(() => {
    setText((current) => (toDigits(current) === toDigits(value || '') ? current : displayFor(value)));
  }, [value, displayFor]);

  useLayoutEffect(() => {
    const input = inputRef.current;
    if (pendingCaret.current !== null && input && document.activeElement === input) {
      input.setSelectionRange(pendingCaret.current, pendingCaret.current);
    }
    pendingCaret.current = null;
  }, [text]);

  const digits = toDigits(text);
  const typedParts = partsFromDigits(digits);
  const error = typedParts ? describeInvalidBsDate(typedParts) : null;
  const validParts = typedParts && !error ? typedParts : null;

  const commit = (parts: BsDateParts) => {
    const formatted = formatBsDate(parts, separator);
    setText(formatted);
    onChange(formatted);
  };

  const handleTextChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value;
    const caret = event.target.selectionStart ?? raw.length;
    const nextDigits = toDigits(raw);
    const masked = maskDigits(nextDigits, separator);
    pendingCaret.current = caretAfterDigits(masked, toDigits(raw.slice(0, caret)).length);
    setText(masked);

    if (nextDigits.length === 0) {
      onChange('');
      return;
    }
    const parts = partsFromDigits(nextDigits);
    if (parts && !describeInvalidBsDate(parts)) onChange(formatBsDate(parts, separator));
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape' && open) {
      setOpen(false);
      return;
    }
    if (event.altKey && event.key === 'ArrowDown') {
      event.preventDefault();
      openCalendar();
      return;
    }
    // Only digits (0-9 or ०-९) may be typed; separators are added automatically.
    if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.length === 1 && !/[0-9०-९]/.test(event.key)) {
      event.preventDefault();
    }
  };

  const handleBlur = () => {
    // An unfinished or impossible date is not kept: show the last valid date again.
    if (digits.length > 0 && !validParts) setText(displayFor(value));
  };

  const updatePosition = useCallback(() => {
    const rect = wrapperRef.current?.getBoundingClientRect();
    if (!rect) return;
    const spaceBelow = window.innerHeight - rect.bottom;
    const top = spaceBelow >= POPOVER_HEIGHT + 8 || rect.top < POPOVER_HEIGHT + 8 ? rect.bottom + 6 : rect.top - POPOVER_HEIGHT - 6;
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - POPOVER_WIDTH - 8));
    setPosition({ top, left });
  }, []);

  const openCalendar = () => {
    const p = validParts ?? parseBsDate(value) ?? todayBsParts();
    setView({ year: p.year, month: p.month });
    updatePosition();
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!wrapperRef.current?.contains(target) && !popoverRef.current?.contains(target)) setOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        inputRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [open, updatePosition]);

  const shiftMonth = (delta: number) => {
    setView(({ year, month }) => {
      let m = month + delta;
      let y = year;
      if (m < 1) { m = 12; y -= 1; }
      if (m > 12) { m = 1; y += 1; }
      if (y < BS_MIN_YEAR || y > BS_MAX_YEAR) return { year, month };
      return { year: y, month: m };
    });
  };

  const pickDay = (day: number) => {
    commit({ year: view.year, month: view.month, day });
    setOpen(false);
    inputRef.current?.focus();
  };

  const today = todayBsParts();
  const daysInView = getDaysInBsMonth(view.year, view.month) ?? 30;
  const leadingBlanks = getBsWeekday({ year: view.year, month: view.month, day: 1 });
  const selected = validParts ?? parseBsDate(value);

  const readable = validParts
    ? `वि.सं. ${toNepaliDigits(validParts.year)} ${BS_MONTHS[validParts.month - 1].np} ${toNepaliDigits(validParts.day)}, ${BS_WEEKDAYS_NP[getBsWeekday(validParts)]}बार (${validParts.day} ${BS_MONTHS[validParts.month - 1].en} ${validParts.year})`
    : null;

  return (
    <div ref={wrapperRef} className="relative">
      <input
        ref={inputRef}
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        maxLength={10}
        value={text}
        onChange={handleTextChange}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        placeholder={`YYYY${separator}MM${separator}DD`}
        aria-label={ariaLabel}
        aria-invalid={Boolean(error)}
        title={error ?? 'वि.सं. मिति (Bikram Sambat date)'}
        style={{ paddingRight: compact ? '1.85rem' : '3rem' }}
        className={`w-full font-mono ${className} ${error ? 'border-rose-500! bg-rose-50!' : ''}`}
      />
      <button
        type="button"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => (open ? setOpen(false) : openCalendar())}
        className={`no-print absolute top-1/2 -translate-y-1/2 flex items-center justify-center rounded-md text-emerald-700 hover:bg-emerald-50 cursor-pointer ${
          compact ? 'right-0.5 w-6 h-6' : 'right-1.5 w-9 h-9'
        }`}
        aria-label="पात्रो खोल्नुहोस् (Open B.S. calendar)"
        aria-expanded={open}
        title="पात्रो (Calendar)"
      >
        <CalendarDays className={compact ? 'w-3.5 h-3.5' : 'w-5 h-5'} />
      </button>

      {!compact && (error || readable) && (
        <p className={`mt-1.5 text-xs font-medium ${error ? 'text-rose-700' : 'text-emerald-800'}`}>{error ?? readable}</p>
      )}

      {open &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label="वि.सं. पात्रो (Bikram Sambat calendar)"
            className="no-print fixed z-[100] rounded-2xl border border-slate-300 bg-white p-3 shadow-2xl font-sans text-slate-900"
            style={{ top: position.top, left: position.left, width: POPOVER_WIDTH }}
          >
            <div className="flex items-center gap-1.5 mb-2">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
                aria-label="अघिल्लो महिना (Previous month)"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <select
                value={view.month}
                onChange={(event) => setView((v) => ({ ...v, month: Number(event.target.value) }))}
                className="flex-1 min-w-0 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm font-bold"
                aria-label="महिना (Month)"
              >
                {BS_MONTHS.map((m, index) => (
                  <option key={m.en} value={index + 1}>
                    {m.np} ({m.en})
                  </option>
                ))}
              </select>
              <select
                value={view.year}
                onChange={(event) => setView((v) => ({ ...v, year: Number(event.target.value) }))}
                className="w-[4.6rem] rounded-lg border border-slate-300 bg-white px-1.5 py-1.5 text-sm font-bold font-mono"
                aria-label="वर्ष (Year)"
              >
                {Array.from({ length: BS_MAX_YEAR - BS_MIN_YEAR + 1 }, (_, i) => BS_MIN_YEAR + i).map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
                aria-label="पछिल्लो महिना (Next month)"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-slate-500 mb-1">
              {BS_WEEKDAYS_NP.map((d, i) => (
                <div key={d} className={i === 6 ? 'text-rose-600' : ''}>
                  {d}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: leadingBlanks }, (_, i) => (
                <div key={`blank-${i}`} />
              ))}
              {Array.from({ length: daysInView }, (_, i) => i + 1).map((day) => {
                const isSelected =
                  selected?.year === view.year && selected?.month === view.month && selected?.day === day;
                const isToday = today.year === view.year && today.month === view.month && today.day === day;
                const isSaturday = (leadingBlanks + day - 1) % 7 === 6;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => pickDay(day)}
                    aria-pressed={isSelected}
                    aria-label={`${view.year} ${BS_MONTHS[view.month - 1].en} ${day}`}
                    className={`h-9 rounded-lg text-sm font-bold cursor-pointer transition ${
                      isSelected
                        ? 'bg-emerald-700 text-white'
                        : isToday
                        ? 'ring-2 ring-emerald-500 text-emerald-900 hover:bg-emerald-50'
                        : isSaturday
                        ? 'text-rose-600 hover:bg-rose-50'
                        : 'text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    {toNepaliDigits(day)}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 pt-2.5 border-t border-slate-200 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  commit(today);
                  setOpen(false);
                  inputRef.current?.focus();
                }}
                className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold hover:bg-emerald-100 cursor-pointer"
              >
                आज (Today)
              </button>
              <button
                type="button"
                onClick={() => {
                  setText('');
                  onChange('');
                  setOpen(false);
                  inputRef.current?.focus();
                }}
                className="px-3 py-1.5 rounded-lg text-slate-600 border border-slate-200 text-xs font-bold hover:bg-slate-100 cursor-pointer"
              >
                खाली गर्नुहोस् (Clear)
              </button>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
