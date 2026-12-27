import { describe, it, expect } from 'vitest';
import { isNewYearsDay, secondsToNewYear, comingYear } from '../src/hooks/useNewYear.js';

describe('New Year timing (local time)', () => {
  it('knows New Year\'s Day', () => {
    expect(isNewYearsDay(new Date(2027, 0, 1, 15, 0))).toBe(true);
    expect(isNewYearsDay(new Date(2027, 0, 2, 0, 1))).toBe(false);
    expect(isNewYearsDay(new Date(2026, 11, 31, 23, 59))).toBe(false);
  });

  it('counts down only on New Year\'s Eve', () => {
    expect(secondsToNewYear(new Date(2026, 11, 31, 23, 59, 50))).toBeCloseTo(10, 5);
    expect(secondsToNewYear(new Date(2026, 11, 31, 12, 0, 0))).toBeCloseTo(43200, 5);
    expect(secondsToNewYear(new Date(2026, 11, 30, 23, 59, 50))).toBeNull();
    expect(secondsToNewYear(new Date(2027, 0, 1, 0, 0, 1))).toBeNull();
  });

  it('welcomes the right year', () => {
    expect(comingYear(new Date(2026, 11, 31))).toBe(2027);
    expect(comingYear(new Date(2027, 0, 1))).toBe(2027);
  });
});
