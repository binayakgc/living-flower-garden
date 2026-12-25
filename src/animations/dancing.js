/**
 * Natural dancing.
 *
 * Every flower has its own timeline (frequency, amplitude, phase, curve shape
 * and direction, randomised at creation) and every species moves in its own
 * way. The shared breeze (`wind`) travels across the garden as a wave, so
 * neighbours move similarly but never in perfect sync.
 */
import { clamp, damp } from '../utils/math.js';

const shaped = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);

/**
 * Update f.bend / f.tilt / f.flutter / f.turn for this frame.
 * @param {object} f      flower instance
 * @param {number} t      seconds
 * @param {number} dt     frame delta
 * @param {number} wind   breeze value at this flower (≈ -0.6 .. 1.3)
 * @param {object} env    { sunX: world x of the sun/light, motion: 0..1 }
 */
export function dance(f, t, dt, wind, env) {
  const d = f.dance;
  const w = t * d.freq;
  let sway = 0, tilt = 0, flutter = 1;

  switch (f.type) {
    case 'rose': // slow, stately side-to-side
      sway = wind * 0.6 + shaped(Math.sin(w * 0.55 + d.phase), d.shape) * 0.35 * d.amp;
      tilt = Math.sin(w * 0.4 + d.phase) * 0.04;
      flutter = 0.6;
      break;
    case 'sunflower': { // heavy head, turns towards the light
      sway = wind * 0.5 + Math.sin(w * 0.4 + d.phase) * 0.12 * d.amp;
      const target = clamp((env.sunX - f.xe) / 700, -1, 1);
      f.turn = damp(f.turn, target, 0.6, dt);
      tilt = Math.sin(w * 0.3 + d.phase) * 0.03;
      flutter = 0.7;
      break;
    }
    case 'tulip': { // bends with a gust, then springs back upright
      const pulse = Math.pow(Math.max(0, Math.sin(w * 0.35 + d.phase)), 6);
      sway = wind * 0.5 + pulse * d.dir * 1.1 * d.amp + Math.sin(w * 1.1) * 0.08;
      flutter = 0.8;
      break;
    }
    case 'daisy': // quick and playful
      sway = wind * 0.7 + (Math.sin(w * 2.6 + d.phase) * 0.25 + Math.sin(w * 4.3 + d.phase * 2) * 0.1) * d.amp;
      tilt = Math.sin(w * 3.1 + d.phase) * 0.12;
      flutter = 1.3;
      break;
    case 'lavender': // rolling waves that travel through the clump and the field
      sway = wind * 0.9 + Math.sin(t * 1.3 - f.x * 0.012 + d.phase * 0.3) * 0.35 * d.amp;
      break;
    case 'lily': // graceful nod
      sway = wind * 0.55 + shaped(Math.sin(w * 0.7 + d.phase), d.shape) * 0.18 * d.amp;
      tilt = Math.sin(w * 0.9 + d.phase) * 0.1;
      break;
    case 'cherry': // the trunk barely moves; the canopy breathes
      sway = wind * 0.6 + Math.sin(w * 0.3 + d.phase) * 0.1;
      break;
    case 'orchid': // almost still — only the petals flutter
      sway = wind * 0.15 + Math.sin(w * 0.5 + d.phase) * 0.04;
      flutter = 1.6;
      break;
    case 'cosmos': // light and bouncy on a wiry stem
      sway = wind + shaped(Math.sin(w * 1.6 + d.phase), d.shape) * 0.3 * d.amp;
      tilt = Math.sin(w * 2 + d.phase) * 0.08;
      flutter = 1.2;
      break;
    case 'bluebell': // the arch sways, the bells swing
      sway = wind * 0.8 + Math.sin(w * 1.2 + d.phase) * 0.2 * d.amp;
      flutter = 1.4;
      break;
    default:
      sway = wind;
  }
  const m = env.motion;
  f.bend = (sway * f.sp.flex * 0.11 + f.lean * 0.22) * f.h * m;
  f.tilt = tilt * m;
  f.flutter = flutter * m;
}
