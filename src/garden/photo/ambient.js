/**
 * Ambient life drawn over the garden photograph on one transparent canvas:
 * drifting cherry petals, golden light motes by day,
 * fireflies at night, and sparkle bursts when a flower is chosen.
 * Everything is in screen space and costs well under a millisecond a frame.
 */
const rand = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;

const PETAL_COLS = [
  ['#ffd9e6', '#f59bbd'],
  ['#ffe4ee', '#f7a8c6'],
  ['#ffc7da', '#ec7fa8'],
  ['#fff0f5', '#f3b2cb'],
];

function makePetal(w, h, anywhere) {
  const c = PETAL_COLS[(Math.random() * PETAL_COLS.length) | 0];
  return {
    x: anywhere ? rand(-0.1, 1) * w : rand(-0.15, 0.55) * w,
    y: anywhere ? rand(-0.1, 1) * h : rand(-0.15, 0.05) * h,
    vx: rand(14, 38), vy: rand(16, 34),
    rot: rand(0, TAU), vr: rand(-1.6, 1.6),
    flip: rand(0, TAU), vf: rand(1.5, 3.4),
    s: rand(5, 10) * Math.min(1.3, Math.max(0.8, w / 1400)),
    sway: rand(0.6, 1.4), t: rand(0, 10),
    c0: c[0], c1: c[1],
  };
}

function makeMote(w, h, night) {
  return {
    x: rand(0, w), y: night ? rand(0.42, 0.98) * h : rand(0.25, 0.95) * h,
    vx: rand(-6, 6), vy: rand(-8, -2), t: rand(0, TAU), sp: rand(0.6, 1.6),
    r: night ? rand(1.6, 3.2) : rand(0.8, 2), life: rand(0, 1),
  };
}

export class AmbientLayer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.night = false;
    this.amount = 1;
    this.day = 1;   // 0 night … 1 day, set continuously by the sky clock
    this.wind = 1;  // wind strength, shared with the swaying photograph
    this.reduced = false;
    this.bursts = [];
    this.running = false;
    this.last = 0;
    this.resize = this.resize.bind(this);
    this.frame = this.frame.bind(this);
    this.resize();
    window.addEventListener('resize', this.resize);
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.populate();
  }

  populate() {
    const { w, h } = this;
    const k = Math.min(1.2, Math.max(0.45, (w * h) / (1440 * 810)));
    const nP = Math.round(30 * k * this.amount);
    this.petals = Array.from({ length: nP }, () => makePetal(w, h, true));
    // golden motes by day and fireflies by night both exist; their light fades with the hour
    this.motes = Array.from({ length: Math.round(34 * k) }, () => makeMote(w, h, false));
    this.flies = Array.from({ length: Math.round(46 * k) }, () => Object.assign(makeMote(w, h, true), { fly: true }));
  }

  setMode(night, amount = 1) {
    this.day = night ? 0 : 1;
    if (amount !== this.amount) { this.amount = amount; this.populate(); }
  }

  /** Continuous light (0 night … 1 day) and wind strength, updated every frame. */
  setLight(day, wind) {
    // with reduced motion the layer only redraws when something changes
    if (this.reduced && Math.abs(day - this.day) > 0.004) this.needsDraw = true;
    this.day = day;
    this.wind = wind;
  }

  setReduced(r) {
    this.reduced = r;
    if (r) this.draw(0); // one still frame
  }

  /** Sparkle burst at a screen point, tinted with the flower's colour. */
  burst(x, y, color = '#ffd2e2', big = false) {
    if (this.reduced) return;
    const n = big ? 46 : 18;
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), sp = rand(30, big ? 190 : 90);
      this.bursts.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (big ? 40 : 10),
        life: 1, decay: rand(0.55, 1.1), r: rand(1.4, big ? 3.6 : 2.6),
        color: Math.random() < 0.5 ? color : '#fff6d8', star: Math.random() < 0.35,
      });
    }
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame(this.frame);
  }

  stop() { this.running = false; }

  destroy() {
    this.stop();
    window.removeEventListener('resize', this.resize);
  }

  frame(now) {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (!this.reduced || this.bursts.length || this.needsDraw) { this.needsDraw = false; this.draw(dt, now / 1000); }
    requestAnimationFrame(this.frame);
  }

  draw(dt, t = 0) {
    const { ctx, w, h } = this;
    ctx.clearRect(0, 0, w, h);
    const move = this.reduced ? 0 : dt;

    // golden light motes by day, fireflies by night, cross-fading with the hour
    ctx.globalCompositeOperation = 'lighter';
    const groups = [[this.motes, this.day * (0.4 + 0.6 * this.day)], [this.flies, (1 - this.day) ** 1.5]];
    for (const [list, vis] of groups) {
      for (const m of list) {
        m.t += move * m.sp;
        m.x += (m.vx + Math.sin(m.t) * 8 + (this.wind - 0.6) * 10) * move;
        m.y += (m.vy + Math.cos(m.t * 0.7) * 5) * move;
        if (m.y < h * 0.2 || m.x < -10 || m.x > w + 10) Object.assign(m, makeMote(w, h, !!m.fly), { y: h * rand(0.6, 1), fly: m.fly });
        if (vis < 0.02) continue;
        const pulse = m.fly ? 0.35 + 0.65 * Math.max(0, Math.sin(m.t * 1.7)) : 0.5 + 0.5 * Math.sin(m.t * 2);
        const a = pulse * vis;
        const R = m.r * (m.fly ? 5 : 3.5);
        const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, R);
        if (m.fly) {
          g.addColorStop(0, `rgba(255, 246, 170, ${0.95 * a})`);
          g.addColorStop(0.25, `rgba(226, 255, 120, ${0.45 * a})`);
          g.addColorStop(1, 'rgba(200, 255, 100, 0)');
        } else {
          g.addColorStop(0, `rgba(255, 238, 190, ${0.75 * a})`);
          g.addColorStop(1, 'rgba(255, 210, 140, 0)');
        }
        ctx.fillStyle = g;
        ctx.fillRect(m.x - R, m.y - R, R * 2, R * 2);
      }
    }
    ctx.globalCompositeOperation = 'source-over';

    // petals
    for (const p of this.petals) {
      p.t += move;
      p.x += (p.vx * (0.35 + this.wind * 1.1) + Math.sin(p.t * p.sway) * 22) * move;
      p.y += p.vy * (0.75 + this.wind * 0.35) * move;
      p.rot += p.vr * move;
      p.flip += p.vf * move;
      if (p.y > h + 20 || p.x > w + 30) Object.assign(p, makePetal(w, h, false));
      const sy = Math.cos(p.flip);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, 0.35 + 0.65 * Math.abs(sy));
      const g = ctx.createLinearGradient(-p.s, 0, p.s, 0);
      g.addColorStop(0, p.c0);
      g.addColorStop(1, p.c1);
      ctx.fillStyle = g;
      ctx.globalAlpha = 0.5 + 0.42 * this.day;
      ctx.beginPath();
      ctx.moveTo(-p.s, 0);
      ctx.bezierCurveTo(-p.s * 0.4, -p.s * 0.75, p.s * 0.6, -p.s * 0.6, p.s, -p.s * 0.08);
      ctx.lineTo(p.s * 0.78, 0.05 * p.s);
      ctx.lineTo(p.s, p.s * 0.14);
      ctx.bezierCurveTo(p.s * 0.6, p.s * 0.6, -p.s * 0.4, p.s * 0.7, -p.s, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    // bursts
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const s = this.bursts[i];
      s.life -= dt * s.decay;
      if (s.life <= 0) { this.bursts.splice(i, 1); continue; }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.97;
      s.vy = s.vy * 0.97 + 26 * dt;
      ctx.globalAlpha = Math.min(1, s.life * 1.4);
      ctx.fillStyle = s.color;
      if (s.star) {
        const r = s.r * 2.4;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y - r); ctx.lineTo(s.x + r * 0.22, s.y - r * 0.22);
        ctx.lineTo(s.x + r, s.y); ctx.lineTo(s.x + r * 0.22, s.y + r * 0.22);
        ctx.lineTo(s.x, s.y + r); ctx.lineTo(s.x - r * 0.22, s.y + r * 0.22);
        ctx.lineTo(s.x - r, s.y); ctx.lineTo(s.x - r * 0.22, s.y - r * 0.22);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

}
