/**
 * The garden's sky clock: where the sun and moon are at a given hour, how
 * much daylight there is, how golden the light is, and how strong the wind
 * blows. All positions are fractions of the garden photograph (x right,
 * y down), so they line up with the picture at any screen size.
 *
 * The photograph was taken (generated) at the golden moment when the sun
 * touches the mountains at the right; the sun's path is laid out so that it
 * sets exactly there, at GOLDEN_HOUR.
 */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

export const RIDGE = 0.378;      // the mountain line, as a fraction of the photo's height
export const SUNRISE = 6;
export const SUNSET = 18.5;
export const GOLDEN_HOUR = 18.3; // when the sky looks just like the photograph
const RISE_X = 0.3;              // where the sun comes up (between the tree and the peaks)
const SET_X = 0.706;             // where the photograph's sun sits on the ridge
const ARC = 0.33;                // how high the sun climbs at noon (fraction of photo height)

/** Hours used by the time-of-day choices. Evening is the photograph's own golden moment. */
export const PRESET_HOURS = { morning: 7.4, afternoon: 16.6, evening: GOLDEN_HOUR, night: 23.4 };

export const wrapHour = (h) => ((h % 24) + 24) % 24;

/** Everything the scene needs to light itself at hour h (0–24, fractional). */
export function skyState(hour) {
  const h = wrapHour(hour);
  const dayLen = SUNSET - SUNRISE;
  let sunX, elev;
  if (h >= SUNRISE && h <= SUNSET) {
    const s = (h - SUNRISE) / dayLen;
    elev = Math.sin(Math.PI * s);
    sunX = mix(RISE_X, SET_X, s);
  } else {
    // below the horizon: keep moving on, out of sight behind the land
    const s = wrapHour(h - SUNSET) / (24 - dayLen);
    elev = -Math.sin(Math.PI * s) * 0.6;
    sunX = s < 0.5 ? SET_X + s * 0.3 : RISE_X - (1 - s) * 0.3;
  }
  const sunY = RIDGE - elev * ARC;

  const day = smooth(-0.2, 0.03, elev);            // 0 deep night … 1 full daylight
  const warm = elev > 0 ? 1 - smooth(0.06, 0.5, elev) : 1; // golden light near the horizon
  const dawn = h >= 2 && h < 12.5 ? smooth(2, 3, h) * (1 - smooth(11.5, 12.5, h)) : 0; // morning side: pinker, cooler
  const sunVis = smooth(-0.1, 0.01, elev);
  const high = smooth(0.02, 0.5, elev);
  const sunCol = [1, mix(0.55, 0.96, high), mix(0.22, 0.88, high)];
  // near the golden moment the photograph's real sky shows through
  const photoSky = h > 16 && h < 20.5 ? 0.92 * Math.exp(-(((h - GOLDEN_HOUR) / 0.42) ** 2)) : 0;

  // the moon rises over the right after dusk and sets on the left before dawn
  const mn = wrapHour(h - 19) / 10.5;
  let moonX = 0.5, moonY = 1.5, moonA = 0;
  if (mn <= 1) {
    const me = Math.sin(Math.PI * mn);
    moonX = mix(0.9, 0.2, mn);
    moonY = RIDGE - me * 0.15; // stays low enough to be seen below the greeting card
    moonA = (1 - smooth(0.15, 0.55, day)) * smooth(0, 0.08, me);
  }
  return { hour: h, elev, sunX, sunY, day, warm, dawn, sunVis, sunCol, photoSky, moonX, moonY, moonA };
}

/**
 * Wind strength over time: a steady breeze with slow swells and the odd gust.
 * Shared by the swaying photograph and the drifting petals so they move together.
 */
export function windAt(t) {
  const w = 0.62 + 0.26 * Math.sin(t * 0.21) + 0.18 * Math.sin(t * 0.53 + 1.3) + 0.1 * Math.sin(t * 1.37 + 0.4);
  const gust = Math.max(0, Math.sin(t * 0.11 + 2)) ** 6 * 0.55;
  return clamp(w + gust, 0.2, 1.5);
}

/**
 * Moves the scene's clock towards a target hour. The sun keeps going the
 * way it naturally would (so choosing Night from the afternoon shows a
 * sunset, and Morning from the night shows a sunrise), except for small
 * steps back, which go straight back.
 */
export class SkyClock {
  constructor(hour) {
    this.hour = wrapHour(hour);
    this.anim = null;
    this.cycle = 0; // hours per second while the time-lapse runs
  }

  setTarget(target, { instant = false } = {}) {
    target = wrapHour(target);
    if (instant) { this.hour = target; this.anim = null; return; }
    let dh = wrapHour(target - this.hour);
    if (dh > 21) dh -= 24; // up to three hours back: go straight back
    if (Math.abs(dh) < 1e-3) { this.anim = null; return; }
    const dur = clamp(Math.abs(dh) * 0.75, 1.2, 9);
    this.anim = { from: this.hour, dh, t: 0, dur };
  }

  setCycle(hoursPerSecond) {
    this.cycle = hoursPerSecond;
    if (hoursPerSecond) this.anim = null;
  }

  get moving() { return !!this.anim || !!this.cycle; }

  update(dt) {
    if (this.cycle) {
      this.hour = wrapHour(this.hour + dt * this.cycle);
    } else if (this.anim) {
      const a = this.anim;
      a.t = Math.min(a.dur, a.t + dt);
      const p = a.t / a.dur;
      const e = p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
      this.hour = wrapHour(a.from + a.dh * e);
      if (a.t >= a.dur) this.anim = null;
    }
    return this.hour;
  }
}
