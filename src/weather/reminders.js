/**
 * Gentle reminders from the forecast: sunscreen when the UV will be strong,
 * an umbrella when rain is coming, and a few others. They look at what is
 * still ahead today; late in the evening they look at tomorrow instead.
 *
 * UV levels follow the WHO UV index scale; sun protection is recommended
 * from UV 3, as Australia's SunSmart programme advises.
 */
import { kindOf, formatTemp } from './conditions.js';

const timeWord = (h) => new Date(2000, 0, 1, h).toLocaleTimeString(undefined, { hour: 'numeric' }).replace(/\s/g, '\u00a0');

export function uvLevel(uv) {
  if (uv >= 11) return 'extreme';
  if (uv >= 8) return 'very high';
  if (uv >= 6) return 'high';
  if (uv >= 3) return 'moderate';
  return 'low';
}

/**
 * hours: [{ date: 'YYYY-MM-DD', hour, pp (rain %), uv, code, feels, gusts }]
 * now: { date: 'YYYY-MM-DD', hour (fractional), tomorrow: 'YYYY-MM-DD', current: { code } }
 * Returns up to `max` reminders, the most important first.
 */
export function buildReminders(hours, now, max = 2, fahrenheit = false) {
  const deg = (c) => formatTemp(c, fahrenheit);
  if (!hours?.length) return [];
  const late = now.hour >= 20;
  const day = late ? now.tomorrow : now.date;
  const from = late ? 6 : Math.floor(now.hour);
  const win = hours.filter((h) => h.date === day && h.hour >= from && h.hour <= 21);
  if (!win.length) return [];
  const when = late ? 'tomorrow' : 'today';
  const out = [];
  const first = (test) => win.find(test);
  const peak = (key) => win.reduce((a, h) => ((h[key] ?? -Infinity) > (a[key] ?? -Infinity) ? h : a), win[0]);

  const storm = first((h) => h.code >= 95);
  if (storm) {
    out.push({ id: 'storm', icon: '⛈️', rank: 1, text: `Storms are expected ${late ? 'tomorrow ' : ''}around ${timeWord(storm.hour)}. Stay cosy and safe indoors when they roll in\u00a0♡` });
  }

  const uvPeak = peak('uv');
  if (uvPeak.uv >= 3) {
    const level = uvLevel(uvPeak.uv);
    const uv = Math.round(uvPeak.uv);
    const text = uvPeak.uv >= 6
      ? `The sun will be strong ${when}, UV ${uv} (${level}) around ${timeWord(uvPeak.hour)}. Sunscreen, a hat and sunglasses will keep you glowing\u00a0♡`
      : `UV will reach ${uv} (${level}) ${when}. A little sunscreen would be kind to your skin\u00a0♡`;
    out.push({ id: 'uv', icon: '☀️', rank: uvPeak.uv >= 6 ? 2 : 5, text: late && uvPeak.uv >= 6 ? `Tomorrow's UV will be ${level} (${uv}). Leave your sunscreen by the door tonight\u00a0♡` : text });
  }

  const rainingNow = !late && kindOf(now.current?.code ?? 0) === 'rain';
  const rain = first((h) => h.pp >= 50 || kindOf(h.code) === 'rain');
  if (!storm && (rainingNow || rain)) {
    const text = rainingNow
      ? 'It\'s raining right now 🌧 Take your umbrella along and stay snug\u00a0♡'
      : `Rain is on its way ${late ? 'tomorrow ' : ''}around ${timeWord(rain.hour)} 🌧 Pop an umbrella in your bag so the day stays lovely\u00a0♡`;
    out.push({ id: 'rain', icon: '☂️', rank: 3, text });
  }

  const hot = peak('feels');
  if (hot.feels >= 32) out.push({ id: 'heat', icon: '💧', rank: 4, text: `It'll feel like ${deg(hot.feels)} ${when}. Keep a water bottle close and rest in the shade\u00a0♡` });

  const snow = first((h) => kindOf(h.code) === 'snow');
  const coldest = win.reduce((a, h) => (h.feels < a.feels ? h : a), win[0]);
  if (snow || coldest.feels <= 5) {
    out.push({ id: 'cold', icon: '🧣', rank: 6, text: snow ? `Snow is on the way ${when} ❄️ Wrap up warm and take care on icy paths\u00a0♡` : `A chilly one ${when}, down to ${deg(coldest.feels)}. Wrap up warm\u00a0♡` });
  }

  const gusty = peak('gusts');
  if (gusty.gusts >= 50) out.push({ id: 'wind', icon: '🍃', rank: 7, text: `Gusty winds ${when}, up to ${fahrenheit ? `${Math.round(gusty.gusts * 0.621)} mph` : `${Math.round(gusty.gusts)} km/h`} around ${timeWord(gusty.hour)}. Hold on to your hat\u00a0♡` });

  const fog = first((h) => h.code === 45 || h.code === 48);
  if (fog) out.push({ id: 'fog', icon: '🌫️', rank: 8, text: `Misty around ${timeWord(fog.hour)}. Go gently if you're driving\u00a0♡` });

  return out.sort((a, b) => a.rank - b.rank).slice(0, max);
}
