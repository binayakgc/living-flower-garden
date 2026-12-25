import { useCallback, useEffect, useState } from 'react';
import { DAILY_MESSAGES } from '../data/dailyMessages.js';
import { SURPRISE_MESSAGES } from '../data/surpriseMessages.js';
import { dailyMessage, drawSurprise } from '../utils/messages.js';
import { formatMessageDay, msUntilNextUtcDay, utcDayKey } from '../utils/date.js';
import { loadPref, savePref } from '../utils/storage.js';

/**
 * Daily messages: one per flower, identical for every visitor on the same
 * UTC day, stable across refreshes, and refreshed automatically at 00:00 UTC.
 */
export function useDailyMessages() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    // re-render exactly when the next message day begins
    const id = setTimeout(() => setNow(new Date()), msUntilNextUtcDay(now) + 500);
    return () => clearTimeout(id);
  }, [now]);

  const getDaily = useCallback((key) => dailyMessage(DAILY_MESSAGES, key, now), [now]);
  return { getDaily, dayLabel: formatMessageDay(now), dayKey: utcDayKey(now) };
}

/**
 * Surprise messages: random per visitor, no repeats until a flower's pool is
 * exhausted. Progress is remembered on this device only.
 */
export function useSurpriseMessages() {
  return useCallback((key) => {
    const list = SURPRISE_MESSAGES[key] || [];
    const all = loadPref('surprise', {});
    const { index, state } = drawSurprise(list.length, all[key]);
    all[key] = state;
    savePref('surprise', all);
    return { text: list[index] || '', seen: state.seen.length, total: list.length };
  }, []);
}
