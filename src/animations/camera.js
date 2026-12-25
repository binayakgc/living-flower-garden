/**
 * Cinematic camera.
 *
 * The camera looks at world point (x, y) with zoom z; that point is drawn at
 * screen anchor (ax, ay) expressed as fractions of the viewport. Transitions
 * use an eased tween (zoom interpolated in log space so it feels like real
 * travel), then hand over to gentle damping so the camera keeps following a
 * dancing flower.
 */
import { lerp, damp, clamp01, easeInOutCubic } from '../utils/math.js';

const KEYS = ['x', 'y', 'ax', 'ay'];

export class Camera {
  constructor() {
    this.x = 0;
    this.y = 500;
    this.z = 1;
    this.ax = 0.5;
    this.ay = 0.5;
    this.tween = null;
  }

  /** Begin an eased flight towards whatever target `update` is given. */
  fly(duration, now) {
    this.tween = { from: { x: this.x, y: this.y, z: this.z, ax: this.ax, ay: this.ay }, t0: now, dur: duration };
  }

  cancelFlight() {
    this.tween = null;
  }

  get flying() {
    return !!this.tween;
  }

  update(target, dt, now, lambda = 6) {
    if (this.tween) {
      const p = clamp01((now - this.tween.t0) / this.tween.dur);
      const e = easeInOutCubic(p);
      const f = this.tween.from;
      for (const k of KEYS) this[k] = lerp(f[k], target[k], e);
      this.z = Math.exp(lerp(Math.log(f.z), Math.log(target.z), e));
      if (p >= 1) this.tween = null;
      return;
    }
    for (const k of KEYS) this[k] = damp(this[k], target[k], lambda, dt);
    this.z = Math.exp(damp(Math.log(this.z), Math.log(target.z), lambda, dt));
  }
}
