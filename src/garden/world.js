/**
 * World constants, the breeze, and garden layout.
 *
 * The world is a 4200-unit-wide strip of meadow that wraps around, so the
 * garden feels endless as you wander. y runs from the sky (0) through the
 * horizon (430) to the visitor's feet (1000); things further down are closer
 * and drawn larger.
 */
import { clamp } from '../utils/math.js';
import { rng, gauss, pick } from '../utils/random.js';
import { createFlower } from '../flowers/renderers.js';
import { setProgress } from '../animations/blooming.js';

export const WORLD_W = 4200;
export const HORIZON = 430;
export const GROUND_BOTTOM = 1000;

export function wrapDelta(d) {
  d = ((d % WORLD_W) + WORLD_W) % WORLD_W;
  return d > WORLD_W / 2 ? d - WORLD_W : d;
}

/** Perspective scale for an object standing at world y. */
export const depthScale = (y) => 0.46 + Math.pow(clamp((y - HORIZON) / 570, 0, 1.1), 0.95) * 1.3;

/** Gusts travel across the meadow from left to right. */
export function gust(t, x = 0) {
  return Math.pow(Math.max(0, Math.sin(t * 0.21 - x * 0.0007)), 4);
}

/** The breeze at world x and time t (≈ -0.6 .. 1.3). */
export function wind(t, x) {
  const base = Math.sin(t * 0.62 + x * 0.0016) * 0.5 + Math.sin(t * 1.7 + x * 0.0043) * 0.18 + Math.sin(t * 3.1 + x * 0.011) * 0.06;
  return 0.18 + base + gust(t, x) * 0.9;
}

/**
 * Lay out flowers in natural clusters (patches of one species), with cherry
 * trees towards the back, single wildflowers between, and some "late
 * bloomers" that will sprout while the visitor is in the garden.
 */
export function buildGarden(seed = 20261226) {
  const r = rng(seed);
  const flowers = [];
  const types = ['rose', 'sunflower', 'tulip', 'daisy', 'lavender', 'lily', 'bluebell', 'orchid', 'cosmos'];

  const tooClose = (x, y, minD) => {
    for (const f of flowers) {
      if (Math.abs(f.y - y) > minD * 0.55) continue;
      if (Math.abs(wrapDelta(f.x - x)) < minD) return true;
    }
    return false;
  };
  const add = (type, x, y) => {
    const f = createFlower(type, r, ((x % WORLD_W) + WORLD_W) % WORLD_W, y);
    f.sc = depthScale(y);
    f.hy = -f.h * f.sc;
    f.hr = f.sp.headR * f.sc;
    setProgress(f, 0);
    flowers.push(f);
    return f;
  };

  // cherry trees, spaced along the back of the meadow
  const nCherry = 6;
  // (the big framing tree is drawn separately; these stay small, far back)
  for (let i = 0; i < nCherry; i++) add('cherry', ((i + 0.25 + r() * 0.5) / nCherry) * WORLD_W, 448 + r() * 16);

  // clusters: cycle species along x so every stretch of garden has variety
  const P = 100;
  const counts = { sunflower: [3, 5], lavender: [4, 6], daisy: [6, 10], bluebell: [5, 7], cosmos: [5, 8], tulip: [5, 8], rose: [4, 6] };
  for (let p = 0; p < P; p++) {
    const type = types[(p * 4) % types.length];
    const cx = ((p + 0.2 + r() * 0.6) / P) * WORLD_W;
    const cy = 460 + Math.pow(r(), 0.8) * 500;
    const [lo, hi] = counts[type] || [4, 6];
    const n = lo + Math.floor(r() * (hi - lo + 1));
    const d = (cy - HORIZON) / 570;
    const spread = 40 + d * 90;
    for (let k = 0; k < n; k++) {
      for (let attempt = 0; attempt < 6; attempt++) {
        const x = cx + gauss(r) * spread * 2;
        const y = clamp(cy + gauss(r) * (14 + d * 40) * 2, 455, 985);
        const sc = depthScale(y);
        const minD = (type === 'sunflower' ? 40 : type === 'lavender' ? 34 : 22) * sc + 5;
        if (tooClose(x, y, minD)) continue;
        add(type, x, y);
        break;
      }
    }
  }

  // single wildflowers dotted between the clusters (keeps the meadow from feeling planted)
  for (let i = 0; i < 140; i++) {
    const type = pick(r, ['daisy', 'cosmos', 'tulip', 'bluebell', 'rose', 'daisy']);
    const x = r() * WORLD_W, y = 470 + r() * 500;
    if (!tooClose(x, y, 30 * depthScale(y) + 8)) add(type, x, y);
  }

  // mark ~12% as late bloomers that sprout during the visit
  for (const f of flowers) f.late = f.type !== 'cherry' && r() < 0.12;

  return flowers;
}

/** Grass blades, denser and taller towards the visitor. */
export function buildGrass(seed = 777) {
  const r = rng(seed);
  const blades = [];
  const N = 1500;
  for (let i = 0; i < N; i++) {
    const y = HORIZON + 2 + Math.pow(r(), 0.75) * (GROUND_BOTTOM - HORIZON + 6);
    const d = (y - HORIZON) / 570;
    const h = (5 + 24 * d) * (0.6 + r() * 0.8);
    const w = (0.8 + 2.6 * d) * (0.7 + r() * 0.6);
    blades.push({
      kind: 0,
      x: r() * WORLD_W,
      y,
      h,
      w,
      hue: 86 + r() * 26,
      sat: 36 + r() * 20,
      light: 50 - d * 16 + (r() - 0.5) * 14,
      ph: r() * 6.28,
    });
  }
  // a fringe of tall foreground grass
  for (let i = 0; i < 140; i++) {
    blades.push({ kind: 0, x: r() * WORLD_W, y: 990 + r() * 16, h: 40 + r() * 26, w: 3 + r() * 2, hue: 92 + r() * 20, sat: 40, light: 30 + r() * 8, ph: r() * 6.28 });
  }
  return blades;
}
