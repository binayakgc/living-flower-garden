/**
 * The large cherry tree that frames the top-left of the garden, plus the
 * screen-space petals it sheds and the soft out-of-focus light ("bokeh")
 * in the foreground.
 *
 * The tree is grown once by recursive branching into an offscreen canvas
 * (rebuilt only on resize), then drawn as a single image each frame with a
 * gentle sway, so it costs almost nothing per frame. Tinted variants for the
 * time of day are cached by quantised colour.
 */
import { TAU, rgb } from '../utils/math.js';
import { rng } from '../utils/random.js';

const PINKS = [
  [246, 150, 186], [238, 122, 168], [250, 176, 204], [230, 104, 156], [252, 196, 216], [242, 138, 178],
];

/**
 * Grow the branch structure (in tree units, trunk base at 0,0) without drawing,
 * so the image can be sized to fit before anything is painted.
 */
function growTree() {
  const r = rng(90210);
  const limbs = [];
  const tips = [];
  const limb = (x, y, ang, len, w0, w1, bend) => {
    const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
    limbs.push({ x, y, ex, ey, ang, len, w0, w1, bend });
    return [ex, ey];
  };
  const branch = (x, y, ang, len, w, depth) => {
    const [ex, ey] = limb(x, y, ang, len, w, w * 0.68, (r() - 0.5) * 0.25);
    if (depth === 0 || len < 16) {
      tips.push([ex, ey, len]);
      return;
    }
    if (depth <= 3) tips.push([(x + ex) / 2, (y + ey) / 2, len * 0.8]);
    const n = depth > 3 ? 2 : 2 + (r() < 0.45 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const spread = 0.24 + r() * 0.32;
      const a = ang + (n === 2 ? (i === 0 ? -spread : spread) : (i - 1) * spread) + (r() - 0.5) * 0.2;
      // limbs droop as they reach outwards, keeping the crown wide and low
      branch(ex, ey, a + Math.cos(a) * 0.2, len * (0.7 + r() * 0.12), w * 0.66, depth - 1);
    }
  };
  const [tx, ty] = limb(0, 0, -Math.PI / 2 + 0.16, 92, 30, 22, -0.1);
  branch(tx, ty, -Math.PI / 2 - 1.12, 128, 18, 5);
  branch(tx, ty, -Math.PI / 2 + 1.08, 178, 20, 6);
  branch(tx, ty, -Math.PI / 2 + 0.36, 96, 14, 5);
  return { limbs, tips };
}

function paintLimbs(ctx, limbs, S) {
  for (const L of limbs) {
    const { x, y, ex, ey, ang, len } = L;
    const w0 = L.w0, w1 = L.w1;
    const mx = (x + ex) / 2 + Math.cos(ang + Math.PI / 2) * len * L.bend;
    const my = (y + ey) / 2 + Math.sin(ang + Math.PI / 2) * len * L.bend;
    const nx = Math.cos(ang + Math.PI / 2), ny = Math.sin(ang + Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(x + nx * w0, y + ny * w0);
    ctx.quadraticCurveTo(mx + nx * (w0 + w1) * 0.5, my + ny * (w0 + w1) * 0.5, ex + nx * w1, ey + ny * w1);
    ctx.lineTo(ex - nx * w1, ey - ny * w1);
    ctx.quadraticCurveTo(mx - nx * (w0 + w1) * 0.5, my - ny * (w0 + w1) * 0.5, x - nx * w0, y - ny * w0);
    ctx.closePath();
    ctx.fill();
  }
}

function blossoms(ctx, tips, lightX) {
  const S = 1;
  const r = rng(5150);
  // three passes: shaded underside, main mass, sunlit highlights
  const passes = [
    { k: 1.15, dy: 10, light: -0.18, alpha: 0.9 },
    { k: 1, dy: 0, light: 0, alpha: 0.92 },
    { k: 0.55, dy: -6, light: 0.22, alpha: 0.8 },
  ];
  for (const p of passes) {
    for (const [x, y, len] of tips) {
      const n = 5 + Math.floor(len / (9 * S));
      for (let i = 0; i < n; i++) {
        const a = r() * TAU, d = Math.sqrt(r()) * (26 * S + len * 0.35);
        const cx = x + Math.cos(a) * d * 1.25, cy = y + Math.sin(a) * d * 0.8 + p.dy * S;
        const rad = (11 + r() * 16) * S * p.k;
        const base = PINKS[Math.floor(r() * PINKS.length)];
        const side = (cx - lightX) / (700 * S); // negative = away from the sun
        const l = p.light + side * 0.08;
        const col = base.map((c) => Math.max(0, Math.min(255, c + (l > 0 ? (255 - c) * l : c * l))));
        const g = ctx.createRadialGradient(cx - rad * 0.3, cy - rad * 0.3, 0, cx, cy, rad);
        g.addColorStop(0, rgb(col, p.alpha));
        g.addColorStop(0.82, rgb(col, p.alpha * 0.95));
        g.addColorStop(1, rgb(col, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, TAU);
        ctx.fill();
      }
    }
  }
  // individual flowers sparkling on the surface
  for (const [x, y, len] of tips) {
    const n = 3 + Math.floor(len / (16 * S));
    for (let i = 0; i < n; i++) {
      const cx = x + (r() - 0.5) * (50 * S + len * 0.6);
      const cy = y + (r() - 0.6) * 34 * S;
      const pr = (2.2 + r() * 2.4) * S;
      ctx.fillStyle = r() < 0.5 ? 'rgba(255,240,245,.95)' : 'rgba(255,214,228,.95)';
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * TAU;
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * pr, cy + Math.sin(a) * pr, pr * 0.9, pr * 0.62, a, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = '#e0607e';
      ctx.beginPath();
      ctx.arc(cx, cy, pr * 0.4, 0, TAU);
      ctx.fill();
    }
  }
}

export class HeroTree {
  constructor() {
    this.sprite = null;
    this.key = '';
    this.tinted = new Map();
    this.petals = [];
    this.bokeh = [];
    const r = rng(31337);
    for (let i = 0; i < 26; i++) this.petals.push({ x: r(), y: r(), r: r(), ph: r() * TAU, sp: 0.5 + r() * 0.8, s: 0.7 + r() * 0.8 });
    for (let i = 0; i < 12; i++) this.bokeh.push({ x: r(), y: 0.72 + r() * 0.28, rad: 0.5 + r() * 0.9, ph: r() * TAU, warm: r() < 0.7 });
  }

  /** (Re)build the tree image for this screen size, sized to fit the crown. */
  build(vw, vh, dpr) {
    const key = `${vw}x${vh}@${dpr}`;
    if (this.key === key) return;
    this.key = key;
    this.tinted.clear();
    const S = (vh / 1000) * (vw < 700 ? Math.min(0.66, vw / 900) : 0.94);
    const { limbs, tips } = this.geo || (this.geo = growTree());
    let x0 = 0, x1 = 0, y0 = 0;
    for (const [x, y, len] of tips) {
      const pad = 40 + len * 0.6;
      x0 = Math.min(x0, x - pad);
      x1 = Math.max(x1, x + pad);
      y0 = Math.min(y0, y - pad);
    }
    const W = Math.ceil((x1 - x0) * S), H = Math.ceil((-y0 + 10) * S);
    const c = this.sprite || document.createElement('canvas');
    c.width = Math.ceil(W * dpr);
    c.height = Math.ceil(H * dpr);
    const ctx = c.getContext('2d');
    ctx.setTransform(dpr * S, 0, 0, dpr * S, -x0 * S * dpr, (H - 2) * dpr);
    ctx.clearRect(x0, y0, x1 - x0, -y0 + 10);
    const bark = ctx.createLinearGradient(-60, 0, 60, 0);
    bark.addColorStop(0, '#4a2e22');
    bark.addColorStop(0.6, '#6e4632');
    bark.addColorStop(1, '#8c5e40');
    ctx.fillStyle = bark;
    paintLimbs(ctx, limbs, S);
    blossoms(ctx, tips, x1 * 0.8);
    this.sprite = c;
    this.W = W;
    this.H = H;
    this.S = S;
    this.bx = -x0 * S;
  }

  tintedSprite(tint) {
    if (tint[0] > 250 && tint[1] > 250 && tint[2] > 250) return this.sprite;
    const q = tint.map((v) => Math.round(v / 10) * 10);
    const k = q.join(',');
    let c = this.tinted.get(k);
    if (c) return c;
    if (this.tinted.size > 24) this.tinted.clear();
    c = document.createElement('canvas');
    c.width = this.sprite.width;
    c.height = this.sprite.height;
    const x = c.getContext('2d');
    x.drawImage(this.sprite, 0, 0);
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = rgb(q);
    x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'destination-in';
    x.drawImage(this.sprite, 0, 0);
    this.tinted.set(k, c);
    return c;
  }

  /** Base of the trunk sits on the horizon at the left edge of the view. */
  draw(ctx, v, hy, focusAmt) {
    this.build(v.vw, v.vh, v.dpr);
    const fade = 1 - Math.min(1, focusAmt) * 0.9;
    if (fade < 0.02) return;
    const baseX = Math.min(v.vw * 0.13, 220) - v.mx * 8;
    const baseY = hy + 8 * this.S;
    const sway = Math.sin(v.t * 0.45) * 0.006 + Math.sin(v.t * 1.1) * 0.002;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(baseX, baseY);
    ctx.rotate(sway);
    ctx.drawImage(this.tintedSprite(v.env.tint), -this.bx, -this.H, this.W, this.H);
    ctx.restore();
    this.top = baseY - this.H;
    this.baseX = baseX;
  }

  /** Petals shed by the tree drift down and across the whole screen. */
  drawPetals(ctx, v, dt, focusAmt) {
    if (!this.sprite) return;
    const { vw, vh, env, t } = v;
    const amt = Math.min(1, env.petals) * (1 - focusAmt * 0.6) * (1 - env.stars * 0.45);
    if (amt < 0.05) return;
    const S = this.S;
    for (const p of this.petals) {
      p.y += dt * p.sp * 0.06;
      p.x += dt * (0.025 + Math.sin(t * 0.7 + p.ph) * 0.02);
      if (p.y > 1.05 || p.x > 1.05) {
        // respawn inside the canopy
        p.y = Math.max(0, (this.top || 0) / vh) + Math.random() * 0.18;
        p.x = Math.random() * Math.min(0.42, (this.W * 0.75) / vw);
      }
      const x = p.x * vw, y = p.y * vh;
      const s = (5 + p.s * 5) * S * 1.6;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * p.sp + p.ph);
      ctx.scale(1, 0.5 + 0.5 * Math.sin(t * 2.2 * p.sp + p.ph));
      ctx.globalAlpha = 0.85 * amt;
      ctx.fillStyle = p.r < 0.5 ? '#f7a8c2' : '#fbc4d6';
      ctx.beginPath();
      ctx.ellipse(0, 0, s, s * 0.6, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
  }

  /** Soft, out-of-focus light in the foreground, warm by day and cool at night. */
  drawBokeh(ctx, v) {
    const { vw, vh, env, t } = v;
    const day = 1 - env.stars;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const b of this.bokeh) {
      const x = (b.x * vw + Math.sin(t * 0.15 + b.ph) * 20) % vw;
      const y = b.y * vh + Math.cos(t * 0.2 + b.ph) * 8;
      const rad = b.rad * vh * 0.035;
      const col = b.warm ? [255, 226, 170] : [255, 214, 232];
      const a = (0.07 + 0.035 * Math.sin(t * 0.6 + b.ph)) * (0.4 + 0.6 * day);
      const g = ctx.createRadialGradient(x, y, rad * 0.55, x, y, rad);
      g.addColorStop(0, rgb(col, a));
      g.addColorStop(0.85, rgb(col, a * 0.8));
      g.addColorStop(1, rgb(col, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    ctx.restore();
  }
}
