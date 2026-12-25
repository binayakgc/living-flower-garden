/**
 * Blooming timelines.
 *
 * A flower's life is a single progress value p (0 → 1) mapped onto stages:
 *   bud appears → stem grows → leaves unfold → petals open → full bloom.
 * Each species has its own pace and opening curve, and every flower gets its
 * own random duration and start delay, so nothing blooms in lock-step.
 */
import { clamp01, lerp, smoothstep, easeOutCubic, easeOutBack } from '../utils/math.js';

const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

/** How petals open for each species (input/output 0..1, may overshoot slightly). */
const OPEN_CURVES = {
  rose: (k) => smoothstep(0, 1, k), // slow, spiralling unfurl
  sunflower: (k) => easeOutCubic(k), // the head lifts, petals spread wide
  tulip: (k) => easeOutCubic(k), // quick, the cup stays closed-ish
  daisy: (k) => easeOutBack(k), // playful pop
  lavender: (k) => k, // buds colour in steadily up the spike
  lily: (k) => smoothstep(0.1, 1, k), // long bud, then a dramatic open
  cherry: (k) => easeOutCubic(k),
  orchid: (k) => k, // flowers open one after another
  cosmos: (k) => easeOutBack(k),
  bluebell: (k) => k, // bells appear base-first
};

/** Map a bloom progress value onto the renderer's growth parameters. */
export function setProgress(f, p) {
  f.bloomP = p;
  f.grow = p <= 0 ? 0 : 0.12 + 0.88 * easeOutCubic(clamp01(p / 0.45));
  f.leaf = smoothstep(0.2, 0.6, p);
  const k = clamp01((p - 0.5) / 0.5);
  f.open = (OPEN_CURVES[f.type] || ((x) => x))(k);
}

/**
 * Schedule a bloom. `from` defaults to the current progress.
 * `then` chains another phase (used to close slightly and reopen).
 */
export function startBloom(f, now, { from, to = 1, delay = 0, dur, then } = {}) {
  const d = dur ?? f.sp.bloomDur * (0.8 + Math.random() * 0.5);
  f.bloom = { from: from ?? f.bloomP ?? 0, to, t0: now + delay, dur: Math.max(0.05, d), then };
}

export function updateBloom(f, now) {
  const b = f.bloom;
  if (!b) return;
  if (now < b.t0) {
    setProgress(f, b.from);
    return;
  }
  const k = clamp01((now - b.t0) / b.dur);
  setProgress(f, lerp(b.from, b.to, easeInOutSine(k)));
  if (k >= 1) {
    if (b.then) startBloom(f, now, { ...b.then, from: f.bloomP });
    else f.bloom = null;
  }
}

/** Visitor-triggered bloom: gently close a little, then open fully with a glow. */
export function interactiveBloom(f, now) {
  const closeTo = Math.min(f.bloomP ?? 1, 0.66);
  startBloom(f, now, {
    to: closeTo,
    dur: 0.55,
    then: { to: 1, dur: Math.max(1.6, f.sp.bloomDur * 0.45) },
  });
  f.glow = 1;
}

/** Hide a flower back to bare soil (used for "late bloomers" that sprout later). */
export function resetToSeed(f) {
  f.bloom = null;
  setProgress(f, 0);
}
