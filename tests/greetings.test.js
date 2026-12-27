import { describe, it, expect } from 'vitest';
import { DAILY_GREETINGS, dailyGreeting, msUntilLocalMidnight } from '../src/data/greetings.js';
import { DAILY_MESSAGES } from '../src/data/dailyMessages.js';

describe('daily greeting', () => {
  it('has 365 unique greetings', () => {
    expect(DAILY_GREETINGS.length).toBe(365);
    expect(new Set(DAILY_GREETINGS).size).toBe(365);
  });
  it('never repeats within 365 days, across a leap year', () => {
    const seen = new Set();
    for (let d = 0; d < 365; d++) seen.add(dailyGreeting(new Date(2028, 0, 1 + d, 12)));
    expect(seen.size).toBe(365);
  });
  it('stays the same all day and changes the next day', () => {
    const a = dailyGreeting(new Date(2027, 4, 10, 0, 1));
    expect(dailyGreeting(new Date(2027, 4, 10, 23, 59))).toBe(a);
    expect(dailyGreeting(new Date(2027, 4, 11, 0, 1))).not.toBe(a);
  });
  it('reads well at any time of day and fits the card', () => {
    for (const g of DAILY_GREETINGS) {
      expect(g, g).not.toMatch(/\b(today|tonight|tomorrow|morning|evening|afternoon|night)\b/i);
      expect(g.length, g).toBeLessThanOrEqual(52);
    }
  });
  it('does not copy the flower messages', () => {
    const flower = new Set(Object.values(DAILY_MESSAGES).flat().map((m) => m.replace(/[.!]$/, '')));
    expect(DAILY_GREETINGS.filter((g) => flower.has(g))).toEqual([]);
  });
  it('counts down to the next local midnight', () => {
    expect(msUntilLocalMidnight(new Date(2027, 4, 10, 23, 0))).toBe(3600000);
  });
});
