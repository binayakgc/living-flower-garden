/**
 * Where the weather is for, without tracking anyone.
 *
 * By default no location is asked for at all: the device's time zone (for
 * example "Australia/Sydney") already says which part of the world it is in,
 * and the weather is shown for that zone's main city.
 *
 * Visitors can choose "Use my area" for nearer weather. The browser then asks
 * for permission, and the position is rounded to about 10 km on the device
 * before it is used, so no street or suburb is ever sent anywhere. It is kept
 * only on the visitor's device and can be forgotten from the weather menu.
 * The site has no server and stores no one's location.
 */
import { loadPref, savePref } from '../utils/storage.js';

const GEOCODE = 'https://geocoding-api.open-meteo.com/v1/search';
export const round10km = (v) => Math.round(v * 10) / 10; // 0.1° ≈ 11 km

export const deviceTimeZone = () => {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || null; } catch { return null; }
};

/** "America/Argentina/Buenos_Aires" -> "Buenos Aires"; null for zones that aren't places. */
export function cityOfZone(tz) {
  if (!tz || !tz.includes('/') || /^(Etc|SystemV|US|Canada|Brazil|Chile|Mexico)\//.test(tz)) return null;
  return tz.split('/').pop().replace(/_/g, ' ');
}

/** From geocoding results, the one in the visitor's own time zone (so "Sydney" is Sydney, Australia). */
export function pickPlace(results, tz) {
  if (!results?.length) return null;
  const r = results.find((x) => x.timezone === tz) || results[0];
  return { lat: round10km(r.latitude), lon: round10km(r.longitude), name: r.name, approx: true };
}

export async function placeFromTimeZone(tz = deviceTimeZone()) {
  const city = cityOfZone(tz);
  if (!city) return null;
  const cached = loadPref(`zonePlace:${tz}`, null);
  if (cached) return cached;
  const res = await fetch(`${GEOCODE}?name=${encodeURIComponent(city)}&count=10&language=en&format=json`, { referrerPolicy: 'no-referrer' });
  if (!res.ok) throw new Error('place lookup failed');
  const place = pickPlace((await res.json()).results, tz);
  if (place) savePref(`zonePlace:${tz}`, place);
  return place;
}

/** The visitor's area, only when they ask for it: rounded to ~10 km before it leaves this function. */
export function askForMyArea() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error('Location is not available in this browser')); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const area = { lat: round10km(pos.coords.latitude), lon: round10km(pos.coords.longitude), name: 'Your area', approx: false };
        savePref('myArea', area);
        window.dispatchEvent(new Event('garden:myarea'));
        resolve(area);
      },
      (err) => reject(new Error(err.code === 1 ? 'Location permission was not given' : 'Your area could not be found')),
      { enableHighAccuracy: false, maximumAge: 6 * 3600 * 1000, timeout: 12000 },
    );
  });
}

export const savedArea = () => loadPref('myArea', null);
export const forgetMyArea = () => { savePref('myArea', null); window.dispatchEvent(new Event('garden:myarea')); };
