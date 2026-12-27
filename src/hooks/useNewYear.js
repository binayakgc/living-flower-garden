import { useEffect, useRef, useState } from 'react';
import { todaysNewYear, nextNewYear, NEW_YEARS } from '../calendar/worldNewYears.js';

/** True on 1 January (the visitor's own local date). */
export const isNewYearsDay = (d) => d.getMonth() === 0 && d.getDate() === 1;

/** The year being welcomed: next year while it is still December, otherwise this year. */
export const comingYear = (d) => d.getFullYear() + (d.getMonth() === 11 ? 1 : 0);

/** Seconds left until midnight on New Year's Eve, or null on any other day. */
export function secondsToNewYear(d) {
  if (d.getMonth() !== 11 || d.getDate() !== 31) return null;
  const midnight = new Date(d.getFullYear() + 1, 0, 1);
  return Math.max(0, (midnight - d) / 1000);
}

/**
 * The New Year moments, all in the visitor's local time:
 *  - on New Year's Eve, a countdown in the last 10 seconds before midnight,
 *    then the big 'midnight' show for everyone who is on the page;
 *  - on 1 January, a 'welcome' show and wish as soon as they enter the garden.
 * For trying it out at any time: ?newyear (the 1 January welcome) or
 * ?newyear=midnight (a countdown that starts a few seconds after entering).
 *
 * Other New Years (Nepali, Lunar, Nowruz, Songkran…) greet visitors whose chosen
 * country or second calendar celebrates them. Preview one with ?newyear=nepali,
 * ?newyear=lunar, ?newyear=nowruz and so on.
 */
export function useNewYear(entered, calPrefs) {
  const [show, setShow] = useState(null); // { kind, id, year }
  const [countdown, setCountdown] = useState(null); // 10 … 1
  const previewRef = useRef(null);
  if (previewRef.current === null) {
    const q = new URLSearchParams(window.location.search);
    previewRef.current = q.has('newyear') ? q.get('newyear') || 'welcome' : '';
  }
  const welcomed = useRef(false);

  // 1 January: fireworks and a wish as soon as the visitor enters
  useEffect(() => {
    if (!entered || welcomed.current) return;
    const preview = previewRef.current;
    if (isNewYearsDay(new Date()) || preview === 'welcome' || preview === '1') {
      welcomed.current = true;
      setTimeout(() => setShow({ kind: 'welcome', id: Date.now(), year: comingYear(new Date()) }), 1600);
    } else if (NEW_YEARS[preview]) {
      welcomed.current = true;
      const t0 = Date.now();
      nextNewYear(preview).then((g) => setTimeout(() => setShow({ kind: 'welcome', id: Date.now(), ...g }), Math.max(0, 1600 - (Date.now() - t0))));
    }
  }, [entered]);

  // a New Year of the visitor's own country or second calendar
  const [worldNY, setWorldNY] = useState(null);
  useEffect(() => {
    if (!calPrefs?.country && !calPrefs?.alt) return undefined;
    let alive = true;
    todaysNewYear(calPrefs).then((g) => alive && setWorldNY(g));
    return () => { alive = false; };
  }, [calPrefs?.country, calPrefs?.sub, calPrefs?.alt]);
  useEffect(() => {
    if (!entered || welcomed.current || !worldNY || previewRef.current) return;
    welcomed.current = true;
    const id = setTimeout(() => setShow({ kind: 'welcome', id: Date.now(), ...worldNY }), 1600);
    return () => clearTimeout(id);
  }, [entered, worldNY]);

  // New Year's Eve: watch the clock to midnight
  useEffect(() => {
    if (!entered) return undefined;
    const fakeMidnight = previewRef.current === 'midnight' ? Date.now() + 14000 : null;
    let fired = false;
    const wasEve = { current: false };
    const tick = () => {
      const left = fakeMidnight ? Math.max(0, (fakeMidnight - Date.now()) / 1000) : secondsToNewYear(new Date());
      if (left == null) {
        // the tab may have slept through midnight: if it is now just after, still celebrate
        const d = new Date();
        if (!fired && isNewYearsDay(d) && d.getHours() === 0 && d.getMinutes() < 1 && wasEve.current) {
          fired = true;
          setCountdown(null);
          setShow({ kind: 'midnight', id: Date.now(), year: d.getFullYear() });
        }
        return;
      }
      wasEve.current = true;
      if (left <= 10 && left > 0) setCountdown(Math.ceil(left));
      if (left <= 0 && !fired) {
        fired = true;
        welcomed.current = true; // the midnight show is their New Year welcome
        setCountdown(null);
        setShow({ kind: 'midnight', id: Date.now(), year: fakeMidnight ? comingYear(new Date()) : new Date().getFullYear() });
      }
    };
    const id = setInterval(tick, 250);
    tick();
    return () => clearInterval(id);
  }, [entered]);

  const greetingTitle = isNewYearsDay(new Date()) ? 'Happy New Year!' : worldNY ? `${worldNY.title}!` : '';
  return { show, countdown, isNewYearsDay: isNewYearsDay(new Date()), greetingTitle, dismiss: () => setShow(null) };
}
