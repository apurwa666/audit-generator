import { describe, expect, it } from 'vitest';
import { sanitizeNumericText } from './numericInputGuard';
import { toFieldText, toNumber } from '../components/NumberInput';

describe('sanitizeNumericText (pasted amounts)', () => {
  it('strips currency, commas and spaces', () => {
    expect(sanitizeNumericText('Rs. 1,50,000.00', false)).toBe('150000.00');
    expect(sanitizeNumericText('रु. 2,500', false)).toBe('2500');
    expect(sanitizeNumericText('NPR 75', false)).toBe('75');
    expect(sanitizeNumericText(' 1 200 ', false)).toBe('1200');
  });

  it('converts Nepali digits', () => {
    expect(sanitizeNumericText('१,५००', false)).toBe('1500');
  });

  it('reads brackets and a minus sign as negative, only where negatives are allowed', () => {
    expect(sanitizeNumericText('(1,200)', true)).toBe('-1200');
    expect(sanitizeNumericText('-450.5', true)).toBe('-450.5');
    expect(sanitizeNumericText('(1,200)', false)).toBeNull();
    expect(sanitizeNumericText('-450.5', false)).toBeNull();
  });

  it('rejects text that is not a number', () => {
    expect(sanitizeNumericText('-', true)).toBeNull();
    expect(sanitizeNumericText('abc', false)).toBeNull();
    expect(sanitizeNumericText('1e5', false)).toBeNull();
    expect(sanitizeNumericText('1.2.3', false)).toBeNull();
    expect(sanitizeNumericText('', false)).toBeNull();
  });
});

describe('NumberInput value helpers', () => {
  it('reads saved values as numbers', () => {
    expect(toNumber(12.5)).toBe(12.5);
    expect(toNumber('-3')).toBe(-3);
    expect(toNumber('')).toBe(0);
    expect(toNumber(undefined)).toBe(0);
    expect(toNumber(NaN)).toBe(0);
  });

  it('shows 0 as an empty field and keeps other values as typed', () => {
    expect(toFieldText(0)).toBe('');
    expect(toFieldText('')).toBe('');
    expect(toFieldText(0.5)).toBe('0.5');
    expect(toFieldText(-1500)).toBe('-1500');
  });
});
