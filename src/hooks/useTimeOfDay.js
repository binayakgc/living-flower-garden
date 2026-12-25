import { useEffect, useMemo, useState } from 'react';
import { ENVIRONMENTS, envForHour, localHour, periodForHour, PERIODS } from '../data/environments.js';
import { loadPref, savePref } from '../utils/storage.js';

/**
 * Time-of-day environment.
 * mode: 'auto' (follows the visitor's local clock, default) or a period name.
 * A manual choice overrides the clock until the visitor returns to 'auto'.
 */
export function useTimeOfDay() {
  const [mode, setModeState] = useState(() => {
    const m = loadPref('timeMode', 'auto');
    return m === 'auto' || PERIODS.includes(m) ? m : 'auto';
  });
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
  const period = mode === 'auto' ? autoPeriod : mode;
  const env = useMemo(() => (mode === 'auto' ? envForHour(hour) : ENVIRONMENTS[mode]), [mode, hour]);

  return { mode, setMode, period, autoPeriod, env, hour };
}
