/**
 * Lightweight particles: fireflies, pollen, floating and falling petals,
 * wind streaks, morning dew glints, click bursts and focus sparkles.
 * Pools are capped so the screen never gets crowded.
 */
import { TAU, damp, clamp } from '../utils/math.js';
import { rng } from '../utils/random.js';
import { WORLD_W, HORIZON, wrapDelta, wind, gust } from './world.js';

const r = rng(1234);

function makeGlow(inner, mid) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, inner);
  g.addColorStop(0.25, mid);
  g.addColorStop(1, 'rgba(255,220,120,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return c;
}
let GLOW, GLOW_SOFT;
const glowFor = new Map();
/** A soft glow sprite tinted to a hue (night-time flower illumination). */
export function hueGlow(h) {
  const k = Math.round(h / 10) * 10;
  let c = glowFor.get(k);
  if (!c) {
    c = makeGlow(`hsla(${k},90%,85%,.9)`, `hsla(${k},80%,70%,.35)`);
    glowFor.set(k, c);
  }
  return c;
}

const fireflies = Array.from({ length: 110 }, () => ({
  x: r() * WORLD_W, y: 440 + Math.pow(r(), 0.8) * 540, lift: 8 + r() * 55, ph: r() * TAU, sp: 0.8 + r() * 1.6, sz: 2 + r() * 3,
}));
const glints = Array.from({ length: 260 }, () => ({ x: r() * WORLD_W, y: 445 + Math.pow(r(), 0.7) * 555, ph: r() * TAU, sp: 0.5 + r() * 1.5 }));

const MAX_MOTES = 380;
const PETAL_HUES = [340, 350, 45, 285, 0, 205, 320];

export class Particles {
  constructor() {
    if (!GLOW) {
      GLOW = makeGlow('rgba(255,255,235,1)', 'rgba(255,240,170,.75)');
      GLOW_SOFT = makeGlow('rgba(255,255,255,.95)', 'rgba(255,250,230,.4)');
    }
    this.motes = [];
    this.streaks = [];
  }

  burst(x, y, scale = 1) {
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * TAU, sp = (30 + Math.random() * 70) * scale;
      this.motes.push({ k: 'burst', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20 * scale, life: 0, max: 0.9 + Math.random() * 0.8, sz: (1.5 + Math.random() * 2.5) * scale, hue: PETAL_HUES[i % PETAL_HUES.length] });
    }
  }

  update(dt, v, flowers, env, t) {
    const motes = this.motes;
    if (motes.length < MAX_MOTES) {
      for (const f of flowers) {
        if (!f.onscreen || f.open < 0.7) continue;
        if (f.sp.pollen && Math.random() < dt * 0.45 * env.pollen) {
          motes.push({ k: 'pollen', x: f.xe + f.hx + (Math.random() - 0.5) * f.hr * 1.6, y: f.y + f.hy + (Math.random() - 0.5) * f.hr, vx: (Math.random() - 0.5) * 6, vy: -3 - Math.random() * 6, life: 0, max: 4 + Math.random() * 4, sz: (1 + Math.random() * 1.4) * Math.max(0.5, f.sc) });
        }
        if (f.type === 'cherry' && Math.random() < dt * (0.8 + env.petals * 1.8)) {
          motes.push({ k: 'petal', x: f.xe + f.hx + (Math.random() - 0.5) * f.hr * 1.8, y: f.y + f.hy + (Math.random() - 0.3) * f.hr * 0.7, vx: 0, vy: 10 + Math.random() * 12, drift: 0, life: 0, max: 14, ground: f.y + (Math.random() - 0.2) * 40 * f.sc, sz: (2.2 + Math.random() * 1.4) * f.sc * 1.6, rot: Math.random() * TAU, spin: (Math.random() - 0.5) * 4, hue: 340 + Math.random() * 12, l: 86 + Math.random() * 8, landed: 0 });
        }
      }
      const g = gust(t, v.cx);
      if (g > 0.3 && Math.random() < dt * g * 2.4 * (0.4 + env.petals)) {
        motes.push({ k: 'petal', x: v.cx - v.halfW - 30, y: v.topY + Math.random() * (v.botY - v.topY) * 0.85, vx: 70 + Math.random() * 50, vy: 4, drift: 55, life: 0, max: 18, ground: 1e9, sz: 2.4 + Math.random() * 2, rot: Math.random() * TAU, spin: (Math.random() - 0.5) * 5, hue: PETAL_HUES[Math.floor(Math.random() * PETAL_HUES.length)], l: 82, landed: 0 });
      }
      if (g > 0.3 && this.streaks.length < 6 && Math.random() < dt * g * 2) {
        this.streaks.push({ x: v.cx - v.halfW + Math.random() * v.halfW * 2, y: v.topY + Math.random() * (v.botY - v.topY), len: 60 + Math.random() * 120, life: 0, max: 2 + Math.random() * 1.5 });
      }
    }
    for (let i = motes.length - 1; i >= 0; i--) {
      const m = motes[i];
      m.life += dt;
      const w = wind(t, m.x);
      if (m.k === 'pollen') {
        m.vx = damp(m.vx, w * 14, 1, dt);
        m.x += m.vx * dt;
        m.y += m.vy * dt;
      } else if (m.k === 'petal') {
        if (!m.landed) {
          m.vx = damp(m.vx, w * 30 + m.drift, 1.2, dt);
          m.x += (m.vx + Math.sin(m.life * 2 + m.rot) * 8) * dt;
          m.y += (m.vy + Math.cos(m.life * 1.7 + m.rot) * 6) * dt;
          m.rot += m.spin * dt;
          if (m.y >= m.ground) { m.y = m.ground; m.landed = m.life; }
        }
      } else {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.vx *= Math.exp(-2.4 * dt);
        m.vy = m.vy * Math.exp(-2.4 * dt) - 8 * dt;
      }
      const dead = m.life > m.max || (m.landed && m.life - m.landed > 3) || Math.abs(wrapDelta(m.x - v.cx)) > v.halfW + 400;
      if (dead) motes.splice(i, 1);
    }
    for (let i = this.streaks.length - 1; i >= 0; i--) {
      const s = this.streaks[i];
      s.life += dt;
      s.x += 140 * dt;
      if (s.life > s.max) this.streaks.splice(i, 1);
    }
  }

  /** World-space pass (camera transform applied). */
  draw(ctx, v, env, t) {
    // petals
    for (const m of this.motes) {
      if (m.k !== 'petal') continue;
      const a = m.landed ? Math.max(0, 1 - (m.life - m.landed) / 3) : Math.min(1, m.life * 2, (m.max - m.life) / 1.5);
      if (a <= 0) continue;
      ctx.save();
      ctx.globalAlpha = a * 0.9;
      ctx.translate(m.x, m.y);
      ctx.rotate(m.rot);
      ctx.scale(Math.cos(m.life * 3 + m.rot) * 0.5 + 0.6, 1);
      ctx.fillStyle = `hsl(${m.hue},75%,${m.l}%)`;
      ctx.beginPath();
      ctx.ellipse(0, 0, m.sz, m.sz * 0.62, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    // wind streaks
    ctx.lineCap = 'round';
    for (const s of this.streaks) {
      const a = Math.sin((Math.PI * s.life) / s.max) * 0.22;
      ctx.strokeStyle = `rgba(255,255,255,${a})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.quadraticCurveTo(s.x + s.len * 0.5, s.y - 8, s.x + s.len, s.y + 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /** Glowing things, drawn after the time-of-day tint so they stay luminous. */
  drawGlow(ctx, v, env, t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // fireflies (a few golden sparkles by day, many glowing fireflies at night)
    const ff = env.fireflies;
    if (ff > 0.02) {
      const n = Math.floor(fireflies.length * clamp(ff, 0.1, 1));
      for (let i = 0; i < n; i++) {
        const f = fireflies[i];
        const dx = wrapDelta(f.x - v.cx);
        if (Math.abs(dx) > v.halfW + 20) continue;
        const x = v.cx + dx + Math.sin(t * 0.5 + f.ph * 1.7) * 16;
        const y = f.y - f.lift + Math.sin(t * 0.7 + f.ph) * 9;
        const a = Math.pow(0.5 + 0.5 * Math.sin(t * f.sp + f.ph), 3) * (0.35 + 0.65 * ff);
        const depth = 0.4 + (f.y - HORIZON) / 570;
        const size = f.sz * depth * (2 + ff * 1.4);
        ctx.globalAlpha = a;
        ctx.drawImage(GLOW, x - size, y - size, size * 2, size * 2);
      }
    }
    // morning dew glints on the grass
    if (env.dew > 0.05) {
      for (const g of glints) {
        const dx = wrapDelta(g.x - v.cx);
        if (Math.abs(dx) > v.halfW) continue;
        const a = Math.pow(Math.max(0, Math.sin(t * g.sp + g.ph)), 8) * env.dew;
        if (a < 0.05) continue;
        const depth = 0.4 + (g.y - HORIZON) / 570;
        const s = 3.2 * depth;
        ctx.globalAlpha = a;
        ctx.drawImage(GLOW_SOFT, v.cx + dx - s, g.y - 3 * depth - s, s * 2, s * 2);
      }
    }
    // pollen and bursts
    for (const m of this.motes) {
      if (m.k === 'petal') continue;
      const a = m.k === 'pollen' ? Math.min(1, m.life, (m.max - m.life) / 1.5) * 0.7 : 1 - m.life / m.max;
      if (a <= 0) continue;
      ctx.globalAlpha = a;
      const s = m.sz * (m.k === 'burst' ? 2.4 : 2);
      ctx.drawImage(m.k === 'burst' ? hueGlow(m.hue) : GLOW, m.x - s, m.y - s, s * 2, s * 2);
    }
    ctx.restore();
  }

  /** Screen-space sparkles orbiting a focused flower. */
  drawFocus(ctx, x, y, R, a, t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 16; i++) {
      const ang = t * 0.35 + (i / 16) * TAU;
      const rr = R * (1.05 + 0.18 * Math.sin(t * 0.9 + i * 1.3));
      const px = x + Math.cos(ang) * rr, py = y + Math.sin(ang) * rr * 0.62 - Math.sin(t * 0.6 + i) * 6;
      const s = 3 + 3 * (0.5 + 0.5 * Math.sin(t * 2.3 + i * 2.1));
      ctx.globalAlpha = a * (0.35 + 0.5 * Math.sin(t * 1.7 + i) ** 2);
      ctx.drawImage(GLOW, px - s, py - s, s * 2, s * 2);
    }
    for (let i = 0; i < 10; i++) {
      const k = ((t * 0.18 + i / 10) % 1);
      const px = x + Math.sin(i * 2.7 + t * 0.4) * R * 0.9;
      const py = y + R * 0.8 - k * R * 2.2;
      const s = 2.5 * (1 - k) + 1;
      ctx.globalAlpha = a * Math.sin(Math.PI * k) * 0.7;
      ctx.drawImage(GLOW, px - s, py - s, s * 2, s * 2);
    }
    ctx.restore();
  }
}
