/**
 * The four time-of-day environments.
 *
 * Each environment is a flat set of numbers and RGB colours so two of them
 * can be blended smoothly. In automatic mode the garden follows the visitor's
 * local clock through the keyframes below, blending continuously; choosing an
 * environment manually blends towards it over a few seconds.
 */
import { lerp } from '../utils/math.js';

export const PERIODS = ['morning', 'afternoon', 'evening', 'night'];

export const PERIOD_INFO = {
  morning: {
    label: 'Morning',
    icon: '🌅',
    greeting: 'Good morning! A new day is another chance to bloom.',
    hello: 'Good Morning!',
    wish: 'May your day be filled with happiness ♡',
    music: ['piano', 'acoustic', 'nature'],
  },
  afternoon: {
    label: 'Afternoon',
    icon: '☀️',
    greeting: "Keep shining. You're doing better than you think.",
    hello: 'Good Afternoon!',
    wish: 'Keep shining. You’re doing better than you think ♡',
    music: ['lofi', 'instrumental', 'acoustic'],
  },
  evening: {
    label: 'Evening',
    icon: '🌇',
    greeting: "Take a moment to appreciate how far you've come.",
    hello: 'Good Evening!',
    wish: 'Take a moment to appreciate how far you’ve come ♡',
    music: ['piano', 'dreamy', 'acoustic'],
  },
  night: {
    label: 'Night',
    icon: '🌙',
    greeting: 'Let your worries rest. Tomorrow is another beautiful possibility.',
    hello: 'Sweet Dreams!',
    wish: 'Let your worries rest. Tomorrow is another beautiful possibility ♡',
    music: ['ambient', 'piano', 'dreamy'],
  },
};

/* Colours are [r, g, b]. Positions are fractions of the viewport / sky height. */
export const ENVIRONMENTS = {
  morning: {
    skyTop: [128, 182, 226], skyMid: [206, 225, 238], skyLow: [255, 222, 190],
    sunX: 0.2, sunY: 0.62, sunSize: 30, sunAlpha: 1, sunCore: [255, 244, 214], sunGlow: [255, 210, 160], glowAlpha: 0.75,
    moonAlpha: 0, stars: 0, rays: 0.55,
    cloud: [255, 240, 236], cloudAlpha: 0.9,
    mountain: [176, 196, 222], hillFar: [178, 204, 198], hillMid: [150, 190, 150], hillNear: [138, 184, 118],
    groundFar: [160, 196, 128], groundMid: [116, 168, 84], groundNear: [70, 128, 52],
    tint: [255, 246, 236], wash: [255, 214, 170], washAlpha: 0.14,
    fireflies: 0.12, flowerGlow: 0, dew: 1, birds: 1, butterflies: 4, petals: 0.5, pollen: 0.6,
    shadowLen: 1.7, shadowDir: 1,
  },
  // the golden-hour look from the design reference
  afternoon: {
    skyTop: [104, 118, 196], skyMid: [206, 150, 196], skyLow: [255, 196, 140],
    sunX: 0.57, sunY: 0.8, sunSize: 30, sunAlpha: 1, sunCore: [255, 248, 222], sunGlow: [255, 188, 108], glowAlpha: 0.78,
    moonAlpha: 0, stars: 0, rays: 0.8,
    cloud: [255, 194, 196], cloudAlpha: 0.8,
    mountain: [150, 138, 196], hillFar: [146, 150, 150], hillMid: [122, 148, 92], hillNear: [124, 158, 70],
    groundFar: [198, 194, 110], groundMid: [122, 160, 62], groundNear: [58, 102, 36],
    tint: [255, 240, 220], wash: [255, 194, 120], washAlpha: 0.14,
    fireflies: 0.08, flowerGlow: 0, dew: 0, birds: 0.35, butterflies: 7, petals: 0.9, pollen: 1,
    shadowLen: 2.2, shadowDir: -1,
  },
  evening: {
    skyTop: [70, 72, 142], skyMid: [196, 120, 160], skyLow: [255, 150, 110],
    sunX: 0.6, sunY: 1.02, sunSize: 32, sunAlpha: 1, sunCore: [255, 222, 170], sunGlow: [255, 140, 100], glowAlpha: 0.85,
    moonAlpha: 0.25, stars: 0.25, rays: 0.4,
    cloud: [232, 150, 170], cloudAlpha: 0.75,
    mountain: [108, 94, 150], hillFar: [120, 110, 140], hillMid: [108, 118, 96], hillNear: [104, 124, 72],
    groundFar: [150, 140, 100], groundMid: [100, 124, 60], groundNear: [56, 84, 40],
    tint: [240, 204, 204], wash: [255, 150, 120], washAlpha: 0.16,
    fireflies: 0.55, flowerGlow: 0.3, dew: 0, birds: 0.5, butterflies: 3, petals: 1, pollen: 0.7,
    shadowLen: 2.8, shadowDir: -1,
  },
  night: {
    skyTop: [12, 20, 62], skyMid: [36, 46, 104], skyLow: [78, 78, 136],
    sunX: 0.74, sunY: 1.1, sunSize: 26, sunAlpha: 0, sunCore: [255, 226, 170], sunGlow: [120, 140, 220], glowAlpha: 0,
    moonAlpha: 1, stars: 1, rays: 0,
    cloud: [120, 130, 180], cloudAlpha: 0.45,
    mountain: [40, 48, 96], hillFar: [60, 70, 120], hillMid: [52, 76, 98], hillNear: [46, 82, 76],
    groundFar: [86, 118, 108], groundMid: [66, 112, 82], groundNear: [44, 84, 58],
    tint: [152, 166, 218], wash: [140, 160, 255], washAlpha: 0.08,
    fireflies: 1, flowerGlow: 1, dew: 0.2, birds: 0, butterflies: 0, petals: 0.3, pollen: 0.25,
    shadowLen: 0.9, shadowDir: -0.6,
  },
};

/** Local-clock keyframes for automatic mode: [hour, period]. */
const KEYFRAMES = [
  [0, 'night'], [4.6, 'night'], [6.4, 'morning'], [10.2, 'morning'], [12, 'afternoon'],
  [16.2, 'afternoon'], [17.6, 'evening'], [19.5, 'evening'], [21, 'night'], [24, 'night'],
];

/** Which named period a local hour belongs to (used for the greeting and music). */
export function periodForHour(hour) {
  if (hour >= 5 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 20) return 'evening';
  return 'night';
}

export function blendEnv(a, b, t) {
  const out = {};
  for (const k in a) {
    const va = a[k], vb = b[k];
    out[k] = Array.isArray(va) ? [lerp(va[0], vb[0], t), lerp(va[1], vb[1], t), lerp(va[2], vb[2], t)] : lerp(va, vb, t);
  }
  return out;
}

/** The continuously blended environment for a fractional local hour. */
export function envForHour(hour) {
  const h = ((hour % 24) + 24) % 24;
  for (let i = 0; i < KEYFRAMES.length - 1; i++) {
    const [h0, p0] = KEYFRAMES[i], [h1, p1] = KEYFRAMES[i + 1];
    if (h >= h0 && h <= h1) {
      const t = h1 === h0 ? 0 : (h - h0) / (h1 - h0);
      const s = t * t * (3 - 2 * t);
      return blendEnv(ENVIRONMENTS[p0], ENVIRONMENTS[p1], s);
    }
  }
  return { ...ENVIRONMENTS.night };
}

export const localHour = (d = new Date()) => d.getHours() + d.getMinutes() / 60;
