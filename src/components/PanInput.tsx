import React from 'react';
import { toAsciiDigits } from '../utils/nepaliDate';

export const PAN_LENGTH = 9;

/** Keeps digits only (Nepali ०-९ become 0-9) and cuts to 9 — also cleans pasted text like "PAN: 301 761 268". */
export const sanitizePan = (raw: string) => toAsciiDigits(raw).replace(/\D/g, '').slice(0, PAN_LENGTH);

interface PanInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  id?: string;
}

/** PAN / VAT number field: digits only, at most 9. */
export const PanInput: React.FC<PanInputProps> = ({ value, onChange, placeholder, className = '', id }) => {
  const digits = sanitizePan(value || '');
  const incomplete = digits.length > 0 && digits.length < PAN_LENGTH;

  return (
    <div>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        maxLength={PAN_LENGTH}
        value={digits}
        onChange={(e) => onChange(sanitizePan(e.target.value))}
        onKeyDown={(e) => {
          if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1 && !/[0-9०-९]/.test(e.key)) {
            e.preventDefault();
          }
        }}
        placeholder={placeholder}
        aria-invalid={incomplete}
        className={`w-full font-mono tracking-wider ${className} ${incomplete ? 'border-amber-500!' : ''}`}
      />
      {incomplete && (
        <p className="mt-1.5 text-xs font-medium text-amber-800">
          {digits.length}/{PAN_LENGTH} अंक — प्यान नं. ९ अंकको हुन्छ (PAN must be 9 digits)
        </p>
      )}
    </div>
  );
};
