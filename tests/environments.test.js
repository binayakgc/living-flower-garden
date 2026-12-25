import { describe, it, expect } from 'vitest';
import { periodForHour, envForHour, ENVIRONMENTS, PERIOD_INFO } from '../src/data/environments.js';

describe('time-of-day environments', () => {
  it('maps local hours to the four periods', () => {
    expect(periodForHour(7)).toBe('morning');
    expect(periodForHour(13)).toBe('afternoon');
    expect(periodForHour(18)).toBe('evening');
    expect(periodForHour(23)).toBe('night');
    expect(periodForHour(3)).toBe('night');
  });
  it('has the required greetings', () => {
    expect(PERIOD_INFO.morning.greeting).toBe('Good morning! A new day is another chance to bloom.');
    expect(PERIOD_INFO.night.greeting).toBe('Let your worries rest. Tomorrow is another beautiful possibility.');
  });
  it('blends smoothly between environments (no jumps minute to minute)', () => {
    for (let h = 0; h < 24; h += 1 / 60) {
      const a = envForHour(h), b = envForHour(h + 1 / 60);
      expect(Math.abs(a.stars - b.stars)).toBeLessThan(0.05);
      expect(Math.abs(a.skyTop[2] - b.skyTop[2])).toBeLessThan(4);
    }
  });
  it('shows stars and fireflies only at night', () => {
    expect(envForHour(1).stars).toBe(ENVIRONMENTS.night.stars);
    expect(envForHour(13).stars).toBe(0);
    expect(envForHour(1).fireflies).toBeGreaterThan(envForHour(13).fireflies);
  });
});
