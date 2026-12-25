/**
 * Global date reference for the daily message system.
 *
 * Everyone in the world shares the same "message day", based on UTC, so all
 * visitors see the same daily message no matter where they are or how often
 * they refresh. The day changes at 00:00 UTC.
 */
const MS_PER_DAY = 86400000;

/** Whole days since 1970-01-01 (UTC) for a given Date. */
export function utcDayNumber(date = new Date()) {
  return Math.floor(date.getTime() / MS_PER_DAY);
}

/** ISO yyyy-mm-dd of the UTC message day. */
export function utcDayKey(date = new Date()) {
  return new Date(utcDayNumber(date) * MS_PER_DAY).toISOString().slice(0, 10);
}

/** Human-readable label of the UTC message day, e.g. "26 December 2026". */
export function formatMessageDay(date = new Date(), locale) {
  const d = new Date(utcDayNumber(date) * MS_PER_DAY);
  return d.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/** Milliseconds until the next UTC midnight. */
export function msUntilNextUtcDay(date = new Date()) {
  return (utcDayNumber(date) + 1) * MS_PER_DAY - date.getTime();
}
