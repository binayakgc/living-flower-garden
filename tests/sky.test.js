import { describe, it, expect } from 'vitest';
import { skyState, windAt, SkyClock, PRESET_HOURS, RIDGE, GOLDEN_HOUR } from '../src/garden/photo/sky.js';

describe('sky clock', () => {
  it('has full daylight at noon and darkness at midnight', () => {
    expect(skyState(12.25).day).toBeGreaterThan(0.99);
    expect(skyState(0).day).toBeLessThan(0.01);
  });

  it('puts the sun on the ridge at sunrise and sunset and high at midday', () => {
    expect(skyState(6).sunY).toBeCloseTo(RIDGE, 3);
    expect(skyState(18.5).sunY).toBeCloseTo(RIDGE, 3);
    expect(skyState(12.25).sunY).toBeLessThan(0.1);
  });

  it('sets the sun where the photograph has it at the golden hour', () => {
    const s = skyState(GOLDEN_HOUR);
    expect(s.sunX).toBeGreaterThan(0.68);
    expect(s.sunX).toBeLessThan(0.72);
    expect(s.photoSky).toBeGreaterThan(0.85);
    expect(s.warm).toBe(1);
  });

  it('hides the sun and shows the moon at night', () => {
    const n = skyState(PRESET_HOURS.night);
    expect(n.sunVis).toBe(0);
    expect(n.moonA).toBeGreaterThan(0.9);
    expect(skyState(13).moonA).toBe(0);
  });

  it('is golden near the horizon and plain at midday', () => {
    expect(skyState(7).warm).toBeGreaterThan(0.6);
    expect(skyState(12.25).warm).toBe(0);
  });

  it('keeps the wind in a gentle range', () => {
    for (let t = 0; t < 600; t += 0.7) {
      const w = windAt(t);
      expect(w).toBeGreaterThanOrEqual(0.2);
      expect(w).toBeLessThanOrEqual(1.5);
    }
  });
});

describe('moving between times', () => {
  it('goes forward through the sunset from afternoon to night', () => {
    const c = new SkyClock(PRESET_HOURS.afternoon);
    c.setTarget(PRESET_HOURS.night);
    const seen = [];
    for (let i = 0; i < 400 && c.moving; i++) seen.push(c.update(1 / 30));
    expect(c.hour).toBeCloseTo(PRESET_HOURS.night, 5);
    expect(seen.some((h) => h > 18.4 && h < 19)).toBe(true);
    expect(seen.every((h) => h >= PRESET_HOURS.afternoon - 1e-6)).toBe(true);
  });

  it('goes forward through the sunrise from night to morning', () => {
    const c = new SkyClock(PRESET_HOURS.night);
    c.setTarget(PRESET_HOURS.morning);
    let crossedMidnight = false, last = c.hour;
    while (c.moving) { const h = c.update(1 / 30); if (h < last) crossedMidnight = true; last = h; }
    expect(crossedMidnight).toBe(true);
    expect(c.hour).toBeCloseTo(PRESET_HOURS.morning, 5);
  });

  it('steps straight back for small changes', () => {
    const c = new SkyClock(PRESET_HOURS.evening);
    c.setTarget(PRESET_HOURS.afternoon);
    const seen = [];
    while (c.moving) seen.push(c.update(1 / 30));
    expect(Math.max(...seen)).toBeLessThanOrEqual(PRESET_HOURS.evening + 1e-6);
  });

  it('runs a time-lapse day', () => {
    const c = new SkyClock(10);
    c.setCycle(1);
    c.update(3);
    expect(c.hour).toBeCloseTo(13, 5);
    c.update(12);
    expect(c.hour).toBeCloseTo(1, 5);
  });
});
