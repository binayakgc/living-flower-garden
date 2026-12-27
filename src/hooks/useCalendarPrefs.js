import { useCallback, useEffect, useState } from 'react';
import { loadPref, savePref } from '../utils/storage.js';
import { loadIndex, loadCountry, guessCountry, guessSubdiv } from '../calendar/holidays.js';
import { loadRegions, nearestSub } from '../calendar/regions.js';
import { deviceTimeZone, savedArea } from '../weather/location.js';

/**
 * The visitor's calendar choices: which country's holidays (and which state),
 * and an optional second calendar. Until the visitor picks for themselves, the
 * country comes from the device's time zone (or language), and the state from
 * their rounded "Use my area" location when they have turned that on, or else
 * from the time zone. Choices are remembered on this device only.
 */
async function autoGuess(index, alt) {
  const tz = deviceTimeZone();
  const country = guessCountry(index, tz, navigator.language);
  let sub = '', source = 'timezone';
  try {
    const data = await loadCountry(country);
    const area = savedArea();
    if (area && Object.keys(data.sub || {}).length) {
      const s = nearestSub(await loadRegions(country), area.lat, area.lon);
      if (s && data.sub[s]) { sub = s; source = 'area'; }
    }
    if (!sub) sub = guessSubdiv(country, tz, data);
  } catch { /* keep the whole country */ }
  return { country, sub, alt: alt ?? (country === 'NP' ? 'nepali' : ''), guessed: true, source };
}

export function useCalendarPrefs() {
  const [prefs, setPrefs] = useState(() => loadPref('calendar', null)); // { country, sub, alt }
  const [index, setIndex] = useState(null);
  const [data, setData] = useState(null); // the chosen country's holidays
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let alive = true;
    const reguess = async (idx) => {
      const g = await autoGuess(idx, loadPref('calendar', null)?.alt);
      if (alive) setPrefs((p) => (p && !p.guessed && p.country ? p : g));
    };
    loadIndex().then((idx) => {
      if (!alive) return;
      setIndex(idx);
      if (!loadPref('calendar', null)?.country) reguess(idx);
    }).catch(() => alive && setStatus('unavailable'));
    // turning "Use my area" on or off updates a guessed state straight away
    const onArea = () => loadIndex().then((idx) => { if (!loadPref('calendar', null)?.country) reguess(idx); }).catch(() => {});
    window.addEventListener('garden:myarea', onArea);
    return () => { alive = false; window.removeEventListener('garden:myarea', onArea); };
  }, []);

  useEffect(() => {
    if (!prefs?.country) return undefined;
    let alive = true;
    setStatus('loading');
    loadCountry(prefs.country)
      .then((d) => { if (alive) { setData(d); setStatus('ready'); } })
      .catch(() => { if (alive) { setData(null); setStatus('unavailable'); } });
    return () => { alive = false; };
  }, [prefs?.country]);

  const update = useCallback((change) => {
    setPrefs((p) => {
      if (p?.guessed && Object.keys(change).every((k) => k === 'alt')) {
        // a second calendar alone doesn't fix the place: keep finding it automatically
        savePref('calendar', { alt: change.alt });
        return { ...p, alt: change.alt };
      }
      const next = { country: '', sub: '', alt: '', ...p, ...change, guessed: false, source: 'chosen' };
      if (change.country && change.country !== p?.country) next.sub = change.sub ?? '';
      savePref('calendar', next);
      return next;
    });
  }, []);

  /** Go back to choosing automatically. */
  const reset = useCallback(() => {
    const alt = loadPref('calendar', null)?.alt;
    savePref('calendar', alt ? { alt } : null);
    loadIndex().then((idx) => autoGuess(idx, alt)).then(setPrefs).catch(() => {});
  }, []);

  return { prefs: prefs || { country: '', sub: '', alt: '' }, index, data, status, update, reset };
}
