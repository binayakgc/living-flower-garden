import { describe, it, expect } from 'vitest';
import { DAILY_MESSAGES } from '../src/data/dailyMessages.js';
import { SURPRISE_MESSAGES } from '../src/data/surpriseMessages.js';
import { FLOWERS } from '../src/data/flowers.js';
import { dailyIndex, dailyMessage, drawSurprise } from '../src/utils/messages.js';
import { utcDayKey, msUntilNextUtcDay } from '../src/utils/date.js';

const keys = FLOWERS.map((f) => f.key);

describe('message libraries', () => {
  it('has 365 unique daily messages for every flower', () => {
    for (const k of keys) {
      const list = DAILY_MESSAGES[k];
      expect(list.length, k).toBe(365);
      expect(new Set(list).size, `${k} has duplicates`).toBe(list.length);
    }
  });
  it('never repeats a flower\'s message within a year of days', () => {
    const start = Date.UTC(2027, 0, 1);
    for (const k of keys) {
      const seen = new Set();
      for (let d = 0; d < 365; d++) seen.add(dailyMessage(DAILY_MESSAGES, k, new Date(start + d * 86400000)));
      expect(seen.size, k).toBe(365);
    }
  });
  it('no message appears under two flowers', () => {
    const all = keys.flatMap((k) => DAILY_MESSAGES[k]);
    expect(new Set(all).size).toBe(all.length);
  });
  it('has a separate surprise library for every flower', () => {
    for (const k of keys) {
      expect(SURPRISE_MESSAGES[k].length, k).toBeGreaterThanOrEqual(25);
      const overlap = SURPRISE_MESSAGES[k].filter((m) => DAILY_MESSAGES[k].includes(m));
      expect(overlap, `${k} surprise overlaps daily`).toEqual([]);
    }
  });
});

describe('daily message selection', () => {
  it('is identical for the whole UTC day, regardless of time or refresh', () => {
    const morning = new Date('2026-12-26T00:00:01Z');
    const night = new Date('2026-12-26T23:59:59Z');
    for (const k of keys) expect(dailyMessage(DAILY_MESSAGES, k, morning)).toBe(dailyMessage(DAILY_MESSAGES, k, night));
  });
  it('is the same for visitors in different time zones at the same instant', () => {
    // a Date is an absolute instant; local time zone does not enter the calculation
    const instant = new Date(Date.UTC(2026, 11, 26, 9, 30));
    expect(utcDayKey(instant)).toBe('2026-12-26');
    expect(dailyIndex('rose', 50, instant)).toBe(dailyIndex('rose', 50, new Date(instant.getTime())));
  });
  it('changes when a new UTC day begins and cycles through every message before repeating', () => {
    const start = Date.UTC(2026, 0, 1);
    const seen = new Set();
    for (let d = 0; d < 50; d++) seen.add(dailyIndex('tulip', 50, new Date(start + d * 86400000)));
    expect(seen.size).toBe(50);
    const a = dailyIndex('tulip', 50, new Date(start));
    const b = dailyIndex('tulip', 50, new Date(start + 86400000));
    expect(a).not.toBe(b);
  });
  it('knows when the next message day starts', () => {
    expect(msUntilNextUtcDay(new Date('2026-12-26T23:59:00Z'))).toBe(60000);
  });
});

describe('surprise messages', () => {
  it('never repeats until the pool is exhausted, then resets without an immediate repeat', () => {
    const N = 30;
    let state = { seen: [], last: -1 };
    const first = new Set();
    for (let i = 0; i < N; i++) {
      const r = drawSurprise(N, state);
      expect(first.has(r.index)).toBe(false);
      first.add(r.index);
      state = r.state;
    }
    expect(first.size).toBe(N);
    const last = state.last;
    const next = drawSurprise(N, state);
    expect(next.index).not.toBe(last);
    expect(next.state.seen.length).toBe(1);
  });
});
