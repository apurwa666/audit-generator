import React from 'react';
import { BS_MAX_YEAR, BS_MIN_YEAR, toAsciiDigits, todayBsParts } from '../utils/nepaliDate';

/** `2081` → `2081/82` (the format used throughout the reports). */
export function fiscalYearFromStart(startYear: number): string {
  return `${startYear}/${String((startYear + 1) % 100).padStart(2, '0')}`;
}

/** Start year of a stored fiscal year such as `2081/82` or `2081/082`, or null. */
export function fiscalYearStart(value: string | undefined | null): number | null {
  const match = toAsciiDigits(value || '').match(/^\s*(\d{4})/);
  return match ? Number(match[1]) : null;
}

/** Fiscal year running today: it starts on 1 Shrawan (month 4). */
function currentFiscalStart(): number {
  const today = todayBsParts();
  return today.month >= 4 ? today.year : today.year - 1;
}

/** Newest first: next fiscal year down to 2060/61, which covers every realistic audit year. */
const EARLIEST_LISTED = Math.max(BS_MIN_YEAR, 2060);
const fiscalYearOptions = (): number[] => {
  const latest = Math.min(currentFiscalStart() + 1, BS_MAX_YEAR - 1);
  return Array.from({ length: latest - EARLIEST_LISTED + 1 }, (_, i) => latest - i);
};

interface FiscalYearInputProps {
  /** Stored fiscal year, e.g. `2081/82`; empty string when unset. */
  value: string;
  onChange: (value: string) => void;
  className?: string;
  id?: string;
}

/** Fiscal-year dropdown (आ.व.): lists years as `2081/82`, newest first. */
export const FiscalYearInput: React.FC<FiscalYearInputProps> = ({ value, onChange, className = '', id }) => {
  const selected = fiscalYearStart(value);
  const options = fiscalYearOptions();
  // Keep an older saved year selectable even if it falls outside the list.
  if (selected !== null && !options.includes(selected)) options.push(selected);

  return (
    <div>
      <select
        id={id}
        value={selected ?? ''}
        onChange={(e) => onChange(e.target.value ? fiscalYearFromStart(Number(e.target.value)) : '')}
        className={`w-full font-mono cursor-pointer ${className}`}
      >
        <option value="">— आर्थिक वर्ष छान्नुहोस् (Select fiscal year) —</option>
        {options.map((year) => (
          <option key={year} value={year}>
            {fiscalYearFromStart(year)}
          </option>
        ))}
      </select>
      {selected !== null && (
        <p className="mt-1.5 text-xs font-medium text-slate-600">
          Shrawan 1, {selected} – Ashadh end, {selected + 1}
        </p>
      )}
    </div>
  );
};
