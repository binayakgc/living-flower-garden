/**
 * Butterflies and birds.
 *
 * Butterflies wander independently: each has its own speed, flap rate and
 * colours, picks random destinations or a flower to visit, rests there with
 * slow wing beats, then flies on. Birds cross the morning sky in small flocks.
 */
import { TAU, clamp, damp } from '../utils/math.js';
import { rng } from '../utils/random.js';
import { wrapDelta } from '../garden/world.js';

const r = rng(99);
const PALETTES = [
  [[44, 96, 62], [24, 90, 50]], // golden orange
  [[200, 70, 70], [222, 60, 52]], // sky blue
  [[322, 70, 78], [282, 50, 66]], // pink-lilac
  [[18, 92, 60], [8, 80, 42]], // monarch
  [[268, 52, 78], [300, 40, 66]], // lavender
  [[52, 90, 80], [86, 60, 60]], // lemon
  [[0, 0, 98], [42, 70, 68]], // cabbage white
];

const MAX = 8;

export class Butterflies {
  constructor() {
    this.list = Array.from({ length: MAX }, (_, i) => ({
      x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0,
      col: PALETTES[i % PALETTES.length],
      ph: r() * TAU, flap: 13 + r() * 6, size: 0.7 + r() * 0.4, speed: 40 + r() * 35,
      state: 'fly', rest: 0, f: null, timer: 0, init: false, alpha: 0, idx: i,
    }));
    this.flowers = [];
    this.birds = [];
    this.birdTimer = 4;
  }

  setFlowers(flowers) {
    this.flowers = flowers;
  }

  pickTarget(b, v) {
    const cands = this.flowers.filter((f) => f.onscreen && f.type !== 'cherry' && f.sc > 0.38 && f.open > 0.8);
    if (cands.length && Math.random() < 0.55) {
      b.f = cands[Math.floor(Math.random() * cands.length)];
    } else {
      b.f = null;
      b.tx = v.cx + (Math.random() - 0.5) * 2 * v.halfW;
      b.ty = 360 + Math.random() * 520;
    }
    b.timer = 6 + Math.random() * 7;
  }

  /** Send the nearest butterfly to visit a flower (used when a flower is focused). */
  attract(f) {
    let best = null, bd = Infinity;
    for (const b of this.list) {
      if (b.alpha < 0.5) continue;
      const d = Math.abs(wrapDelta(b.x - f.xe)) + Math.abs(b.y - f.y);
      if (d < bd) { bd = d; best = b; }
    }
    if (best) { best.f = f; best.state = 'fly'; best.timer = 14; }
  }

  update(dt, v, env, t) {
    const active = Math.round(env.butterflies);
    for (const b of this.list) {
      const want = b.idx < active;
      b.alpha = damp(b.alpha, want ? 1 : 0, 0.8, dt);
      if (!b.init) {
        b.init = true;
        b.x = v.cx + (Math.random() - 0.5) * 2 * v.halfW;
        b.y = 420 + Math.random() * 380;
        this.pickTarget(b, v);
      }
      const dxv = wrapDelta(b.x - v.cx);
      if (Math.abs(dxv) > v.halfW + 500) {
        b.x = v.cx + (Math.random() < 0.5 ? -1 : 1) * (v.halfW + 80);
        b.y = 420 + Math.random() * 380;
        b.state = 'fly';
        this.pickTarget(b, v);
      } else b.x = v.cx + dxv;

      if (b.state === 'rest') {
        const f = b.f;
        b.ph += dt * (2 + Math.sin(t * 0.7 + b.idx) * 1.5);
        if (!f || !f.onscreen) {
          b.state = 'fly';
          this.pickTarget(b, v);
        } else {
          b.x = f.xe + f.hx;
          b.y = f.y + f.hy - f.hr * 0.35;
          b.rest -= dt;
          if (b.rest <= 0) {
            b.state = 'fly';
            b.f = null;
            b.vy = -35;
            this.pickTarget(b, v);
          }
        }
        continue;
      }
      b.ph += dt * b.flap;
      if (b.f && b.f.onscreen) {
        b.tx = b.f.xe + b.f.hx;
        b.ty = b.f.y + b.f.hy - b.f.hr * 0.35;
      }
      const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy) || 1;
      const sp = b.speed + Math.min(d, 220) * 0.25;
      const wob = Math.sin(t * 2.7 + b.idx * 1.9) * 26;
      b.vx = damp(b.vx, (dx / d) * sp + wob * 0.5, 2, dt);
      b.vy = damp(b.vy, (dy / d) * sp + Math.cos(t * 4.1 + b.idx * 3) * 34, 2, dt);
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.timer -= dt;
      if (d < 10) {
        if (b.f) { b.state = 'rest'; b.rest = 2.5 + Math.random() * 4; }
        else this.pickTarget(b, v);
      } else if (b.timer < 0) this.pickTarget(b, v);
    }

    // birds — small flocks crossing the sky (screen space)
    this.birdTimer -= dt;
    if (this.birdTimer < 0 && env.birds > 0.05) {
      this.birdTimer = (14 + Math.random() * 16) / env.birds;
      const n = 3 + Math.floor(Math.random() * 4);
      const y0 = 0.08 + Math.random() * 0.22;
      const dir = Math.random() < 0.5 ? 1 : -1;
      for (let i = 0; i < n; i++) {
        this.birds.push({ x: dir > 0 ? -40 - i * 26 : 1.05, y: y0 + (i % 2) * 0.025 + i * 0.008, dir, ph: Math.random() * TAU, sp: 0.045 + Math.random() * 0.01, px: dir > 0 ? -0.05 - i * 0.025 : 1.05 + i * 0.025 });
      }
    }
    for (const bd of this.birds) {
      bd.px += bd.dir * bd.sp * dt;
      bd.ph += dt * 9;
    }
    this.birds = this.birds.filter((bd) => bd.px > -0.3 && bd.px < 1.3);
  }

  /** Draw in world space (camera transform already applied). */
  draw(ctx, v) {
    for (const b of this.list) {
      if (b.alpha < 0.02) continue;
      const depth = clamp(0.35 + ((b.y - 430) / 570) * 1.0, 0.4, 1.3);
      const sc = depth * b.size * 0.85;
      const flap = Math.abs(Math.sin(b.ph));
      const wx = 0.18 + 0.82 * flap;
      const [c1, c2] = b.col;
      ctx.save();
      ctx.globalAlpha = b.alpha;
      ctx.translate(b.x, b.y);
      ctx.rotate(clamp(b.vx * 0.004, -0.4, 0.4));
      ctx.scale(sc, sc);
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side * wx, 1);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(4, -12, 16, -14, 15, -4);
        ctx.bezierCurveTo(14, 1, 6, 2, 0, 0);
        ctx.fillStyle = `hsl(${c1[0]},${c1[1]}%,${c1[2]}%)`;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, 1);
        ctx.bezierCurveTo(10, 2, 13, 10, 7, 12);
        ctx.bezierCurveTo(3, 13, 1, 6, 0, 1);
        ctx.fillStyle = `hsl(${c2[0]},${c2[1]}%,${c2[2]}%)`;
        ctx.fill();
        ctx.fillStyle = 'rgba(40,30,30,.55)';
        ctx.beginPath();
        ctx.arc(11, -7, 1.6, 0, TAU);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.7)';
        ctx.beginPath();
        ctx.arc(13, -5, 0.9, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#3a2c25';
      ctx.beginPath();
      ctx.ellipse(0, 2, 1.3, 6, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#3a2c25';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.quadraticCurveTo(-2, -8, -4, -10);
      ctx.moveTo(0, -3);
      ctx.quadraticCurveTo(2, -8, 4, -10);
      ctx.stroke();
      ctx.restore();
    }
  }

  /** Birds are distant silhouettes in screen space. */
  drawBirds(ctx, v, env) {
    if (!this.birds.length) return;
    ctx.save();
    ctx.strokeStyle = env.stars > 0.5 ? 'rgba(200,210,240,.6)' : 'rgba(60,60,80,.55)';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    for (const b of this.birds) {
      const x = b.px * v.vw, y = b.y * v.vh * 0.9 + Math.sin(b.ph * 0.15) * 4;
      const w = 7 * (v.vh / 900 + 0.4), f = Math.sin(b.ph) * 0.6;
      ctx.beginPath();
      ctx.moveTo(x - w, y - w * f);
      ctx.quadraticCurveTo(x - w * 0.4, y - w * 0.3, x, y);
      ctx.quadraticCurveTo(x + w * 0.4, y - w * 0.3, x + w, y - w * f);
      ctx.stroke();
    }
    ctx.restore();
  }
}
