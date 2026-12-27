/**
 * The forecast from Open-Meteo (https://open-meteo.com): free, no account and
 * no key. Only the rounded coordinates are sent. Results are kept on the
 * device for 20 minutes so the service is asked rarely.
 */
import { loadPref, savePref } from '../utils/storage.js';

const API = 'https://api.open-meteo.com/v1/forecast';
const FRESH_MS = 20 * 60 * 1000;
const hourOf = (iso) => { const t = iso.slice(11, 16); return +t.slice(0, 2) + +t.slice(3, 5) / 60; };

/** Shapes Open-Meteo's answer into what the garden uses. */
export function normalise(d) {
  const c = d.current || {};
  const H = d.hourly || {};
  const D = d.daily || {};
  return {
    tz: d.timezone,
    current: {
      temp: c.temperature_2m, feels: c.apparent_temperature, code: c.weather_code ?? 0,
      wind: c.wind_speed_10m ?? 0, gusts: c.wind_gusts_10m ?? 0, cloud: c.cloud_cover, isDay: c.is_day !== 0, uv: c.uv_index ?? 0,
    },
    hours: (H.time || []).map((t, i) => ({
      date: t.slice(0, 10), hour: Math.floor(hourOf(t)),
      pp: H.precipitation_probability?.[i] ?? 0, uv: H.uv_index?.[i] ?? 0, code: H.weather_code?.[i] ?? 0,
      feels: H.apparent_temperature?.[i] ?? 20, gusts: H.wind_gusts_10m?.[i] ?? 0,
    })),
    days: (D.time || []).map((t, i) => ({
      date: t, code: D.weather_code?.[i] ?? 0, max: D.temperature_2m_max?.[i], min: D.temperature_2m_min?.[i],
      sunrise: D.sunrise?.[i] ? hourOf(D.sunrise[i]) : null, sunset: D.sunset?.[i] ? hourOf(D.sunset[i]) : null,
      uvMax: D.uv_index_max?.[i] ?? 0, ppMax: D.precipitation_probability_max?.[i] ?? 0,
    })),
    fetchedAt: Date.now(),
  };
}

export async function fetchForecast(lat, lon, { force = false } = {}) {
  const key = `forecast:${lat},${lon}`;
  const cached = loadPref(key, null);
  if (!force && cached && Date.now() - cached.fetchedAt < FRESH_MS) return cached;
  const q = new URLSearchParams({
    latitude: lat, longitude: lon, timezone: 'auto', forecast_days: '8',
    current: 'temperature_2m,apparent_temperature,weather_code,wind_speed_10m,wind_gusts_10m,cloud_cover,is_day,uv_index',
    hourly: 'precipitation_probability,uv_index,weather_code,apparent_temperature,wind_gusts_10m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max',
  });
  const res = await fetch(`${API}?${q}`, { referrerPolicy: 'no-referrer' });
  if (!res.ok) throw new Error('weather unavailable');
  const f = normalise(await res.json());
  savePref(key, f);
  return f;
}

/** Today's and tomorrow's dates and the current hour where the forecast is for. */
export function nowIn(tz) {
  const d = new Date();
  const fmt = (date) => {
    try { return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date); } catch { return date.toISOString().slice(0, 10); }
  };
  let hour = d.getHours() + d.getMinutes() / 60;
  try {
    const p = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(d).split(':');
    hour = +p[0] + +p[1] / 60;
  } catch { /* keep the device's hour */ }
  return { date: fmt(d), tomorrow: fmt(new Date(d.getTime() + 864e5)), hour };
}
