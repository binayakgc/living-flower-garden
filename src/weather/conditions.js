/**
 * Turns a weather report into words, an icon and the look of the garden.
 * Weather codes are the WMO codes used by Open-Meteo
 * (https://open-meteo.com/en/docs, "WMO Weather interpretation codes").
 */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** What visitors can preview from the weather menu, besides the live weather. */
export const WEATHER_PREVIEWS = {
  sunny: { code: 0, wind: 8, label: 'Sunny' },
  partly: { code: 2, wind: 10, label: 'Partly cloudy' },
  cloudy: { code: 3, wind: 12, label: 'Cloudy' },
  rain: { code: 63, wind: 18, label: 'Rain' },
  storm: { code: 95, wind: 34, label: 'Storm' },
  snow: { code: 73, wind: 10, label: 'Snow' },
  fog: { code: 45, wind: 4, label: 'Fog' },
  windy: { code: 1, wind: 46, label: 'Windy' },
};

const WINDY_KMH = 30;

/** The kind of weather, used for the garden's look and for reminders. */
export function kindOf(code, wind = 0) {
  if (code >= 95) return 'storm';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
  if (code === 45 || code === 48) return 'fog';
  if (wind >= WINDY_KMH) return 'windy';
  if (code >= 2) return 'cloudy';
  return 'clear';
}

/** A short description and an emoji for the weather label. */
export function describe(code, { wind = 0, isDay = true } = {}) {
  const k = kindOf(code, wind);
  if (k === 'windy') return { text: 'Windy', icon: '🍃' };
  if (code === 0) return isDay ? { text: 'Sunny', icon: '☀️' } : { text: 'Clear', icon: '🌙' };
  if (code === 1) return isDay ? { text: 'Mostly sunny', icon: '🌤️' } : { text: 'Mostly clear', icon: '🌙' };
  if (code === 2) return { text: 'Partly cloudy', icon: '⛅' };
  if (code === 3) return { text: 'Cloudy', icon: '☁️' };
  if (code === 45 || code === 48) return { text: 'Foggy', icon: '🌫️' };
  if (code >= 51 && code <= 57) return { text: 'Drizzle', icon: '🌦️' };
  if (code === 65 || code === 82) return { text: 'Heavy rain', icon: '🌧️' };
  if ((code >= 61 && code <= 67) || code === 80 || code === 81) return { text: code >= 80 ? 'Showers' : 'Rain', icon: '🌧️' };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { text: 'Snow', icon: '❄️' };
  if (code >= 95) return { text: 'Thunderstorm', icon: '⛈️' };
  return { text: 'Fair', icon: '🌤️' };
}

/**
 * How the weather should look in the garden, all values 0–1 except windScale
 * (how much stronger or calmer than a gentle breeze the wind blows).
 */
export function sceneOf(code, { wind = 10, gusts = 0, cloudCover = null } = {}) {
  const k = kindOf(code, wind);
  const look = { cloud: 0, rain: 0, snow: 0, fog: 0, storm: 0 };
  if (code === 1) look.cloud = 0.18;
  else if (code === 2) look.cloud = 0.45;
  else if (code >= 3) look.cloud = 0.85;
  if (cloudCover != null && code <= 3) look.cloud = Math.max(look.cloud * 0.5, clamp(cloudCover / 100) * 0.9);
  if (k === 'rain') {
    look.cloud = 0.9;
    look.rain = code === 65 || code === 82 ? 1 : (code >= 51 && code <= 57) ? 0.35 : 0.7;
  }
  if (k === 'storm') Object.assign(look, { cloud: 1, rain: 1, storm: 1 });
  if (k === 'snow') Object.assign(look, { cloud: 0.85, snow: code === 75 || code === 86 ? 1 : 0.65 });
  if (k === 'fog') Object.assign(look, { cloud: 0.6, fog: 1 });
  look.windScale = clamp(0.45 + Math.max(wind, gusts * 0.6) / 24, 0.45, 2.1);
  return look;
}

/** Fahrenheit for the few places that use it, Celsius everywhere else. */
export function usesFahrenheit(locale = (typeof navigator !== 'undefined' && navigator.language) || 'en') {
  try {
    const region = new Intl.Locale(locale).maximize().region;
    return ['US', 'LR', 'MM', 'BS', 'BZ', 'KY', 'PW', 'FM', 'MH'].includes(region);
  } catch {
    return false;
  }
}

export const formatTemp = (c, fahrenheit) => (c == null ? '' : `${Math.round(fahrenheit ? c * 1.8 + 32 : c)}°`);
