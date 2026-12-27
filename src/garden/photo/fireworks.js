/**
 * Fireworks over the garden, drawn on their own transparent canvas, made to
 * look like real aerial shells rather than cartoon shapes:
 *  - stars burn white-hot, settle into their colour, then fade to a dull
 *    ember before going out (as real metal-salt stars do);
 *  - motion is drawn into a long-exposure buffer that fades each frame, so
 *    every star leaves a soft streak;
 *  - a cheap two-level bloom gives the bright haze around each burst;
 *  - willows, palms and chrysanthemums shed glittering sparks that hang and
 *    drift down; smoke clouds are lit by the burst and carried by the wind.
 * Each burst also lights the scene (see `glow`, read by the WebGL scene).
 * Sounds are made live with the Web Audio API (no audio files).
 */
const rand = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
const pick = (a) => a[(Math.random() * a.length) | 0];
// Colours of real firework chemistry: strontium red, sodium gold, barium green,
// copper blue, strontium+copper purple, magnesium/titanium white, calcium orange.
const COLOURS = [[255, 40, 55], [255, 175, 40], [60, 255, 110], [50, 120, 255], [175, 80, 255], [255, 240, 220], [255, 110, 20], [255, 60, 150], [255, 40, 55], [60, 255, 110]];
const GOLD = [255, 165, 60];
const EMBER = [255, 95, 30];
const KINDS = ['peony', 'peony', 'chrys', 'willow', 'palm', 'glitter', 'peony', 'dahlia', 'chrys'];
const MAX_SPARKS = 3200;

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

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
    this.trail = document.createElement('canvas'); // long-exposure buffer
    this.tctx = this.trail.getContext('2d');
    this.bloomA = document.createElement('canvas'); // 1/4 size: tight halo
    this.bctxA = this.bloomA.getContext('2d');
    this.bloomB = document.createElement('canvas'); // 1/12 size: wide haze
    this.bctxB = this.bloomB.getContext('2d');
    this.rockets = [];
    this.sparks = [];
    this.smoke = [];
    this.flashes = [];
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
    for (const [c, x] of [[this.canvas, this.ctx], [this.trail, this.tctx]]) {
      c.width = Math.round(this.w * dpr);
      c.height = Math.round(this.h * dpr);
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    this.bloomA.width = Math.max(1, Math.round(this.w / 4));
    this.bloomA.height = Math.max(1, Math.round(this.h / 4));
    this.bloomB.width = Math.max(1, Math.round(this.w / 12));
    this.bloomB.height = Math.max(1, Math.round(this.h / 12));
    this.scale = Math.min(1.3, Math.max(0.6, Math.min(this.w / 1400, this.h / 800)));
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
    const peak = opts.peak ?? rand(0.12, 0.32) * h;
    const base = h * 0.62; // shells rise from the valley behind the meadow
    const vy = -Math.sqrt(2 * 380 * (base - peak));
    const colour = opts.colour || pick(COLOURS);
    this.rockets.push({
      x, y: base, px: x, py: base, vx: rand(-20, 20), vy,
      kind: opts.kind || pick(KINDS),
      colour, colour2: Math.random() < 0.45 ? pick(COLOURS) : null,
      size: (opts.size ?? rand(0.8, 1.2)) * this.scale,
    });
    this.sound.play('launch', 1);
  }

  spark(o) {
    if (this.sparks.length >= MAX_SPARKS) return;
    this.sparks.push(o);
  }

  /** Stars spread like a real shell: evenly over a sphere, seen from the side. */
  shell(r, n, speed, star) {
    for (let i = 0; i < n; i++) {
      const z = rand(-1, 1), a = rand(0, TAU), q = Math.sqrt(1 - z * z);
      const s = speed * rand(0.92, 1.04);
      this.spark({ x: r.x, y: r.y, px: r.x, py: r.y, vx: Math.cos(a) * q * s, vy: Math.sin(a) * q * s, age: 0, ...star() });
    }
  }

  burst(r) {
    const { kind, colour, colour2, size } = r;
    const sp = size * 300;
    let light = colour;
    if (kind === 'willow') {
      light = GOLD;
      this.shell(r, 130 * size, sp * 0.75, () => ({ rgb: GOLD, hot: 0.05, life: rand(3.2, 4), drag: 0.94, grav: 34, w: 1.5, shed: 22, shedRgb: GOLD }));
    } else if (kind === 'palm') {
      light = GOLD;
      const n = 18 + ((Math.random() * 8) | 0);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + rand(-0.08, 0.08), s = sp * 1.15 * rand(0.9, 1.05);
        this.spark({ x: r.x, y: r.y, px: r.x, py: r.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - sp * 0.15, age: 0, rgb: GOLD, hot: 0.06, life: rand(1.8, 2.3), drag: 0.955, grav: 85, w: 2, shed: 60, shedRgb: GOLD });
      }
    } else if (kind === 'chrys') {
      this.shell(r, 160 * size, sp, () => ({ rgb: [255, 225, 170], to: colour, hot: 0.1, life: rand(1.5, 1.9), drag: 0.952, grav: 70, w: 1.6, shed: 14, shedRgb: [255, 210, 150] }));
    } else if (kind === 'glitter') {
      light = [235, 235, 255];
      this.shell(r, 150 * size, sp * 0.95, () => ({ rgb: [235, 240, 255], hot: 0.05, life: rand(1.6, 2.1), drag: 0.95, grav: 60, w: 1.7, strobe: true }));
    } else if (kind === 'dahlia') {
      this.shell(r, 70 * size, sp * 1.05, () => ({ rgb: colour, to: colour2, hot: 0.07, life: rand(1.6, 2), drag: 0.955, grav: 75, w: 2.6 }));
    } else { // peony, often with a pistil core of another colour
      this.shell(r, 190 * size, sp, () => ({ rgb: colour, to: colour2, hot: 0.07, life: rand(1.3, 1.7), drag: 0.95, grav: 80, w: 2 }));
      if (Math.random() < 0.55) {
        const core = pick(COLOURS);
        this.shell(r, 60 * size, sp * 0.45, () => ({ rgb: core, hot: 0.08, life: rand(1, 1.3), drag: 0.95, grav: 80, w: 1.8 }));
      }
    }
    // the burst light: a short white-hot flash, the garden lit in the star colour, a smoke cloud
    this.flashes.push({ x: r.x, y: r.y, a: 1, R: 70 * size + 40, rgb: light });
    this.glowRgb = light.map((c) => c / 255);
    this.glowA = Math.min(1, 0.55 + size * 0.35);
    for (let i = 0; i < 7; i++) {
      this.smoke.push({ x: r.x + rand(-60, 60) * size, y: r.y + rand(-50, 50) * size, r: rand(40, 80) * size, a: 0.09, vx: rand(-5, 5), rgb: light, lit: 1 });
    }
    const dist = rand(0.05, 0.25); // the sound arrives a moment after the light
    this.sound.play('boom', Math.min(1.2, size), dist);
    if (kind === 'glitter' || kind === 'chrys' || kind === 'willow') this.sound.play('crackle', 1, dist + 0.6);
  }

  schedule(dt) {
    const s = this.show;
    if (!s) return;
    s.t += dt;
    s.next -= dt;
    const finale = s.kind === 'midnight' && s.t > s.duration - 12;
    if (s.next <= 0) {
      if (finale) {
        for (let i = 0; i < 3; i++) this.launch({ size: rand(1, 1.3) });
        s.next = rand(0.3, 0.55);
      } else if (s.kind === 'midnight' && s.t < 1) {
        // the stroke of midnight: a matched salvo across the sky, a golden willow in the middle
        const c = pick(COLOURS);
        for (let i = 0; i < 5; i++) {
          this.launch({ x: this.w * (0.15 + i * 0.175), peak: this.h * (i === 2 ? 0.14 : 0.22), kind: i === 2 ? 'willow' : 'peony', colour: c, size: i === 2 ? 1.3 : 1.05 });
        }
        s.next = 1.6;
      } else {
        const many = Math.random() < 0.4 ? 2 : 1;
        for (let i = 0; i < many; i++) this.launch();
        s.next = rand(0.5, 1.2);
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
      this.draw(dt);
    } else if (this.show) {
      this.show.t += dt;
      if (this.show.t >= this.show.duration) { this.show = null; this.ctx.clearRect(0, 0, this.w, this.h); }
    }
    this.glowA = Math.max(0, this.glowA - dt * 1.6);
    if (!this.active && this.glowA <= 0 && this.smoke.length === 0) {
      this.ctx.clearRect(0, 0, this.w, this.h);
      this.tctx.clearRect(0, 0, this.w, this.h);
      this.running = false;
      return;
    }
    requestAnimationFrame(this.frame);
  }

  step(dt) {
    const drift = (this.wind - 0.6) * 14;
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.px = r.x; r.py = r.y;
      r.vy += 380 * dt;
      r.x += (r.vx + drift) * dt + rand(-0.4, 0.4);
      r.y += r.vy * dt;
      // the fuse sputters a few dim sparks as the shell climbs
      if (Math.random() < 0.7) {
        this.spark({ x: r.x, y: r.y, px: r.x, py: r.y, vx: rand(-25, 25), vy: rand(10, 50), age: 0, rgb: [255, 140, 60], hot: 0, life: rand(0.25, 0.45), drag: 0.9, grav: 120, w: 0.8, dim: 0.45 });
      }
      if (r.vy >= -15) { this.burst(r); this.rockets.splice(i, 1); }
    }
    const sparks = this.sparks;
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.px = p.x; p.py = p.y;
      const d = p.drag ** (dt * 60);
      p.vx *= d; p.vy = p.vy * d + p.grav * dt;
      p.x += (p.vx + drift) * dt;
      p.y += p.vy * dt;
      p.age += dt;
      if (p.shed && Math.random() < p.shed * dt) {
        // glitter left hanging behind the star
        this.spark({ x: p.x, y: p.y, px: p.x, py: p.y, vx: rand(-8, 8), vy: rand(0, 15), age: 0, rgb: p.shedRgb, hot: 0, life: rand(0.5, 1.1), drag: 0.9, grav: 25, w: 1.1, twinkle: true });
      }
      if (p.age >= p.life) { sparks[i] = sparks[sparks.length - 1]; sparks.pop(); }
    }
    for (let i = this.smoke.length - 1; i >= 0; i--) {
      const m = this.smoke[i];
      m.x += (m.vx + drift * 1.5) * dt;
      m.y -= 3 * dt;
      m.r += 7 * dt;
      m.a -= 0.012 * dt;
      m.lit = Math.max(0, m.lit - dt * 2.5);
      if (m.a <= 0) this.smoke.splice(i, 1);
    }
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      this.flashes[i].a -= dt * 9;
      if (this.flashes[i].a <= 0) this.flashes.splice(i, 1);
    }
  }

  /** A star's colour and brightness for its age: white-hot, its colour, then a dull ember. */
  starLook(p) {
    const t = p.age / p.life;
    let rgb = p.rgb;
    if (p.to && t > 0.45) rgb = mix(p.rgb, p.to, Math.min(1, (t - 0.45) / 0.15));
    if (t < p.hot) rgb = mix([255, 255, 255], rgb, t / p.hot);
    if (t > 0.72) rgb = mix(rgb, EMBER, (t - 0.72) / 0.28);
    let a = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
    a *= 0.85 + Math.random() * 0.15; // burning stars flicker slightly
    if (p.strobe && t > 0.35) a *= Math.random() < 0.35 ? 1.4 : 0.08;
    if (p.twinkle) a *= Math.random() < 0.5 ? 1 : 0.25;
    if (p.dim) a *= p.dim;
    return [rgb, Math.max(0, Math.min(1, a))];
  }

  draw(dt) {
    const { ctx, tctx, w, h } = this;
    // long exposure: fade the old streaks a little, then draw this frame's motion on top
    tctx.globalCompositeOperation = 'destination-out';
    tctx.fillStyle = `rgba(0,0,0,${1 - Math.exp(-dt * 7)})`;
    tctx.fillRect(0, 0, w, h);
    tctx.globalCompositeOperation = 'lighter';
    tctx.lineCap = 'round';
    for (const r of this.rockets) {
      tctx.strokeStyle = 'rgba(255, 190, 120, 0.4)';
      tctx.lineWidth = 1.3;
      tctx.beginPath(); tctx.moveTo(r.px, r.py); tctx.lineTo(r.x, r.y); tctx.stroke();
    }
    for (const p of this.sparks) {
      const [rgb, a] = this.starLook(p);
      if (a <= 0.01) continue;
      tctx.strokeStyle = `rgba(${rgb[0] | 0},${rgb[1] | 0},${rgb[2] | 0},${a * 0.7})`;
      tctx.lineWidth = p.w * (p.age < 0.08 ? 1.5 : 1);
      tctx.beginPath(); tctx.moveTo(p.px, p.py); tctx.lineTo(p.x + 0.01, p.y); tctx.stroke();
    }

    ctx.clearRect(0, 0, w, h);
    // smoke, briefly lit from inside by its burst
    for (const m of this.smoke) {
      const c = mix([150, 140, 170], m.rgb, m.lit * 0.7);
      const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.r);
      g.addColorStop(0, `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${m.a + m.lit * 0.08})`);
      g.addColorStop(1, `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(m.x - m.r, m.y - m.r, m.r * 2, m.r * 2);
    }
    ctx.globalCompositeOperation = 'lighter';
    // bloom: the streaks blurred by scaling down and back up
    const { bloomA, bloomB, bctxA, bctxB } = this;
    bctxA.clearRect(0, 0, bloomA.width, bloomA.height);
    bctxA.drawImage(this.trail, 0, 0, bloomA.width, bloomA.height);
    bctxB.clearRect(0, 0, bloomB.width, bloomB.height);
    bctxB.drawImage(bloomA, 0, 0, bloomB.width, bloomB.height);
    ctx.imageSmoothingEnabled = true;
    ctx.globalAlpha = 0.9;
    ctx.drawImage(bloomB, 0, 0, w, h);
    ctx.globalAlpha = 0.75;
    ctx.drawImage(bloomA, 0, 0, w, h);
    ctx.globalAlpha = 1;
    ctx.drawImage(this.trail, 0, 0, w, h);
    for (const f of this.flashes) {
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.R);
      g.addColorStop(0, `rgba(255,255,255,${0.9 * f.a})`);
      g.addColorStop(0.25, `rgba(${f.rgb[0]},${f.rgb[1]},${f.rgb[2]},${0.35 * f.a})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(f.x - f.R, f.y - f.R, f.R * 2, f.R * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  /** With reduced motion: a calm, still picture of a few bursts instead of flashing rockets. */
  stillFrame() {
    const { ctx, w, h } = this;
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    [[0.25, 0.22, GOLD, 1], [0.56, 0.15, [255, 90, 170], 1.2], [0.8, 0.25, [80, 150, 255], 0.9]].forEach(([fx, fy, c, sz]) => {
      const x = fx * w, y = fy * h, R = 110 * sz * this.scale;
      for (let i = 0; i < 90; i++) {
        const z = rand(-1, 1), a = rand(0, TAU), q = Math.sqrt(1 - z * z) * R;
        const ex = x + Math.cos(a) * q, ey = y + Math.sin(a) * q + q * 0.25; // streaks droop under gravity
        const g = ctx.createLinearGradient(x + Math.cos(a) * q * 0.4, y + Math.sin(a) * q * 0.4, ex, ey);
        g.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},0)`);
        g.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0.75)`);
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * q * 0.4, y + Math.sin(a) * q * 0.4);
        ctx.quadraticCurveTo(x + Math.cos(a) * q * 0.85, y + Math.sin(a) * q * 0.85, ex, ey);
        ctx.stroke();
      }
    });
    ctx.globalCompositeOperation = 'source-over';
  }
}
