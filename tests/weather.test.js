import { describe, it, expect } from 'vitest';
import { kindOf, describe as describeWx, sceneOf, formatTemp } from '../src/weather/conditions.js';
import { buildReminders, uvLevel } from '../src/weather/reminders.js';
import { seasonFor } from '../src/weather/season.js';
import { cityOfZone, pickPlace, round10km } from '../src/weather/location.js';
import { normalise } from '../src/weather/forecast.js';
import { skyState, presetHours } from '../src/garden/photo/sky.js';

describe('weather conditions', () => {
  it('sorts weather codes into kinds', () => {
    expect(kindOf(0)).toBe('clear');
    expect(kindOf(3)).toBe('cloudy');
    expect(kindOf(45)).toBe('fog');
    expect(kindOf(53)).toBe('rain');
    expect(kindOf(81)).toBe('rain');
    expect(kindOf(73)).toBe('snow');
    expect(kindOf(96)).toBe('storm');
    expect(kindOf(1, 40)).toBe('windy');
  });

  it('says sunny by day and clear at night', () => {
    expect(describeWx(0, { isDay: true }).text).toBe('Sunny');
    expect(describeWx(0, { isDay: false }).text).toBe('Clear');
    expect(describeWx(65).text).toBe('Heavy rain');
  });

  it('gives each weather its look in the garden', () => {
    expect(sceneOf(0).cloud).toBe(0);
    expect(sceneOf(63).rain).toBeGreaterThan(0.5);
    expect(sceneOf(95)).toMatchObject({ rain: 1, storm: 1 });
    expect(sceneOf(73).snow).toBeGreaterThan(0.5);
    expect(sceneOf(45).fog).toBe(1);
    expect(sceneOf(1, { wind: 45 }).windScale).toBeGreaterThan(sceneOf(1, { wind: 5 }).windScale);
  });

  it('formats temperatures in °C or °F', () => {
    expect(formatTemp(24.6, false)).toBe('25°');
    expect(formatTemp(20, true)).toBe('68°');
  });
});

describe('seasons', () => {
  it('flips the seasons between hemispheres', () => {
    const dec = new Date(2026, 11, 27);
    expect(seasonFor(dec, -33.4)).toBe('summer'); // Australia
    expect(seasonFor(dec, 51.5)).toBe('winter'); // UK
    expect(seasonFor(new Date(2026, 3, 10), -33.4)).toBe('autumn');
    expect(seasonFor(dec, 1.3)).toBeNull(); // near the equator
  });
});

describe('location privacy', () => {
  it('rounds positions to about 10 km', () => {
    expect(round10km(-33.43219)).toBe(-33.4);
    expect(round10km(151.31877)).toBe(151.3);
  });

  it('finds a city from the time zone without asking for location', () => {
    expect(cityOfZone('Australia/Sydney')).toBe('Sydney');
    expect(cityOfZone('America/Argentina/Buenos_Aires')).toBe('Buenos Aires');
    expect(cityOfZone('Etc/UTC')).toBeNull();
    expect(cityOfZone(null)).toBeNull();
  });

  it('prefers the place in the visitor\'s own time zone, rounded', () => {
    const results = [
      { name: 'Sydney', latitude: 46.15, longitude: -60.18, timezone: 'America/Glace_Bay' },
      { name: 'Sydney', latitude: -33.86785, longitude: 151.20732, timezone: 'Australia/Sydney' },
    ];
    expect(pickPlace(results, 'Australia/Sydney')).toEqual({ lat: -33.9, lon: 151.2, name: 'Sydney', approx: true });
  });
});

describe('reminders', () => {
  const day = (over) => Array.from({ length: 24 }, (_, hour) => ({ date: '2026-12-27', hour, pp: 0, uv: 0, code: 0, feels: 22, gusts: 10, ...over(hour) }));
  const now = { date: '2026-12-27', tomorrow: '2026-12-28', hour: 9.5, current: { code: 0 } };

  it('reminds about sunscreen when the UV will be high', () => {
    const r = buildReminders(day((h) => ({ uv: h === 13 ? 9.4 : 2 })), now);
    expect(r[0].id).toBe('uv');
    expect(r[0].text).toMatch(/sunscreen/i);
    expect(r[0].text).toMatch(/very high/);
  });

  it('reminds about an umbrella when rain is coming', () => {
    const r = buildReminders(day((h) => ({ pp: h >= 16 ? 70 : 10 })), now);
    expect(r.map((x) => x.id)).toContain('rain');
    expect(r.find((x) => x.id === 'rain').text).toMatch(/umbrella/i);
  });

  it('says so when it is raining right now', () => {
    const r = buildReminders(day(() => ({ pp: 80, code: 61 })), { ...now, current: { code: 61 } });
    expect(r.find((x) => x.id === 'rain').text).toMatch(/right now/);
  });

  it('puts storms first and shows at most two', () => {
    const r = buildReminders(day((h) => ({ code: h === 15 ? 95 : 0, uv: 10, feels: 35, gusts: 60 })), now);
    expect(r).toHaveLength(2);
    expect(r[0].id).toBe('storm');
  });

  it('looks at tomorrow late in the evening', () => {
    const hours = [...day(() => ({})), ...day((h) => ({ uv: h === 12 ? 11 : 1 })).map((x) => ({ ...x, date: '2026-12-28' }))];
    const r = buildReminders(hours, { ...now, hour: 21.2 });
    expect(r[0].text).toMatch(/Tomorrow/);
    expect(uvLevel(11)).toBe('extreme');
  });

  it('stays quiet on a mild, cloudy day', () => {
    expect(buildReminders(day(() => ({ uv: 1, code: 3 })), now)).toEqual([]);
  });
});

describe('forecast and the sky', () => {
  it('reads Open-Meteo\'s answer', () => {
    const f = normalise({
      timezone: 'Australia/Sydney',
      current: { temperature_2m: 24.8, weather_code: 51, wind_speed_10m: 13, is_day: 1, uv_index: 1.6 },
      hourly: { time: ['2026-12-27T13:00'], uv_index: [9], precipitation_probability: [40], weather_code: [2], apparent_temperature: [27], wind_gusts_10m: [30] },
      daily: { time: ['2026-12-27'], sunrise: ['2026-12-27T05:44'], sunset: ['2026-12-27T20:07'], weather_code: [53], temperature_2m_max: [25] },
    });
    expect(f.current).toMatchObject({ temp: 24.8, code: 51, isDay: true });
    expect(f.hours[0]).toMatchObject({ hour: 13, uv: 9, pp: 40 });
    expect(f.days[0].sunrise).toBeCloseTo(5.733, 2);
    expect(f.days[0].sunset).toBeCloseTo(20.117, 2);
  });

  it('follows the real sunrise and sunset', () => {
    const sun = { rise: 5.73, set: 20.12 };
    expect(skyState(4.5, sun).sunVis).toBeLessThan(0.05);
    expect(skyState(19.5, sun).day).toBeGreaterThan(0.9); // a long summer evening is still light
    expect(skyState(sun.set - 0.2, sun).photoSky).toBeGreaterThan(0.85);
    expect(presetHours(sun).evening).toBeCloseTo(19.92, 2);
  });
});
