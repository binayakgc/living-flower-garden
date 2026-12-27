/**
 * A second calendar shown beside the usual one: Nepali (Bikram Sambat), plus
 * the calendars every modern browser already knows (Chinese, Islamic, Hebrew,
 * Persian, Indian national, Ethiopian, Buddhist, Japanese).
 */
import { toBik } from 'bikram-sambat';

export const ALT_CALENDARS = [
  { id: '', label: 'None' },
  { id: 'nepali', label: 'Nepali (Bikram Sambat)' },
  { id: 'chinese', label: 'Chinese lunar' },
  { id: 'islamic-umalqura', label: 'Islamic (Hijri)' },
  { id: 'hebrew', label: 'Hebrew' },
  { id: 'persian', label: 'Persian (Solar Hijri)' },
  { id: 'indian', label: 'Indian national (Saka)' },
  { id: 'ethiopic', label: 'Ethiopian' },
  { id: 'buddhist', label: 'Buddhist (Thai)' },
  { id: 'japanese', label: 'Japanese era' },
];

export const NEPALI_MONTHS = ['Baisakh', 'Jestha', 'Asar', 'Shrawan', 'Bhadra', 'Asoj', 'Kartik', 'Mangsir', 'Poush', 'Magh', 'Falgun', 'Chaitra'];

const pad = (n) => String(n).padStart(2, '0');
const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// Noon UTC on the same calendar date, so the time zone can never tip the date over.
const noonUTC = (d) => new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12));
const fmtCache = new Map();
function fmt(cal, opts) {
  const k = cal + JSON.stringify(opts);
  if (!fmtCache.has(k)) fmtCache.set(k, new Intl.DateTimeFormat(`en-u-ca-${cal}`, { timeZone: 'UTC', ...opts }));
  return fmtCache.get(k);
}

/** { day, month, year } in the other calendar (month is 1-based). */
export function altParts(cal, d) {
  if (!cal) return null;
  try {
    if (cal === 'nepali') {
      const b = toBik(isoOf(d));
      return { day: b.day, month: b.month, year: b.year };
    }
    const parts = fmt(cal, { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(noonUTC(d));
    const get = (t) => parts.find((p) => p.type === t)?.value;
    return { day: parseInt(get('day'), 10), month: parseInt(get('month'), 10), year: parseInt(get('year') || get('relatedYear'), 10) };
  } catch {
    return null; // outside the converter's range, or a calendar this browser lacks
  }
}

/** The full date in the other calendar, e.g. "12 Poush 2083 BS" or "Rajab 18, 1448 AH". */
export function altFull(cal, d) {
  if (!cal) return '';
  try {
    if (cal === 'nepali') {
      const b = toBik(isoOf(d));
      return `${b.day} ${NEPALI_MONTHS[b.month - 1]} ${b.year} BS`;
    }
    return fmt(cal, { day: 'numeric', month: 'long', year: 'numeric' }).format(noonUTC(d)).replace(/\s*ERA1$/, ' EC');
  } catch {
    return '';
  }
}

/** The month name to label the first day of each month in the other calendar. */
export function altMonthName(cal, d) {
  try {
    if (cal === 'nepali') return NEPALI_MONTHS[toBik(isoOf(d)).month - 1];
    return fmt(cal, { month: 'short' }).format(noonUTC(d));
  } catch {
    return '';
  }
}

export function supportsCalendar(cal) {
  if (!cal || cal === 'nepali') return true;
  try {
    return new Intl.DateTimeFormat(`en-u-ca-${cal}`).resolvedOptions().calendar === cal;
  } catch {
    return false;
  }
}
