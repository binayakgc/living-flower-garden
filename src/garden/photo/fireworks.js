/**
 * Fireworks over the garden, drawn on their own transparent canvas.
 * Rockets rise from behind the meadow and burst into peonies, golden
 * willows, rings, hearts and crackling sparkles. Each burst lights up the
 * scene in its colour (see `glow`, read by the WebGL scene), and smoke
 * drifts away on the wind. Sounds are made live with the Web Audio API.
 */
const rand = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
const PALETTE = ['#ff5a7a', '#ffd166', '#7ee8fa', '#b28dff', '#ff9f43', '#7dffb0', '#ffffff', '#ff7ad9', '#6ea8ff'];
const KINDS = ['peony', 'peony', 'willow', 'ring', 'heart', 'crackle', 'peony', 'chrys'];

const hexRgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/** Little synthesised bangs and crackles (no audio files, no copyright). */
class FireworkSounds {
  constructor() {
    this.ctx = null;
    this.volume = 0.5;
    this.on = true;
  }

  ensure() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    this.ctx = new AC();
    const len = this.ctx.sampleRate * 1.5;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return this.ctx;
  }

  play(type, size = 1, delay = 0) {
    if (!this.on || this.volume <= 0) return;
    const ctx = this.ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const v = this.volume;
    if (type === 'launch') {
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(900, t);
      filter.frequency.exponentialRampToValueAtTime(2600, t + 0.9);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.05 * v, t + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1);
    } else if (type === 'boom') {
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, t);
      filter.frequency.exponentialRampToValueAtTime(120, t + 1.1);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.75 * v * size, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
    } else {
      filter.type = 'highpass';
      filter.frequency.value = 3000;
      gain.gain.setValueAtTime(0.0001, t);
      for (let i = 0; i < 14; i++) {
        const tt = t + i * 0.045 + Math.random() * 0.03;
        gain.gain.setValueAtTime(0.12 * v, tt);
        gain.gain.exponentialRampToValueAtTime(0.0001, tt + 0.03);
      }
    }
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t, Math.random() * 0.4);
    src.stop(t + 1.5);
  }
}

export class Fireworks {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.rockets = [];
    this.sparks = [];
    this.smoke = [];
    this.glowRgb = [0, 0, 0];
    this.glowA = 0;
    this.wind = 1;
    this.show = null;
    this.reduced = false;
    this.sound = new FireworkSounds();
    this.running = false;
    this.frame = this.frame.bind(this);
    this.resize = this.resize.bind(this);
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
  }

  /** The light the fireworks cast on the garden: [r, g, b] in 0–1, already scaled by brightness. */
  get glow() {
    const a = this.glowA;
    return [this.glowRgb[0] * a, this.glowRgb[1] * a, this.glowRgb[2] * a];
  }

  get active() { return !!this.show || this.rockets.length > 0 || this.sparks.length > 0; }

  setSound(on, volume) { this.sound.on = on; this.sound.volume = volume; }
  setWind(w) { this.wind = w; }
  setReduced(r) { this.reduced = r; }

  /**
   * kind 'midnight': a big show with a grand finale (about a minute);
   * kind 'welcome': a shorter display when entering on New Year's Day.
   */
  start(kind = 'welcome') {
    const duration = kind === 'midnight' ? 62 : 32;
    this.show = { kind, t: 0, duration, next: 0.2 };
    if (this.reduced) this.stillFrame();
    if (!this.running) {
      this.running = true;
      this.last = performance.now();
      requestAnimationFrame(this.frame);
    }
  }

  stop() {
    this.show = null;
  }

  destroy() {
    this.running = false;
    window.removeEventListener('resize', this.resize);
    this.sound.ctx?.close?.();
  }

  launch(opts = {}) {
    const { w, h } = this;
    const x = opts.x ?? rand(0.12, 0.88) * w;
    const peak = opts.peak ?? rand(0.12, 0.34) * h;
    const base = h * 0.62; // rockets rise from the valley behind the meadow
    const vy = -Math.sqrt(2 * 380 * (base - peak));
    this.rockets.push({
      x, y: base, vx: rand(-25, 25), vy, trail: [],
      kind: opts.kind || KINDS[(Math.random() * KINDS.length) | 0],
      color: opts.color || PALETTE[(Math.random() * PALETTE.length) | 0],
      color2: PALETTE[(Math.random() * PALETTE.length) | 0],
      size: opts.size ?? rand(0.8, 1.25),
    });
    this.sound.play('launch', 1);
  }

  burst(r) {
    const { kind, color, color2, size } = r;
    const n = Math.round((kind === 'willow' ? 130 : kind === 'ring' ? 80 : kind === 'heart' ? 110 : 170) * size);
    const sp = (kind === 'willow' ? 210 : 330) * size * Math.min(1.3, Math.max(0.7, this.w / 1400));
    for (let i = 0; i < n; i++) {
      let a = (i / n) * TAU, s = sp;
      let vx, vy;
      if (kind === 'heart') {
        const t = a;
        const hx = 16 * Math.sin(t) ** 3;
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        vx = hx * s / 17; vy = hy * s / 17;
      } else if (kind === 'ring') {
        vx = Math.cos(a) * s; vy = Math.sin(a) * s * 0.55;
      } else {
        a = rand(0, TAU);
        s = sp * (kind === 'chrys' ? rand(0.85, 1) : Math.cbrt(Math.random()));
        vx = Math.cos(a) * s; vy = Math.sin(a) * s;
      }
      const gold = kind === 'willow';
      this.sparks.push({
        x: r.x, y: r.y, vx, vy, px: r.x, py: r.y,
        color: gold ? '#ffcf70' : (kind === 'chrys' || i % 3 ? color : color2),
        life: 1, decay: gold ? rand(0.28, 0.38) : rand(0.5, 0.8),
        drag: gold ? 0.975 : 0.955, grav: gold ? 70 : 110,
        crackle: kind === 'crackle' && Math.random() < 0.5, twinkle: kind === 'crackle' || kind === 'chrys',
        w: gold ? 2 : 2.6,
      });
    }
    // light on the garden
    const rgb = hexRgb(kind === 'willow' ? '#ffcf70' : color);
    this.glowRgb = rgb.map((c) => c / 255);
    this.glowA = Math.min(1, 0.55 + size * 0.35);
    this.flashAt = { x: r.x, y: r.y, a: 1, rgb };
    for (let i = 0; i < 6; i++) this.smoke.push({ x: r.x + rand(-30, 30), y: r.y + rand(-20, 20), r: rand(30, 60) * size, a: 0.1, vx: rand(-6, 6) });
    const dist = rand(0.05, 0.25); // sound arrives a moment after the light
    this.sound.play('boom', size, dist);
    if (kind === 'crackle' || kind === 'chrys') this.sound.play('crackle', 1, dist + 0.5);
  }

  schedule(dt) {
    const s = this.show;
    if (!s) return;
    s.t += dt;
    s.next -= dt;
    const finale = s.kind === 'midnight' && s.t > s.duration - 12;
    if (s.next <= 0) {
      if (finale) {
        for (let i = 0; i < 3; i++) this.launch({ size: rand(1, 1.35) });
        s.next = rand(0.35, 0.6);
      } else if (s.kind === 'midnight' && s.t < 1) {
        // the stroke of midnight: a burst of rockets together
        for (let i = 0; i < 5; i++) this.launch({ x: this.w * (0.15 + i * 0.175), kind: i === 2 ? 'heart' : 'peony', size: 1.2 });
        s.next = 1.4;
      } else {
        const many = Math.random() < 0.4 ? 2 : 1;
        for (let i = 0; i < many; i++) this.launch();
        s.next = rand(0.45, 1.1);
      }
    }
    if (s.t >= s.duration) this.show = null;
  }

  frame(now) {
    if (!this.running) return;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (!this.reduced) {
      this.schedule(dt);
      this.step(dt);
      this.draw();
    } else if (this.show) {
      this.show.t += dt;
      if (this.show.t >= this.show.duration) { this.show = null; this.ctx.clearRect(0, 0, this.w, this.h); }
    }
    this.glowA = Math.max(0, this.glowA - dt * 1.6);
    if (!this.active && this.glowA <= 0 && this.smoke.length === 0) {
      this.ctx.clearRect(0, 0, this.w, this.h);
      this.running = false;
      return;
    }
    requestAnimationFrame(this.frame);
  }

  step(dt) {
    const drift = (this.wind - 0.6) * 14;
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.trail.push([r.x, r.y]);
      if (r.trail.length > 10) r.trail.shift();
      r.vy += 380 * dt;
      r.x += (r.vx + drift) * dt;
      r.y += r.vy * dt;
      if (r.vy >= -20) { this.burst(r); this.rockets.splice(i, 1); }
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.px = p.x; p.py = p.y;
      const d = p.drag ** (dt * 60);
      p.vx *= d; p.vy = p.vy * d + p.grav * dt;
      p.x += (p.vx + drift) * dt;
      p.y += p.vy * dt;
      p.life -= p.decay * dt;
      if (p.life <= 0) {
        if (p.crackle) { // a little pop of tiny sparks
          for (let k = 0; k < 4; k++) this.sparks.push({ x: p.x, y: p.y, px: p.x, py: p.y, vx: rand(-60, 60), vy: rand(-60, 60), color: '#fff6cf', life: 0.5, decay: 2.2, drag: 0.9, grav: 40, w: 1.2 });
        }
        this.sparks.splice(i, 1);
      }
    }
    for (let i = this.smoke.length - 1; i >= 0; i--) {
      const m = this.smoke[i];
      m.x += (m.vx + drift * 1.5) * dt;
      m.y -= 4 * dt;
      m.r += 8 * dt;
      m.a -= 0.018 * dt;
      if (m.a <= 0) this.smoke.splice(i, 1);
    }
    if (this.flashAt) { this.flashAt.a -= dt * 5; if (this.flashAt.a <= 0) this.flashAt = null; }
  }

  draw() {
    const { ctx, w, h } = this;
    ctx.clearRect(0, 0, w, h);
    for (const m of this.smoke) {
      const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r);
      g.addColorStop(0, `rgba(200, 190, 220, ${m.a})`);
      g.addColorStop(1, 'rgba(200, 190, 220, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(m.x - m.r, m.y - m.r, m.r * 2, m.r * 2);
    }
    ctx.globalCompositeOperation = 'lighter';
    if (this.flashAt) {
      const f = this.flashAt, R = 160;
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, R);
      g.addColorStop(0, `rgba(${f.rgb[0]}, ${f.rgb[1]}, ${f.rgb[2]}, ${0.5 * f.a})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(f.x - R, f.y - R, R * 2, R * 2);
    }
    ctx.lineCap = 'round';
    for (const r of this.rockets) {
      for (let i = 1; i < r.trail.length; i++) {
        ctx.strokeStyle = `rgba(255, 220, 170, ${(i / r.trail.length) * 0.7})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(r.trail[i - 1][0], r.trail[i - 1][1]);
        ctx.lineTo(r.trail[i][0], r.trail[i][1]);
        ctx.stroke();
      }
    }
    for (const p of this.sparks) {
      let a = Math.min(1, p.life * 1.4);
      if (p.twinkle && p.life < 0.5) a *= Math.random() < 0.5 ? 0.2 : 1;
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = a;
      ctx.lineWidth = p.w;
      ctx.beginPath();
      ctx.moveTo(p.px - (p.x - p.px) * 2, p.py - (p.y - p.py) * 2);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  /** With reduced motion: a calm, still picture of a few bursts instead of flashing rockets. */
  stillFrame() {
    const { ctx, w, h } = this;
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    [[0.25, 0.22, '#ffd166'], [0.55, 0.14, '#ff7ad9'], [0.8, 0.25, '#7ee8fa']].forEach(([fx, fy, c]) => {
      const x = fx * w, y = fy * h;
      ctx.fillStyle = c;
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * TAU, d = 40 + (i % 3) * 18;
        ctx.globalAlpha = 0.5 + (i % 2) * 0.3;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 1.6, 0, TAU);
        ctx.fill();
      }
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
}
