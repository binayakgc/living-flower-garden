import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { newYearKind, greeting } from '../src/calendar/worldNewYears.js';
import { altParts, altFull } from '../src/calendar/altCalendars.js';
import { appliesIn, guessCountry, categoryLabel } from '../src/calendar/holidays.js';

const load = (cc) => JSON.parse(readFileSync(new URL(`../public/holidays/${cc}.json`, import.meta.url), 'utf8'));
const on = (data, date, sub) => data.h.filter((r) => r[0] === date && (!sub || r[4] === '*' || r[4].includes(sub))).map((r) => r[1]);

describe('holiday data', () => {
  it('has Australian state holidays', () => {
    const au = load('AU');
    expect(on(au, '2027-10-04', 'NSW')).toContain('Labour Day');
    expect(on(au, '2027-06-14', 'NSW')).toContain("King's Birthday");
    expect(on(au, '2027-06-14', 'QLD')).not.toContain("King's Birthday"); // Queensland's is in October
    expect(on(au, '2027-11-02', 'VIC')).toContain('Melbourne Cup Day');
  });
  it('has Nepal festivals', () => {
    const np = load('NP');
    expect(on(np, '2027-04-14')).toContain('Nepali New Year');
    expect(on(np, '2027-10-09')).toContain('Bijaya Dashami');
  });
  it('filters by state', () => {
    expect(appliesIn({ where: '*' }, 'NSW')).toBe(true);
    expect(appliesIn({ where: ['VIC'] }, 'NSW')).toBe(false);
    expect(appliesIn({ where: ['VIC'] }, '')).toBe(true);
    expect(categoryLabel('bank')).toBe('Bank holiday');
  });
  it('guesses the country from the time zone, then the language', () => {
    const idx = { countries: ['AU', 'NP', 'US'], tz: { 'Australia/Sydney': 'AU', 'Asia/Kathmandu': 'NP' } };
    expect(guessCountry(idx, 'Asia/Kathmandu', 'en-US')).toBe('NP');
    expect(guessCountry(idx, 'Mars/Base', 'en-AU')).toBe('AU');
  });
});

describe('other calendars and New Years', () => {
  it('converts to the Nepali calendar', () => {
    expect(altParts('nepali', new Date(2027, 3, 14))).toEqual({ day: 1, month: 1, year: 2084 });
    expect(altFull('nepali', new Date(2026, 11, 27))).toBe('12 Poush 2083 BS');
  });
  it('recognises New Years by name, first day only', () => {
    expect(newYearKind('Nepali New Year')).toBe('nepali');
    expect(newYearKind('Chinese New Year (Spring Festival)')).toBe('lunar');
    expect(newYearKind('Chinese New Year (Second Day)')).toBeNull();
    expect(newYearKind("Chinese New Year's Eve")).toBeNull();
    expect(newYearKind('Songkran Festival')).toBe('songkran');
    expect(newYearKind('Labour Day')).toBeNull();
  });
  it('greets in the tradition', () => {
    const g = greeting('nepali', new Date(2027, 3, 14), 'NP');
    expect(g.title).toBe('Happy Nepali New Year');
    expect(g.year).toBe('2084 BS');
    expect(greeting('lunar', new Date(2027, 1, 6), 'CN').year).toBe('Year of the Goat');
    expect(greeting('rosh', new Date(2027, 9, 2), 'IL').fireworks).toBe(false);
  });
});

import { nearestSub } from '../src/calendar/regions.js';
const regions = (cc) => JSON.parse(readFileSync(new URL(`../public/regions/${cc}.json`, import.meta.url), 'utf8'));

describe('state from a rounded location', () => {
  it('finds the Australian state', () => {
    const au = regions('AU');
    expect(nearestSub(au, -33.4, 151.3)).toBe('NSW'); // Central Coast
    expect(nearestSub(au, -37.8, 145.0)).toBe('VIC'); // Melbourne
    expect(nearestSub(au, -27.5, 153.0)).toBe('QLD'); // Brisbane
    expect(nearestSub(au, -31.9, 115.9)).toBe('WA'); // Perth
  });
  it('finds US states and stays quiet far from anywhere', () => {
    const us = regions('US');
    expect(nearestSub(us, 34.1, -118.2)).toBe('CA');
    expect(nearestSub(us, 45.5, -122.7)).toBe('OR');
    expect(nearestSub(us, 0, -150)).toBe('');
  });
});
