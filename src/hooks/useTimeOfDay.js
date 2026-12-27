import { useEffect, useMemo, useState } from 'react';
import { ENVIRONMENTS, envForHour, localHour, periodForHour, PERIODS } from '../data/environments.js';
import { loadPref, savePref } from '../utils/storage.js';
import { presetHours } from '../garden/photo/sky.js';

export const TIME_MODES = ['auto', 'cycle', ...PERIODS];

/**
 * Time-of-day environment.
 * mode: 'auto' (follows the visitor's local clock, default) or a period name.
 * A manual choice overrides the clock until the visitor returns to 'auto'.
 * 'cycle' is a time-lapse: the living garden runs through a whole day and
 * reports which part of it is showing (setScenePeriod).
 */
export function useTimeOfDay(sun = null) {
  const [mode, setModeState] = useState(() => {
    const m = loadPref('timeMode', 'auto');
    return TIME_MODES.includes(m) ? m : 'auto';
  });
  const [scenePeriod, setScenePeriod] = useState(null);
  const [hour, setHour] = useState(localHour);

  useEffect(() => {
    const id = setInterval(() => setHour(localHour()), 30000);
    return () => clearInterval(id);
  }, []);

  const setMode = (m) => {
    setModeState(m);
    savePref('timeMode', m);
  };

  const autoPeriod = periodForHour(hour);
  const period = mode === 'auto' ? autoPeriod : mode === 'cycle' ? (scenePeriod || autoPeriod) : mode;
  const env = useMemo(() => (mode === 'auto' || mode === 'cycle' ? envForHour(hour) : ENVIRONMENTS[mode]), [mode, hour]);
  // the hour the living garden's sky moves towards
  const targetHour = mode === 'auto' || mode === 'cycle' ? hour : presetHours(sun)[mode];

  return { mode, setMode, period, autoPeriod, env, hour, targetHour, setScenePeriod };
}
