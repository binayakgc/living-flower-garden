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
    music: ['piano', 'acoustic', 'nature'],
  },
  afternoon: {
    label: 'Afternoon',
    icon: '☀️',
    greeting: "Keep shining. You're doing better than you think.",
    music: ['lofi', 'instrumental', 'acoustic'],
  },
  evening: {
    label: 'Evening',
    icon: '🌇',
    greeting: "Take a moment to appreciate how far you've come.",
    music: ['piano', 'dreamy', 'acoustic'],
  },
  night: {
    label: 'Night',
    icon: '🌙',
    greeting: 'Let your worries rest. Tomorrow is another beautiful possibility.',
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
    hillFar: [178, 204, 198], hillMid: [150, 190, 150], hillNear: [138, 184, 118],
    groundFar: [160, 196, 128], groundMid: [116, 168, 84], groundNear: [70, 128, 52],
    tint: [255, 246, 236], wash: [255, 214, 170], washAlpha: 0.14,
    fireflies: 0.12, flowerGlow: 0, dew: 1, birds: 1, butterflies: 4, petals: 0.5, pollen: 0.6,
    shadowLen: 1.7, shadowDir: 1,
  },
  afternoon: {
    skyTop: [86, 160, 226], skyMid: [164, 207, 240], skyLow: [228, 242, 244],
    sunX: 0.72, sunY: 0.2, sunSize: 26, sunAlpha: 1, sunCore: [255, 253, 240], sunGlow: [255, 244, 210], glowAlpha: 0.65,
    moonAlpha: 0, stars: 0, rays: 0.4,
    cloud: [255, 255, 255], cloudAlpha: 0.95,
    hillFar: [176, 206, 196], hillMid: [142, 194, 138], hillNear: [128, 188, 104],
    groundFar: [152, 198, 112], groundMid: [104, 168, 70], groundNear: [60, 124, 42],
    tint: [255, 255, 255], wash: [255, 246, 220], washAlpha: 0.08,
    fireflies: 0.08, flowerGlow: 0, dew: 0, birds: 0.35, butterflies: 7, petals: 0.4, pollen: 1,
    shadowLen: 0.7, shadowDir: -0.4,
  },
  evening: {
    skyTop: [96, 92, 160], skyMid: [232, 146, 160], skyLow: [255, 196, 128],
    sunX: 0.74, sunY: 0.86, sunSize: 34, sunAlpha: 1, sunCore: [255, 226, 170], sunGlow: [255, 168, 110], glowAlpha: 0.9,
    moonAlpha: 0.12, stars: 0.12, rays: 0.7,
    cloud: [255, 196, 186], cloudAlpha: 0.85,
    hillFar: [170, 140, 170], hillMid: [150, 150, 128], hillNear: [134, 150, 96],
    groundFar: [176, 168, 106], groundMid: [120, 146, 70], groundNear: [70, 104, 44],
    tint: [255, 220, 196], wash: [255, 170, 120], washAlpha: 0.18,
    fireflies: 0.35, flowerGlow: 0.15, dew: 0, birds: 0.5, butterflies: 3, petals: 1, pollen: 0.7,
    shadowLen: 2.8, shadowDir: -1,
  },
  night: {
    skyTop: [12, 20, 62], skyMid: [36, 46, 104], skyLow: [78, 78, 136],
    sunX: 0.74, sunY: 1.1, sunSize: 26, sunAlpha: 0, sunCore: [255, 226, 170], sunGlow: [120, 140, 220], glowAlpha: 0,
    moonAlpha: 1, stars: 1, rays: 0,
    cloud: [120, 130, 180], cloudAlpha: 0.45,
    hillFar: [60, 70, 120], hillMid: [52, 76, 98], hillNear: [46, 82, 76],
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
