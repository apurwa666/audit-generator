import { toAsciiDigits } from './nepaliDate';

/**
 * App-wide guard for every `<input type="number">`.
 *
 * Browsers let number fields accept `e`, `E`, `+` and `-` (scientific notation),
 * and some accept any letter. This guard lets through only:
 * - digits 0-9 (Nepali digits ०-९ are converted to 0-9),
 * - one decimal point,
 * - a minus sign, only on fields marked `data-allow-negative="true"`
 *   (for example VAT credits and accumulated losses). Typed into an empty field it starts
 *   a negative number; pressed after the digits it flips the number's sign.
 *
 * Pasted text is cleaned: `Rs. 1,50,000.00` becomes `150000.00`, and `(1,200)` becomes
 * `-1200` on fields that allow negatives. Anything else that is not a number is rejected.
 *
 * It is installed once on `document`, so it covers every number field, including ones added later.
 */

const isNumberInput = (target: EventTarget | null): target is HTMLInputElement =>
  target instanceof HTMLInputElement && target.type === 'number';

const allowsNegative = (input: HTMLInputElement) => input.dataset.allowNegative === 'true';

/** A number field is empty only when it has no value and no unparseable text in it. */
const isEmpty = (input: HTMLInputElement) => input.value === '' && !input.validity.badInput;



/** Sets the value in a way React's onChange notices. */
function setInputValue(input: HTMLInputElement, value: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

/** Turns pasted text into a plain number string, or null if it is not a number. */
export function sanitizeNumericText(raw: string, allowNegative: boolean): string | null {
  let text = toAsciiDigits(raw).trim();
  text = text.replace(/^(रु\.?|rs\.?|npr)\s*/i, '').replace(/[,\s]/g, '');

  let negative = false;
  const bracketed = text.match(/^\((.*)\)$/);
  if (bracketed) {
    negative = true;
    text = bracketed[1];
  } else if (text.startsWith('-')) {
    negative = true;
    text = text.slice(1);
  }

  if (!/^\d*\.?\d*$/.test(text) || !/\d/.test(text)) return null;
  if (negative && !allowNegative) return null;
  return negative ? `-${text}` : text;
}

function handleKeyDown(event: KeyboardEvent) {
  const input = event.target;
  if (!isNumberInput(input)) return;
  // Shortcuts (copy, paste, select all, undo) and named keys (Backspace, Tab, arrows) pass through.
  if (event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) return;

  const key = event.key;
  if (/[0-9]/.test(key)) return;

  if (/[०-९]/.test(key)) {
    // Nepali keyboard: type the matching 0-9 digit at the end of the value.
    event.preventDefault();
    if (!input.validity.badInput) setInputValue(input, input.value + toAsciiDigits(key));
    return;
  }

  if (key === '.' && !input.value.includes('.') && !input.validity.badInput) return;
  if (key === '-' && allowsNegative(input)) {
    if (isEmpty(input)) return; // typed at the start, as usual
    event.preventDefault();
    toggleSign(input);
    return;
  }

  event.preventDefault();
}

/**
 * Pressing `-` on a field that already holds a number flips its sign: `1500` becomes
 * `-1500`, and `-1500` becomes `1500`. Number fields expose no cursor position, so the
 * minus can't be typed in the middle; this lets users add it after typing the digits.
 */
function toggleSign(input: HTMLInputElement) {
  if (input.validity.badInput || input.value === '') return;
  const value = input.value;
  setInputValue(input, value.startsWith('-') ? value.slice(1) : `-${value}`);
}

/** Covers mobile keyboards and IMEs, which often don't report a usable `key` on keydown. */
function handleBeforeInput(event: InputEvent) {
  const input = event.target;
  if (!isNumberInput(input) || !event.data) return;
  if (event.inputType === 'insertFromPaste') return; // handled by the paste listener
  if (event.data === '-' && allowsNegative(input) && !isEmpty(input)) {
    // Mobile keyboards: same sign flip as on desktop.
    event.preventDefault();
    toggleSign(input);
    return;
  }
  const allowed = allowsNegative(input) ? /^[0-9.-]+$/ : /^[0-9.]+$/;
  if (!allowed.test(event.data)) event.preventDefault();
}

function handlePaste(event: ClipboardEvent) {
  const input = event.target;
  if (!isNumberInput(input)) return;
  event.preventDefault();
  const cleaned = sanitizeNumericText(event.clipboardData?.getData('text') ?? '', allowsNegative(input));
  // Number fields expose no cursor position, so a valid paste replaces the field's value.
  if (cleaned !== null) setInputValue(input, cleaned);
}

function handleDrop(event: DragEvent) {
  if (isNumberInput(event.target)) event.preventDefault();
}

/** Shows the numeric keypad on phones and tablets. */
function handleFocusIn(event: FocusEvent) {
  const input = event.target;
  if (isNumberInput(input) && !input.hasAttribute('inputmode')) {
    input.inputMode = allowsNegative(input) ? 'text' : 'decimal';
  }
}

let installed = false;

export function installNumericInputGuard() {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  document.addEventListener('keydown', handleKeyDown, true);
  document.addEventListener('beforeinput', handleBeforeInput as EventListener, true);
  document.addEventListener('paste', handlePaste, true);
  document.addEventListener('drop', handleDrop, true);
  document.addEventListener('focusin', handleFocusIn, true);
}
