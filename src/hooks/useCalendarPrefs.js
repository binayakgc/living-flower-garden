import { useCallback, useEffect, useState } from 'react';
import { loadPref, savePref } from '../utils/storage.js';
import { loadIndex, loadCountry, guessCountry, guessSubdiv } from '../calendar/holidays.js';
import { deviceTimeZone } from '../weather/location.js';

/**
 * The visitor's calendar choices: which country's holidays (and which state),
 * and an optional second calendar. First guessed from the device's time zone
 * and language, then remembered on this device only.
 */
export function useCalendarPrefs() {
  const [prefs, setPrefs] = useState(() => loadPref('calendar', null)); // { country, sub, alt }
  const [index, setIndex] = useState(null);
  const [data, setData] = useState(null); // the chosen country's holidays
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let alive = true;
    loadIndex().then(async (idx) => {
      if (!alive) return;
      setIndex(idx);
      if (!prefs?.country) {
        const tz = deviceTimeZone();
        const country = guessCountry(idx, tz, navigator.language);
        let sub = '';
        try { sub = guessSubdiv(country, tz, await loadCountry(country)); } catch { /* keep whole country */ }
        if (alive) setPrefs((p) => p?.country ? p : { country, sub, alt: p?.alt ?? (country === 'NP' ? 'nepali' : ''), guessed: true });
      }
    }).catch(() => alive && setStatus('unavailable'));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      const next = { country: '', sub: '', alt: '', ...p, ...change, guessed: false };
      if (change.country && change.country !== p?.country) next.sub = change.sub ?? '';
      savePref('calendar', next);
      return next;
    });
  }, []);

  return { prefs: prefs || { country: '', sub: '', alt: '' }, index, data, status, update };
}
