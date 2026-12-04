import React, { useEffect, useState } from 'react';
import { BS_MAX_YEAR, BS_MIN_YEAR, toAsciiDigits, toNepaliDigits } from '../utils/nepaliDate';

/** `2081` → `2081/82` (the format used throughout the reports). */
export function fiscalYearFromStart(startYear: number): string {
  return `${startYear}/${String((startYear + 1) % 100).padStart(2, '0')}`;
}

/** Start year of a stored fiscal year such as `2081/82` or `2081/082`, or null. */
export function fiscalYearStart(value: string | undefined | null): number | null {
  const match = toAsciiDigits(value || '').match(/^\s*(\d{4})/);
  return match ? Number(match[1]) : null;
}

const isSupported = (year: number) => year >= BS_MIN_YEAR && year < BS_MAX_YEAR;

interface FiscalYearInputProps {
  /** Stored fiscal year, e.g. `2081/82`; empty string when unset. */
  value: string;
  onChange: (value: string) => void;
  className?: string;
  id?: string;
}

/**
 * Fiscal-year field: the user types only the 4-digit B.S. starting year (e.g. 2081);
 * the closing year (/82) is filled in automatically. Only digits can be typed.
 */
export const FiscalYearInput: React.FC<FiscalYearInputProps> = ({ value, onChange, className = '', id }) => {
  const storedStart = fiscalYearStart(value);
  const [text, setText] = useState(storedStart ? String(storedStart) : '');

  // Follow changes made elsewhere (loading a sample, the current year updating the previous year).
  useEffect(() => {
    setText(storedStart ? String(storedStart) : '');
  }, [storedStart]);

  const typedYear = text.length === 4 ? Number(text) : null;
  const error =
    typedYear !== null && !isSupported(typedYear)
      ? `वर्ष ${BS_MIN_YEAR} देखि ${BS_MAX_YEAR - 1} भित्र हुनुपर्छ (Year must be ${BS_MIN_YEAR}–${BS_MAX_YEAR - 1} B.S.)`
      : null;
  const validYear = typedYear !== null && !error ? typedYear : null;

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const digits = toAsciiDigits(event.target.value).replace(/\D/g, '').slice(0, 4);
    setText(digits);
    if (digits.length === 0) onChange('');
    else if (digits.length === 4 && isSupported(Number(digits))) onChange(fiscalYearFromStart(Number(digits)));
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!event.ctrlKey && !event.metaKey && !event.altKey && event.key.length === 1 && !/[0-9०-९]/.test(event.key)) {
      event.preventDefault();
    }
  };

  // An unfinished or out-of-range year is not kept: show the last valid year again.
  const handleBlur = () => {
    if (text.length > 0 && validYear === null) setText(storedStart ? String(storedStart) : '');
  };

  const suffix = validYear !== null ? `/${String((validYear + 1) % 100).padStart(2, '0')}` : '/YY';

  return (
    <div>
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          placeholder="YYYY"
          aria-invalid={Boolean(error)}
          aria-describedby={id ? `${id}-hint` : undefined}
          style={{ paddingRight: '3.75rem' }}
          className={`w-full font-mono ${className} ${error ? 'border-rose-500! bg-rose-50!' : ''}`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono font-bold ${
            validYear !== null ? 'text-slate-700' : 'text-slate-300'
          }`}
        >
          {suffix}
        </span>
      </div>
      <p id={id ? `${id}-hint` : undefined} className={`mt-1.5 text-xs font-medium ${error ? 'text-rose-700' : 'text-slate-600'}`}>
        {error ??
          (validYear !== null
            ? `आ.व. ${toNepaliDigits(fiscalYearFromStart(validYear))} (Shrawan ${validYear} – Ashadh ${validYear + 1})`
            : 'सुरु वर्ष मात्र लेख्नुहोस्, जस्तै 2081 (Type the starting year only, e.g. 2081)')}
      </p>
    </div>
  );
};
