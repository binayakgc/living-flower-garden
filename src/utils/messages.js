/**
 * Message selection logic (pure functions — unit tested in tests/).
 */
import { utcDayNumber } from './date.js';
import { hashString } from './random.js';

/**
 * Deterministic daily pick. Within a library of N messages, consecutive days
 * walk through every message before any repeats (day + offset mod N), and
 * each flower has its own offset so flowers don't move in lock-step.
 */
export function dailyIndex(flowerKey, length, date = new Date()) {
  if (!length) return -1;
  const day = utcDayNumber(date);
  const offset = hashString(flowerKey) % length;
  return (((day + offset) % length) + length) % length;
}

export function dailyMessage(library, flowerKey, date = new Date()) {
  const list = library[flowerKey] || [];
  const i = dailyIndex(flowerKey, list.length, date);
  return i < 0 ? '' : list[i];
}

/**
 * Surprise pool: draw random messages without repeating until every message
 * has been seen, then reset — but never show the last message twice in a row.
 * `state` is { seen: number[], last: number } and is persisted per visitor.
 */
export function drawSurprise(length, state = { seen: [], last: -1 }, random = Math.random) {
  if (!length) return { index: -1, state };
  let seen = (state.seen || []).filter((i) => i >= 0 && i < length);
  if (seen.length >= length) seen = [];
  const available = [];
  for (let i = 0; i < length; i++) if (!seen.includes(i) && !(length > 1 && i === state.last)) available.push(i);
  const pool = available.length ? available : [...Array(length).keys()].filter((i) => i !== state.last);
  const index = pool[Math.floor(random() * pool.length)];
  return { index, state: { seen: [...seen, index], last: index } };
}
