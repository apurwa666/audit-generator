import NepaliDate, { dateConfigMap } from 'nepali-date-converter';

/**
 * Bikram Sambat (B.S.) date helpers.
 *
 * Dates are stored as plain strings in `YYYY-MM-DD` (or `YYYY/MM/DD` for the
 * daybook) with ASCII digits and a 1-based month, e.g. `2082-03-31` is
 * 31 Ashadh 2082. Month lengths come from the converter's official table,
 * so a day that does not exist in a given B.S. month is rejected.
 */

export interface BsDateParts {
  year: number;
  /** 1 = Baisakh … 12 = Chaitra */
  month: number;
  day: number;
}

/** Calendar order (Baisakh first), as used by B.S. dates. */
export const BS_MONTHS: { en: string; np: string; configKey: keyof (typeof dateConfigMap)[string] }[] = [
  { en: 'Baisakh', np: 'बैशाख', configKey: 'Baisakh' },
  { en: 'Jestha', np: 'जेठ', configKey: 'Jestha' },
  { en: 'Ashadh', np: 'असार', configKey: 'Asar' },
  { en: 'Shrawan', np: 'साउन', configKey: 'Shrawan' },
  { en: 'Bhadra', np: 'भदौ', configKey: 'Bhadra' },
  { en: 'Ashwin', np: 'असोज', configKey: 'Aswin' },
  { en: 'Kartik', np: 'कात्तिक', configKey: 'Kartik' },
  { en: 'Mangsir', np: 'मङ्सिर', configKey: 'Mangsir' },
  { en: 'Poush', np: 'पुस', configKey: 'Poush' },
  { en: 'Magh', np: 'माघ', configKey: 'Magh' },
  { en: 'Falgun', np: 'फागुन', configKey: 'Falgun' },
  { en: 'Chaitra', np: 'चैत', configKey: 'Chaitra' },
];

export const BS_WEEKDAYS_NP = ['आइत', 'सोम', 'मंगल', 'बुध', 'बिही', 'शुक्र', 'शनि'];

const supportedYears = Object.keys(dateConfigMap).map(Number);
export const BS_MIN_YEAR = Math.min(...supportedYears);
export const BS_MAX_YEAR = Math.max(...supportedYears);

const NEPALI_DIGITS = '०१२३४५६७८९';

export function toNepaliDigits(value: string | number): string {
  return String(value).replace(/[0-9]/g, (d) => NEPALI_DIGITS[Number(d)]);
}

/** Converts Devanagari digits (०-९) to ASCII digits; other characters are kept. */
export function toAsciiDigits(value: string): string {
  return value.replace(/[०-९]/g, (d) => String(NEPALI_DIGITS.indexOf(d)));
}

const pad2 = (n: number) => String(n).padStart(2, '0');

export function getDaysInBsMonth(year: number, month: number): number | null {
  const yearConfig = dateConfigMap[String(year)];
  const monthMeta = BS_MONTHS[month - 1];
  if (!yearConfig || !monthMeta) return null;
  return yearConfig[monthMeta.configKey];
}

export function isValidBsDate({ year, month, day }: BsDateParts): boolean {
  const days = getDaysInBsMonth(year, month);
  return days !== null && Number.isInteger(day) && day >= 1 && day <= days;
}

/** Explains why a complete date is invalid, in Nepali and English. */
export function describeInvalidBsDate({ year, month, day }: BsDateParts): string | null {
  if (year < BS_MIN_YEAR || year > BS_MAX_YEAR) {
    return `वर्ष ${BS_MIN_YEAR} देखि ${BS_MAX_YEAR} भित्र हुनुपर्छ (Year must be ${BS_MIN_YEAR}–${BS_MAX_YEAR} B.S.)`;
  }
  if (month < 1 || month > 12) {
    return 'महिना ०१ देखि १२ सम्म मात्र (Month must be 01–12)';
  }
  const days = getDaysInBsMonth(year, month);
  if (days !== null && (day < 1 || day > days)) {
    const m = BS_MONTHS[month - 1];
    return `${year} ${m.np} मा ${toNepaliDigits(days)} दिन मात्र छन् (${m.en} ${year} has ${days} days)`;
  }
  return null;
}

/** Parses `YYYY-MM-DD` / `YYYY/MM/DD` (ASCII or Devanagari digits). Returns null if not a real B.S. date. */
export function parseBsDate(value: string | undefined | null): BsDateParts | null {
  if (!value) return null;
  const match = toAsciiDigits(value.trim()).match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (!match) return null;
  const parts = { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
  return isValidBsDate(parts) ? parts : null;
}

export function formatBsDate(parts: BsDateParts, separator: '-' | '/' = '-'): string {
  return [parts.year, pad2(parts.month), pad2(parts.day)].join(separator);
}

export function todayBsParts(): BsDateParts {
  const today = new NepaliDate();
  return { year: today.getYear(), month: today.getMonth() + 1, day: today.getDate() };
}

export function todayBs(separator: '-' | '/' = '-'): string {
  return formatBsDate(todayBsParts(), separator);
}

/** Weekday index (0 = Sunday/आइतबार) of a B.S. date. */
export function getBsWeekday(parts: BsDateParts): number {
  return new NepaliDate(parts.year, parts.month - 1, parts.day).getDay();
}

export function bsToAdDate(parts: BsDateParts): Date {
  return new NepaliDate(parts.year, parts.month - 1, parts.day).toJsDate();
}

export function adToBsParts(date: Date): BsDateParts | null {
  try {
    const nd = new NepaliDate(date);
    return { year: nd.getYear(), month: nd.getMonth() + 1, day: nd.getDate() };
  } catch {
    return null;
  }
}

/** Last day of Ashadh that closes a fiscal year written like `2081/82` or `2081/082`. */
export function fiscalYearEndBs(fiscalYear: string, separator: '-' | '/' = '-'): string {
  const startYear = parseInt(toAsciiDigits(fiscalYear).split('/')[0], 10);
  const endYear = Number.isFinite(startYear) ? startYear + 1 : todayBsParts().year;
  const days = getDaysInBsMonth(endYear, 3) ?? 32;
  return formatBsDate({ year: endYear, month: 3, day: days }, separator);
}

const ordinal = (n: number) => {
  const rem100 = n % 100;
  if (rem100 >= 11 && rem100 <= 13) return `${n}th`;
  const suffix = ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th';
  return `${n}${suffix}`;
};

/**
 * Formats a stored B.S. date for reports, e.g. `31st Ashadh 2082 B.S. (July 16, 2025)`.
 * Values that are not a valid B.S. date (older free-text entries) are returned unchanged.
 */
export function formatBsDateLong(value: string | undefined | null, options: { withAd?: boolean } = {}): string {
  const parts = parseBsDate(value);
  if (!parts) return value || '';
  const text = `${ordinal(parts.day)} ${BS_MONTHS[parts.month - 1].en} ${parts.year} B.S.`;
  if (!options.withAd) return text;
  const ad = bsToAdDate(parts).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  return `${text} (${ad})`;
}

const LEGACY_MONTH_ALIASES: Record<string, number> = {
  baisakh: 1, baishakh: 1, vaisakh: 1,
  jestha: 2, jeth: 2,
  ashadh: 3, asadh: 3, asar: 3, ashad: 3, asad: 3, ashar: 3,
  shrawan: 4, saun: 4, sawan: 4,
  bhadra: 5, bhadau: 5,
  ashwin: 6, aswin: 6, ashoj: 6, asoj: 6,
  kartik: 7, kattik: 7,
  mangsir: 8, mansir: 8,
  poush: 9, push: 9, paush: 9,
  magh: 10,
  falgun: 11, phalgun: 11,
  chaitra: 12, chait: 12,
};

/**
 * Converts older saved values to `YYYY-MM-DD` B.S.:
 * - free text such as `31st Ashadh 2082 (July 15, 2025)` or `2081 Asar 31`
 * - A.D. ISO dates such as `2024-12-04` (years before 2050 are treated as A.D.)
 * Returns the value unchanged when it cannot be understood.
 */
export function migrateLegacyDate(value: string | undefined | null, separator: '-' | '/' = '-'): string {
  if (!value) return '';
  const raw = toAsciiDigits(value.trim());

  const iso = raw.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (iso) {
    const year = Number(iso[1]);
    if (year < 2050) {
      const bs = adToBsParts(new Date(year, Number(iso[2]) - 1, Number(iso[3])));
      return bs ? formatBsDate(bs, separator) : value;
    }
    const parsed = parseBsDate(raw);
    return parsed ? formatBsDate(parsed, separator) : value;
  }

  const dayFirst = raw.match(/(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]+)[\s,]+(\d{4})/i);
  const yearFirst = raw.match(/(\d{4})[\s,]+([a-z]+)[\s,]+(\d{1,2})/i);
  const candidate = dayFirst
    ? { day: Number(dayFirst[1]), monthName: dayFirst[2], year: Number(dayFirst[3]) }
    : yearFirst
    ? { day: Number(yearFirst[3]), monthName: yearFirst[2], year: Number(yearFirst[1]) }
    : null;
  if (candidate) {
    const month = LEGACY_MONTH_ALIASES[candidate.monthName.toLowerCase()];
    const parts = month ? { year: candidate.year, month, day: candidate.day } : null;
    if (parts && isValidBsDate(parts)) return formatBsDate(parts, separator);
  }
  return value;
}
