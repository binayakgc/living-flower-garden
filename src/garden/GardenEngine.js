/**
 * GardenEngine — owns the canvas, the render loop, the camera and all input.
 *
 * React talks to it through a tiny API (enter, focusType, unfocus, bloomFocused,
 * setEnvironment, setReducedMotion) and hears back through callbacks
 * (onFocus, onUnfocus). It renders the whole garden into one canvas for
 * performance, plus a second canvas holding only the focused flower in full
 * detail above the softly blurred garden.
 */
import { TAU, clamp, damp } from '../utils/math.js';
import { Camera } from '../animations/camera.js';
import { dance } from '../animations/dancing.js';
import { setProgress, startBloom, updateBloom, interactiveBloom } from '../animations/blooming.js';
import { Butterflies } from '../animations/butterflies.js';
import { Particles, hueGlow } from './particles.js';
import { buildGarden, buildGrass, wrapDelta, wind, HORIZON, GROUND_BOTTOM } from './world.js';
import { drawSky, drawHills, drawGround, drawGroundDetail, applyTint, drawLight, getLight } from './scene.js';
import { blendEnv } from '../data/environments.js';
// The garden is framed like the design reference: horizon about a quarter of the
// way down, so the meadow fills most of the screen.
const GARDEN_Z = 1.3;
import { HeroTree } from './heroTree.js';
import { spriteFor, releaseSprites, GRASS_COLS, grassBucket } from './sprites.js';

const FOCUS_DESKTOP_MIN = 900;

export class GardenEngine {
  constructor(canvas, focusCanvas, { onFocus, onUnfocus, tooltipEl } = {}) {
    this.canvas = canvas;
    this.fcanvas = focusCanvas;
    this.ctx = canvas.getContext('2d');
    this.fctx = focusCanvas.getContext('2d');
    this.cb = { onFocus, onUnfocus };
    this.tooltip = tooltipEl;

    this.flowers = buildGarden();
    this.grass = buildGrass();
    for (const g of this.grass) g.b = grassBucket(g);
    // back-to-front by depth (grass interleaved with flowers). Within thin depth
    // bands blades are grouped by colour so they can be batched into one path.
    const band = (o) => Math.floor(o.y / 5);
    this.drawables = [...this.grass, ...this.flowers].sort((a, b) => band(a) - band(b) || a.kind - b.kind || (a.b ?? 0) - (b.b ?? 0) || a.y - b.y);
    for (const f of this.flowers) if (!f.late) setProgress(f, f.type === 'cherry' ? 0.42 : 0.3);

    this.cam = new Camera();
    this.butterflies = new Butterflies();
    this.tree = new HeroTree();
    this.butterflies.setFlowers(this.flowers);
    this.particles = new Particles();

    this.mode = 'intro';
    this.focused = null;
    this.lastFocused = null;
    this.focusAmt = 0;
    this.gardenX = 900;
    this.panVel = 0;
    this.keys = { left: false, right: false };
    this.pointer = { x: -1e4, y: -1e4, inside: false, type: 'mouse', down: false, dragging: false, sx: 0, sy: 0, lx: 0, lt: 0, vel: 0 };
    this.hovered = null;
    this.t = 0;
    this.last = 0;
    this.lastInteract = 0;
    this.reduced = false;
    this.nextLife = 6;
    this.mx = 0;
    this.my = 0;

    this.env = null;
    this.envTarget = null;
    this.envRate = 0.6;

    this.resize = this.resize.bind(this);
    this.frame = this.frame.bind(this);
    this.bindInput();
    this.resize();
    window.addEventListener('resize', this.resize);
    if (import.meta.env?.DEV) window.__bloom = this; // dev-only handle for testing
    const tgt = this.cameraTarget();
    Object.assign(this.cam, tgt);
  }

  /* ---------------------------------------------------------------- public */

  start() {
    this.running = true;
    this.raf = requestAnimationFrame(this.frame);
  }

  destroy() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.resize);
    this.unbindInput();
  }

  setEnvironment(env, immediate = false, rate = 0.6) {
    this.envTarget = env;
    this.envRate = rate;
    if (immediate || !this.env) this.env = { ...env };
  }

  setReducedMotion(v) {
    this.reduced = !!v;
  }

  /** Leave the welcome screen: the camera descends and the garden blooms. */
  enter() {
    if (this.mode !== 'intro') return;
    this.mode = 'garden';
    this.cam.fly(this.reduced ? 0.8 : 3.4, this.t);
    this.lastInteract = this.t;
    const view = this.viewCx();
    for (const f of this.flowers) {
      if (f.late) continue;
      const dist = Math.abs(wrapDelta(f.x - view));
      startBloom(f, this.t, { delay: this.reduced ? 0 : 0.4 + Math.random() * 2.6 + Math.min(dist, 2000) / 900 });
    }
  }

  /** Visit the nearest garden flower of a species (used by collection cards). */
  focusType(type) {
    if (this.mode === 'intro') return;
    const cx = this.viewCx();
    let best = null, bs = Infinity;
    for (const f of this.flowers) {
      if (f.type !== type) continue;
      const score = Math.abs(wrapDelta(f.x - cx)) + (f.y < 520 && type !== 'cherry' ? 500 : 0) + (f.y > 930 ? 200 : 0) + (f.bloomP < 0.9 ? 400 : 0);
      if (score < bs) { bs = score; best = f; }
    }
    if (best) this.focusFlower(best);
  }

  focusFlower(f) {
    if (this.mode === 'intro') return;
    const switching = this.mode === 'focus';
    this.mode = 'focus';
    this.focused = f;
    this.lastFocused = f;
    this.panVel = 0;
    this.cam.fly(this.reduced ? 0.5 : switching ? 1.6 : 2.0, this.t);
    interactiveBloom(f, this.t + (this.reduced ? 0 : 0.6));
    this.butterflies.attract(f);
    this.setHover(null);
    this.cb.onFocus?.(f.type);
  }

  unfocus() {
    if (this.mode !== 'focus') return;
    const f = this.focused;
    this.gardenX = f.xe + f.hx;
    this.mode = 'garden';
    this.focused = null;
    this.cam.fly(this.reduced ? 0.5 : 1.7, this.t);
    this.lastInteract = this.t;
    this.cb.onUnfocus?.();
  }

  /** Gentle bloom of the focused flower (e.g. when a surprise message appears). */
  bloomFocused() {
    if (this.focused) interactiveBloom(this.focused, this.t);
  }

  /* --------------------------------------------------------------- layout */

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vw = window.innerWidth, vh = window.innerHeight;
    this.dpr = dpr;
    this.vw = vw;
    this.vh = vh;
    for (const c of [this.canvas, this.fcanvas]) {
      c.width = Math.round(vw * dpr);
      c.height = Math.round(vh * dpr);
    }
    // narrow screens see less of the world but at a comfortable size
    this.s = Math.min(vh / 1000, vw / 520);
  }

  get K() {
    return this.s * this.cam.z;
  }

  viewCx() {
    return this.cam.x + (0.5 - this.cam.ax) * this.vw / (this.s * this.cam.z);
  }

  xEff(x) {
    const cx = this.viewCx();
    return cx + wrapDelta(x - cx);
  }

  gardenCamY(z = 1) {
    return GROUND_BOTTOM - (this.vh * 0.5) / (this.s * z);
  }

  focusZoom(f) {
    const R = f.sp.headR * f.sc;
    // on desktop the card shows the flower large, so the garden view zooms more gently
    const desired = Math.min(this.vw, this.vh) * (this.vw >= FOCUS_DESKTOP_MIN ? 0.1 : 0.15);
    // desktop keeps the garden recognisable behind the card; phones zoom in closer
    return clamp(desired / (R * this.s), 1.7, this.vw >= FOCUS_DESKTOP_MIN ? 2.6 : 7);
  }

  cameraTarget() {
    if (this.mode === 'focus' && this.focused) {
      const f = this.focused;
      const desk = this.vw >= FOCUS_DESKTOP_MIN;
      return { x: this.xEff(f.x) + f.hx, y: f.y + f.hy, z: this.focusZoom(f), ax: desk ? 0.31 : 0.5, ay: desk ? 0.52 : 0.3 };
    }
    if (this.mode === 'intro') {
      return { x: this.gardenX + Math.sin(this.t * 0.08) * 30, y: this.gardenCamY(GARDEN_Z) - 260, z: GARDEN_Z * 0.92, ax: 0.5, ay: 0.5 };
    }
    return { x: this.gardenX, y: this.gardenCamY(GARDEN_Z), z: GARDEN_Z, ax: 0.5, ay: 0.5 };
  }

  /* ----------------------------------------------------------------- input */

  bindInput() {
    const c = this.canvas;
    this.h = {
      down: (e) => this.onDown(e),
      move: (e) => this.onMove(e),
      up: (e) => this.onUp(e),
      leave: () => { this.pointer.inside = false; this.setHover(null); },
      wheel: (e) => this.onWheel(e),
      key: (e) => this.onKey(e, true),
      keyup: (e) => this.onKey(e, false),
    };
    c.addEventListener('pointerdown', this.h.down);
    window.addEventListener('pointermove', this.h.move);
    window.addEventListener('pointerup', this.h.up);
    c.addEventListener('pointerleave', this.h.leave);
    c.addEventListener('wheel', this.h.wheel, { passive: false });
    window.addEventListener('keydown', this.h.key);
    window.addEventListener('keyup', this.h.keyup);
  }

  unbindInput() {
    const c = this.canvas;
    c.removeEventListener('pointerdown', this.h.down);
    window.removeEventListener('pointermove', this.h.move);
    window.removeEventListener('pointerup', this.h.up);
    c.removeEventListener('pointerleave', this.h.leave);
    c.removeEventListener('wheel', this.h.wheel);
    window.removeEventListener('keydown', this.h.key);
    window.removeEventListener('keyup', this.h.keyup);
  }

  onDown(e) {
    const p = this.pointer;
    p.down = true;
    p.dragging = false;
    p.sx = p.lx = e.clientX;
    p.sy = e.clientY;
    p.lt = performance.now();
    p.vel = 0;
    p.type = e.pointerType;
    this.panVel = 0;
    this.lastInteract = this.t;
  }

  onMove(e) {
    const p = this.pointer;
    p.x = e.clientX;
    p.y = e.clientY;
    p.type = e.pointerType;
    p.inside = e.target === this.canvas;
    this.mx = e.clientX / this.vw - 0.5;
    this.my = e.clientY / this.vh - 0.5;
    if (!p.down) return;
    if (!p.dragging && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) > 7) {
      p.dragging = true;
      this.canvas.classList.add('is-dragging');
    }
    if (p.dragging && this.mode === 'garden') {
      const dx = e.clientX - p.lx;
      const now = performance.now();
      const dts = Math.max(1, now - p.lt) / 1000;
      this.cam.cancelFlight();
      this.gardenX -= dx / this.K;
      p.vel = p.vel * 0.6 + (-dx / this.K / dts) * 0.4;
      p.lt = now;
      this.lastInteract = this.t;
    }
    p.lx = e.clientX;
  }

  onUp(e) {
    const p = this.pointer;
    if (!p.down) return;
    p.down = false;
    this.canvas.classList.remove('is-dragging');
    if (p.dragging) {
      if (this.mode === 'garden') this.panVel = clamp(p.vel, -2500, 2500);
      p.dragging = false;
      return;
    }
    if (e.target === this.canvas) this.click(e.clientX, e.clientY);
  }

  onWheel(e) {
    if (this.mode !== 'garden') return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : 1;
    const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * unit;
    this.panVel = clamp(this.panVel + (d * 1.4) / this.s, -2600, 2600);
    this.lastInteract = this.t;
  }

  onKey(e, down) {
    if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
    if (e.key === 'ArrowLeft') this.keys.left = down;
    else if (e.key === 'ArrowRight') this.keys.right = down;
    else return;
    if (this.mode === 'garden') e.preventDefault();
    this.lastInteract = this.t;
  }

  pick(px, py) {
    let best = null;
    for (const f of this.flowers) {
      if (!f.onscreen || f.grow <= 0.05) continue;
      const rr = Math.max(f.ssr * 1.2, this.pointer.type === 'touch' ? 26 : 18);
      const dx = px - f.ssx, dy = py - f.ssy;
      if (dx * dx + dy * dy < rr * rr && (!best || f.y > best.y)) best = f;
    }
    return best;
  }

  click(px, py) {
    if (this.mode === 'intro') return;
    const f = this.pick(px, py);
    if (this.mode === 'garden') {
      if (f) this.focusFlower(f);
      else this.burstAt(px, py);
      return;
    }
    if (f && f !== this.focused) this.focusFlower(f);
    else if (f === this.focused) { this.bloomFocused(); this.burstAt(px, py); }
    else this.unfocus();
  }

  burstAt(px, py) {
    const wx = (px - this.cam.ax * this.vw) / this.K + this.cam.x;
    const wy = (py - this.cam.ay * this.vh) / this.K + this.cam.y;
    this.particles.burst(wx, wy, clamp(1 / this.cam.z, 0.4, 1.2));
  }

  setHover(f) {
    if (f === this.hovered) return;
    this.hovered = f;
    this.canvas.classList.toggle('is-hovering', !!f);
    if (this.tooltip) {
      this.tooltip.classList.toggle('show', !!f);
      if (f) this.tooltip.dataset.type = f.type;
      this.tooltip.textContent = f ? `${f.type === 'cherry' ? 'Cherry Blossom' : f.type[0].toUpperCase() + f.type.slice(1)} · visit` : '';
    }
  }

  /* --------------------------------------------------------------- update */

  update(dt) {
    const t = this.t;
    // environment blends towards its target (gradual time-of-day transitions)
    if (this.envTarget) this.env = blendEnv(this.env, this.envTarget, 1 - Math.exp(-dt * this.envRate));

    if (this.mode === 'garden') {
      if (!this.pointer.dragging) {
        this.gardenX += this.panVel * dt;
        this.panVel *= Math.exp(-2.6 * dt);
      }
      const kv = (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0);
      if (kv) this.panVel = damp(this.panVel, kv * 520, 5, dt);
      if (!this.reduced && t - this.lastInteract > 12) this.gardenX += 6 * dt; // gentle wander when idle
    }
    const lambda = this.mode === 'focus' ? 3.2 : 7;
    this.cam.update(this.cameraTarget(), dt, t, lambda);
    this.focusAmt = damp(this.focusAmt, this.mode === 'focus' ? 1 : 0, 2.6, dt);
    if (this.mode !== 'focus' && this.focusAmt < 0.01) this.lastFocused = null;

    for (const f of this.flowers) {
      updateBloom(f, t);
      if (f.glow > 0) f.glow = Math.max(0, f.glow - dt * 0.35);
    }

    // the garden keeps living: late bloomers sprout, others re-bloom now and then
    if (this.mode !== 'intro') {
      this.nextLife -= dt;
      if (this.nextLife < 0) {
        this.nextLife = 5 + Math.random() * 6;
        const visible = this.flowers.filter((f) => f.onscreen && f !== this.focused && !f.bloom);
        const late = visible.filter((f) => f.late && f.bloomP === 0);
        if (late.length) {
          const f = late[Math.floor(Math.random() * late.length)];
          startBloom(f, t, { from: 0 });
          f.late = false;
        } else {
          const open = visible.filter((f) => f.type !== 'cherry' && f.bloomP >= 1);
          if (open.length) {
            const f = open[Math.floor(Math.random() * open.length)];
            startBloom(f, t, { to: 0.55, dur: 1.4, then: { to: 1 } });
          }
        }
      }
    }
  }

  /* --------------------------------------------------------------- render */

  view() {
    const { vw, vh, dpr, s, cam } = this;
    const K = s * cam.z;
    const v = {
      vw, vh, dpr, s, K, cam, t: this.t, env: this.env, mx: this.mx, my: this.my,
      sx: (wx) => (wx - cam.x) * K + cam.ax * vw,
      sy: (wy) => (wy - cam.y) * K + cam.ay * vh,
    };
    v.cx = this.viewCx();
    v.halfW = vw / K / 2;
    v.topY = cam.y - (cam.ay * vh) / K;
    v.botY = v.topY + vh / K;
    return v;
  }

  worldTransform(ctx, v) {
    const { dpr, K, cam, vw, vh } = v;
    ctx.setTransform(dpr * K, 0, 0, dpr * K, dpr * (cam.ax * vw - cam.x * K), dpr * (cam.ay * vh - cam.y * K));
  }

  render(dt) {
    const ctx = this.ctx;
    const v = this.view();
    // While a flower is in focus and the camera has settled, the garden behind it
    // is blurred, so it only needs redrawing on every other frame. The focused
    // flower itself keeps animating at full rate on the focus canvas.
    const settled = this.mode === 'focus' && !this.cam.tween && this.focusAmt > 0.98 && this.lastDanceEnv;
    if (settled && (this.skipFrame = !this.skipFrame)) {
      const f = this.focused;
      if (f) dance(f, this.t, dt, wind(this.t, f.xe), this.lastDanceEnv);
      this.renderFocus(v);
      return;
    }
    const { dpr } = v;
    const env = v.env;
    const t = this.t;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    // dev-only per-stage timings: set window.__bloom.prof = {} in the console
    const prof = this.prof;
    let pt = prof ? performance.now() : 0;
    const mark = prof ? (k) => { const n = performance.now(); prof[k] = (prof[k] || 0) + n - pt; pt = n; } : () => {};
    drawSky(ctx, v);
    mark('sky');
    this.butterflies.drawBirds(ctx, v, env);
    drawHills(ctx, v);
    mark('hills');
    this.tree.draw(ctx, v, v.sy(HORIZON), this.focusAmt);
    mark('tree');
    drawGround(ctx, v);
    mark('ground');

    this.worldTransform(ctx, v);
    drawGroundDetail(ctx, v);

    // light direction for sunflowers (world x of the sun)
    const L = getLight();
    const sunWorldX = (L.sunX - this.cam.ax * this.vw) / v.K + this.cam.x;
    const danceEnv = { sunX: sunWorldX, motion: this.reduced ? 0.4 : 1 };
    this.lastDanceEnv = danceEnv;
    const p = this.pointer;
    const pw = this.mode === 'garden' && p.inside && p.type === 'mouse' && !p.dragging
      ? { x: (p.x - this.cam.ax * this.vw) / v.K + this.cam.x, y: (p.y - this.cam.ay * this.vh) / v.K + this.cam.y }
      : null;
    const shadowA = 0.16 * (1 - env.stars * 0.5);
    const sDir = env.shadowDir, sLen = env.shadowLen;

    // Grass blades are batched into one path per colour bucket; runs are only
    // broken by flowers, which keeps depth order correct and draw calls low.
    let bucket = -1;
    const flush = () => { if (bucket >= 0) ctx.fill(); bucket = -1; };
    const pxBase = v.s * Math.min(Math.max(this.cam.z, 1), 1.6) * dpr;
    let sprites = 0;

    mark('detail');
    // Ground shadows for every visible flower in one path (long and angled in the evening).
    ctx.fillStyle = `rgba(25,55,25,${shadowA})`;
    ctx.beginPath();
    for (const f of this.flowers) {
      if (f.grow <= 0 || f.sc < 0.62 || f.y < v.topY) continue;
      const dx = wrapDelta(f.x - v.cx);
      const sh = f.sp.shadow * f.sc * Math.max(0.3, f.grow);
      if (Math.abs(dx) > v.halfW + sh * 3) continue;
      const x = v.cx + dx + sDir * sLen * sh * 0.55, rx = sh * (1 + sLen * 0.45);
      ctx.moveTo(x + rx, f.y + 1);
      ctx.ellipse(x, f.y + 1, rx, sh * 0.26, 0, 0, TAU);
    }
    ctx.fill();

    for (const d of this.drawables) {
      if (d.y < v.topY - 5) continue;
      const dx = wrapDelta(d.x - v.cx);
      if (d.kind === 0) {
        if (Math.abs(dx) > v.halfW + 30 || d.y - d.h > v.botY) continue;
        const x = v.cx + dx;
        let bend = (wind(t, x) * 0.35 + Math.sin(t * 2.3 + d.ph) * 0.06) * d.h * danceEnv.motion;
        if (pw) {
          const ddx = x - pw.x, ddy = d.y - d.h * 0.5 - pw.y, dd = ddx * ddx + ddy * ddy;
          if (dd < 4900) bend += Math.sign(ddx) * (1 - Math.sqrt(dd) / 70) * d.h * 0.8;
        }
        if (d.b !== bucket) {
          flush();
          bucket = d.b;
          ctx.fillStyle = GRASS_COLS[d.b];
          ctx.beginPath();
        }
        ctx.moveTo(x - d.w, d.y);
        ctx.quadraticCurveTo(x + bend * 0.3, d.y - d.h * 0.55, x + bend, d.y - d.h);
        ctx.quadraticCurveTo(x + bend * 0.3 + d.w * 0.4, d.y - d.h * 0.55, x + d.w, d.y);
        continue;
      }
      const f = d;
      const ext = (f.sp.headR * 2 + 60) * f.sc;
      if (Math.abs(dx) > v.halfW + ext || f.y - (f.h + f.sp.headR * 2) * f.sc > v.botY || f.grow <= 0) {
        f.onscreen = false;
        continue;
      }
      flush();
      const x = v.cx + dx;
      f.xe = x;
      let leanT = 0;
      if (pw) {
        const ddx = x - pw.x, ddy = f.y - f.h * f.sc * 0.7 - pw.y, dist = Math.hypot(ddx, ddy);
        if (dist < 110) leanT = Math.sign(ddx || 1) * (1 - dist / 110);
      }
      f.lean = damp(f.lean, leanT, 5, dt);
      dance(f, t, dt, wind(t, x), danceEnv);
      f.dew = env.dew;

      ctx.save();
      ctx.translate(x, f.y);
      ctx.scale(f.sc, f.sc);
      ctx.globalAlpha = 0.6 + 0.4 * clamp((f.y - HORIZON) / 150, 0, 1);
      if ((f === this.hovered || f.glow > 0) && f.hr) {
        const gx = f.hx / f.sc, gy = f.hy / f.sc, gr = f.sp.headR * 2;
        const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
        const a = Math.max(f === this.hovered ? 0.5 : 0, f.glow * 0.7);
        g.addColorStop(0, `rgba(255,250,220,${a})`);
        g.addColorStop(1, 'rgba(255,250,220,0)');
        ctx.fillStyle = g;
        ctx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
      }
      // cached sprite, swayed with a skew so the whole plant bends from its base
      // the nearest row is rendered at low resolution and stretched, which reads
      // as a camera's shallow depth of field (works in every browser, unlike ctx.filter)
      const soft = f.y > 962 && this.mode !== 'focus' ? 0.38 : 1;
      const spr = spriteFor(f, Math.round(f.sc * pxBase * soft * 20) / 20);
      const k = -f.bend / f.h;
      ctx.transform(1, 0, k, 1, 0, 0);
      ctx.drawImage(spr.c, spr.x0, -spr.top, spr.w, spr.top + spr.bottom);
      ctx.restore();
      sprites++;
      const hd = spr.hd;
      f.hx = (hd.x + k * hd.y) * f.sc;
      f.hy = hd.y * f.sc;
      f.hr = hd.r * f.sc;
      f.onscreen = true;
      f.ssx = v.sx(x + f.hx);
      f.ssy = v.sy(f.y + f.hy);
      f.ssr = f.hr * v.K;
    }
    flush();
    mark('world');
    if (this.t - (this.lastSweep || 0) > 5) { this.lastSweep = this.t; releaseSprites(this.flowers, 240); }

    this.butterflies.draw(ctx, v);
    this.particles.draw(ctx, v, env, t);

    mark('bugs+particles');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    applyTint(ctx, v);
    mark('tint');
    this.tree.drawPetals(ctx, v, dt, this.focusAmt);

    // luminous layer: flowers glowing softly at night, fireflies, pollen, dew
    this.worldTransform(ctx, v);
    if (env.flowerGlow > 0.03) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const f of this.flowers) {
        if (!f.onscreen || f.open < 0.5) continue;
        const hue = Array.isArray(f.col) ? f.col[0] : f.col?.p?.[0] ?? 270;
        const rr = f.hr * (f.type === 'cherry' ? 1.3 : 2.4);
        ctx.globalAlpha = env.flowerGlow * (0.22 + 0.1 * Math.sin(t * 1.3 + f.phase)) * f.open;
        ctx.drawImage(hueGlow(hue), f.xe + f.hx - rr, f.y + f.hy - rr, rr * 2, rr * 2);
      }
      ctx.restore();
    }
    this.particles.drawGlow(ctx, v, env, t);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawLight(ctx, v);
    this.tree.drawBokeh(ctx, v);
    mark('glow+light');

    this.renderFocus(v);

    // hover detection (mouse only, garden view)
    if (this.mode === 'garden' && p.inside && p.type === 'mouse' && !p.down) {
      const h = this.pick(p.x, p.y);
      this.setHover(h);
      if (h && this.tooltip) this.tooltip.style.transform = `translate(${p.x}px, ${p.y - 18}px) translate(-50%, -100%)`;
    } else if (this.hovered) this.setHover(null);
  }

  renderFocus(v) {
    const fctx = this.fctx;
    const { dpr } = v;
    fctx.setTransform(1, 0, 0, 1, 0, 0);
    fctx.clearRect(0, 0, this.fcanvas.width, this.fcanvas.height);
    const f = this.focused || this.lastFocused;
    const a = this.focusAmt;
    if (!f || a < 0.01 || !f.onscreen) return;
    const hx = v.sx(f.xe + f.hx), hy = v.sy(f.y + f.hy);
    const R = f.hr * v.K;

    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fctx.globalAlpha = a;
    const aura = fctx.createRadialGradient(hx, hy, 0, hx, hy, R * 3);
    const night = v.env.stars;
    aura.addColorStop(0, night > 0.5 ? 'rgba(220,225,255,.45)' : 'rgba(255,248,225,.55)');
    aura.addColorStop(1, 'rgba(255,240,220,0)');
    fctx.fillStyle = aura;
    fctx.fillRect(hx - R * 3, hy - R * 3, R * 6, R * 6);

    this.worldTransform(fctx, v);
    const grow = 1 + 0.12 * a;
    const ox = f.xe + f.hx, oy = f.y + f.hy;
    fctx.translate(ox, oy);
    fctx.scale(grow, grow);
    fctx.translate(-ox, -oy);
    fctx.translate(f.xe, f.y);
    fctx.scale(f.sc, f.sc);
    // a softer, warmer version of the scene tint so the flower sits in the same light
    f.sp.draw(fctx, f, this.t, true);
    if (night > 0.3) {
      fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fctx.globalCompositeOperation = 'source-atop';
      fctx.fillStyle = `rgba(40,50,110,${0.28 * night})`;
      fctx.fillRect(0, 0, v.vw, v.vh);
      fctx.globalCompositeOperation = 'source-over';
    }
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.particles.drawFocus(fctx, hx, hy, R * grow * 1.15, a, this.t);
    fctx.globalAlpha = 1;
  }

  frame(ts) {
    if (!this.running) return;
    const now = ts / 1000;
    const dt = this.last ? Math.min(0.05, now - this.last) : 0.016;
    this.last = now;
    this.t += dt;
    if (this.env) {
      this.update(dt);
      const v = this.view();
      this.butterflies.update(dt, v, this.env, this.t);
      this.particles.update(dt, v, this.flowers, this.env, this.t);
      this.render(dt);
    }
    this.raf = requestAnimationFrame(this.frame);
  }
}
