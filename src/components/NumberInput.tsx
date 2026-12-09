import React, { useEffect, useState } from 'react';

type NativeInputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange'>;

export interface NumberInputProps extends NativeInputProps {
  /** The saved number. 0, '' and missing values show as an empty field. */
  value: number | string | null | undefined;
  /** Called with the parsed number whenever the field holds a complete number (0 when cleared). */
  onValueChange: (value: number) => void;
  /** Lets the user enter negative numbers (see numericInputGuard for how `-` behaves). */
  allowNegative?: boolean;
}

/** The saved value as a number; anything unparseable counts as 0. */
export function toNumber(value: number | string | null | undefined): number {
  const n = typeof value === 'number' ? value : parseFloat(value ?? '');
  return Number.isFinite(n) ? n : 0;
}

/** What the field shows for a saved value: empty for 0, so the placeholder shows. */
export function toFieldText(value: number | string | null | undefined): string {
  const n = toNumber(value);
  return n === 0 ? '' : String(n);
}

/** An amount as it reads on paper: Indian grouping and paisa, e.g. 15,00,000.00. */
export function formatAmount(value: number): string {
  return value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
}

/**
 * Number field for amounts.
 *
 * It keeps exactly what the user typed, so partial numbers such as `0`, `0.` or `-` stay on
 * screen instead of being wiped by a re-render, and it only reports complete numbers.
 * Text the browser cannot read as a number is never saved as 0: the last good value is kept,
 * and the field is outlined in red if the user leaves it in that state.
 *
 * While the field is not being edited it shows the amount grouped, e.g. 15,00,000.00, so an
 * extra or missing zero is easy to spot; clicking or tabbing in shows the plain number.
 *
 * Keyboard filtering (digits, one decimal point, Nepali digits, the minus sign) is done
 * app-wide by numericInputGuard; this component opts fields into negatives.
 */
export const NumberInput: React.FC<NumberInputProps> = ({
  value,
  onValueChange,
  allowNegative = false,
  className = '',
  onBlur,
  onFocus,
  title,
  ...rest
}) => {
  const [focused, setFocused] = useState(false);
  // Mirrors the DOM value exactly. When the browser holds unparseable text it reports '',
  // and keeping '' here too stops React from overwriting what the user is typing.
  const [text, setText] = useState(() => toFieldText(value));
  const [invalid, setInvalid] = useState(false);

  // Follow changes made elsewhere (loading an audit, auto-calculation), but not the echo of
  // our own typing: '0.50' and 0.5 are the same number, so the typed text is kept.
  useEffect(() => {
    if (toNumber(text) !== toNumber(value)) {
      setText(toFieldText(value));
      setInvalid(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    setInvalid(false);
    if (input.validity.badInput) {
      // Half-typed, e.g. '-' or '1.': wait for the rest instead of saving 0.
      setText('');
      return;
    }
    setText(input.value);
    const n = input.value === '' ? 0 : parseFloat(input.value);
    if (Number.isFinite(n)) onValueChange(n);
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setFocused(true);
    onFocus?.(e);
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setFocused(false);
    if (e.target.validity.badInput) {
      // Left unfinished: restore the last good value and flag it.
      setText(toFieldText(value));
      setInvalid(true);
    }
    onBlur?.(e);
  };

  const invalidClass = invalid ? 'ring-2 ring-rose-500 border-rose-500' : '';
  const invalidTitle = invalid ? 'यो संख्या मान्य थिएन, अघिल्लो रकम राखिएको छ (Not a valid number — previous amount kept)' : title;

  // Not being edited: show the grouped amount. Number fields can't show commas, so this is text.
  if (!focused && text !== '') {
    return (
      <input
        {...rest}
        type="text"
        inputMode="decimal"
        value={formatAmount(toNumber(text))}
        onChange={() => undefined}
        onFocus={handleFocus}
        onBlur={onBlur}
        data-allow-negative={allowNegative ? 'true' : undefined}
        aria-invalid={invalid || undefined}
        title={invalidTitle}
        className={`${className} ${invalidClass}`}
      />
    );
  }

  return (
    <input
      {...rest}
      type="number"
      value={text}
      onChange={handleChange}
      onFocus={handleFocus}
      onBlur={handleBlur}
      data-allow-negative={allowNegative ? 'true' : undefined}
      aria-invalid={invalid || undefined}
      title={invalidTitle}
      className={`${className} ${invalidClass}`}
    />
  );
};
