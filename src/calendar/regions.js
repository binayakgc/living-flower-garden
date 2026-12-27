/**
 * Which state or region a (rounded) location is in, worked out on the device
 * from a small list of places in that country (public/regions, built by
 * scripts/build-regions.py from GeoNames). The location never leaves the device.
 */
const BASE = `${import.meta.env.BASE_URL || '/'}regions/`;
const cache = new Map();

export function loadRegions(code) {
  if (!cache.has(code)) {
    cache.set(code, fetch(`${BASE}${code}.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null));
  }
  return cache.get(code);
}

const MAX_KM = 60; // further than this from any known place: don't guess

/** The state code nearest to lat/lon, or '' when unsure. */
export function nearestSub(regions, lat, lon) {
  if (!regions?.p?.length || lat == null || lon == null) return '';
  const k = Math.cos((lat * Math.PI) / 180);
  let best = null, bestD = Infinity;
  for (const p of regions.p) {
    const dy = p[0] - lat, dx = (p[1] - lon) * k;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = p; }
  }
  const km = Math.sqrt(bestD) * 111;
  if (!best || km > MAX_KM || best[2] < 0) return '';
  return regions.subs[best[2]] || '';
}
