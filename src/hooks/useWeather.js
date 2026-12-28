import { useCallback, useEffect, useMemo, useState } from 'react';
import { loadPref, savePref } from '../utils/storage.js';
import { placeFromTimeZone, askForMyArea, savedArea, forgetMyArea } from '../weather/location.js';
import { fetchForecast, nowIn } from '../weather/forecast.js';
import { describe, sceneOf, WEATHER_PREVIEWS } from '../weather/conditions.js';
import { buildReminders } from '../weather/reminders.js';
import { seasonFor, SEASON_INFO } from '../weather/season.js';

const REFRESH_MS = 20 * 60 * 1000;
const CALM = { cloud: 0, rain: 0, snow: 0, fog: 0, storm: 0, windScale: 0.8 };

/**
 * Live local weather for the garden (see src/weather/ for how location is kept private).
 * mode: 'live' or one of WEATHER_PREVIEWS, chosen from the weather menu.
 */
export function useWeather() {
  const [mode, setModeState] = useState(() => {
    const m = loadPref('weatherMode', 'live');
    return m === 'live' || WEATHER_PREVIEWS[m] ? m : 'live';
  });
  const [place, setPlace] = useState(() => savedArea());
  const [forecast, setForecast] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | unavailable
  const [areaError, setAreaError] = useState('');
  const [tick, setTick] = useState(0);
  // Celsius unless the visitor picks Fahrenheit in the weather menu (remembered on this device)
  const [fahrenheit, setFahrenheitState] = useState(() => loadPref('tempUnit', 'C') === 'F');
  const setFahrenheit = useCallback((on) => { setFahrenheitState(on); savePref('tempUnit', on ? 'F' : 'C'); }, []);

  // where: the visitor's own area if they chose it, otherwise their time zone's city
  useEffect(() => {
    if (place) return undefined;
    let alive = true;
    placeFromTimeZone()
      .then((p) => { if (alive) { if (p) setPlace(p); else setStatus('unavailable'); } })
      .catch(() => { if (alive) setStatus('unavailable'); });
    return () => { alive = false; };
  }, [place]);

  useEffect(() => {
    if (!place) return undefined;
    let alive = true;
    fetchForecast(place.lat, place.lon)
      .then((f) => { if (alive) { setForecast(f); setStatus('ready'); } })
      .catch(() => { if (alive) setStatus((s) => (forecast ? s : 'unavailable')); });
    return () => { alive = false; };
  }, [place, tick]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), REFRESH_MS);
    return () => clearInterval(id);
  }, []);

  const setMode = (m) => { setModeState(m); savePref('weatherMode', m); };

  const useMyArea = useCallback(async () => {
    setAreaError('');
    try {
      const area = await askForMyArea();
      setForecast(null);
      setStatus('loading');
      setPlace(area);
    } catch (e) {
      setAreaError(e.message);
    }
  }, []);

  const stopUsingMyArea = useCallback(() => {
    forgetMyArea();
    setForecast(null);
    setStatus('loading');
    setPlace(null);
  }, []);

  return useMemo(() => {
    const cur = forecast?.current;
    const now = forecast ? nowIn(forecast.tz) : null;
    const today = forecast?.days.find((d) => d.date === now?.date) || forecast?.days[0];
    const preview = WEATHER_PREVIEWS[mode];
    let code = 0, wind = 10, gusts = 0, cloud = null, isDay = true, live = false;
    if (preview) {
      ({ code, wind } = preview);
    } else if (cur) {
      ({ code, wind, gusts, cloud, isDay } = cur);
      live = true;
    }
    const desc = describe(code, { wind, isDay });
    const scene = preview || cur ? sceneOf(code, { wind, gusts, cloudCover: cloud }) : CALM;
    const lat = place?.lat ?? null;
    const season = seasonFor(new Date(), lat);
    const reminders = forecast && now ? buildReminders(forecast.hours, { ...now, current: cur }, 2, fahrenheit) : [];
    return {
      mode, setMode, status, live, place, fahrenheit, setFahrenheit, areaError,
      usingMyArea: !!place && place.approx === false,
      useMyArea, stopUsingMyArea,
      code, wind, temp: cur?.temp ?? null, uv: cur?.uv ?? null, desc, scene,
      season, seasonInfo: season ? SEASON_INFO[season] : null,
      // real sunrise and sunset for the sky, where the forecast gives them
      sun: today?.sunrise != null && today?.sunset != null ? { rise: today.sunrise, set: today.sunset } : null,
      days: forecast?.days || [],
      reminders,
    };
  }, [forecast, mode, status, place, fahrenheit, setFahrenheit, areaError, useMyArea, stopUsingMyArea]);
}
