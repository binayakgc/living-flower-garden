/** Tiny, failure-tolerant localStorage helpers (private mode, quota, SSR). */
const PREFIX = 'bloom:';
export function loadPref(key, fallback) {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}
export function savePref(key, value) {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* storage unavailable: preferences simply aren't remembered */
  }
}
