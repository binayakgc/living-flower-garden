/**
 * Scenery: sky, sun & moon, stars, clouds, layered hills, meadow ground and
 * the time-of-day lighting pass. Everything is drawn procedurally.
 */
import { TAU, rgb } from '../utils/math.js';
import { rng, hash1 } from '../utils/random.js';
import { HORIZON, WORLD_W, wrapDelta } from './world.js';

const r = rng(4242);

/* ---------- static, pre-generated scenery data ---------- */
const stars = Array.from({ length: 170 }, () => ({ x: r(), y: Math.pow(r(), 1.4), s: 0.4 + r() * 1.3, ph: r() * TAU, sp: 0.6 + r() * 2 }));
const cloudDefs = Array.from({ length: 9 }, (_, i) => ({ seed: 100 + i, x: r() * 2600, y: r(), sc: 0.5 + r() * 0.8, sp: 3 + r() * 9 }));
const patches = Array.from({ length: 80 }, () => {
  const y = 445 + Math.pow(r(), 0.7) * 560;
  const d = (y - HORIZON) / 570;
  return { x: r() * WORLD_W, y, rx: (60 + r() * 150) * (0.4 + d), light: r() < 0.5 };
});
const SPECK_COLS = ['#f7b6c8', '#fff6ea', '#ffd35a', '#b9a0e6', '#ef7f9c', '#ffb36b', '#e9475f', '#ffe9a8'];
// distant wildflower patches: clusters of colour dots that thin out towards the horizon
const specks = [];
for (let p = 0; p < 420; p++) {
  const cx = r() * WORLD_W, cy = HORIZON + 3 + Math.pow(r(), 1.5) * 300;
  const col = SPECK_COLS[Math.floor(r() * SPECK_COLS.length)];
  const n = 16 + Math.floor(r() * 26), spread = 30 + r() * 70;
  for (let i = 0; i < n; i++) {
    specks.push({ x: cx + (r() - 0.5) * spread * 2, y: Math.max(HORIZON + 2, cy + (r() - 0.5) * spread * 0.35), c: r() < 0.8 ? col : SPECK_COLS[Math.floor(r() * SPECK_COLS.length)], s: 0.9 + r() * 1.5 });
  }
}

const specksByCol = new Map();
for (const s of specks) {
  if (!specksByCol.has(s.c)) specksByCol.set(s.c, []);
  specksByCol.get(s.c).push(s);
}

const HILLS = [
  { par: 0.06, zf: 0.05, base: 412, a1: 72, f1: 0.0016, a2: 22, f2: 0.0045, a3: 6, f3: 0.013, p: 0.7, key: 'mountain', haze: 0.55, ridge: true },
  { par: 0.12, zf: 0.1, base: 404, a1: 40, f1: 0.0021, a2: 18, f2: 0.0057, a3: 6, f3: 0.017, p: 1.3, key: 'hillFar', haze: 0.35 },
  { par: 0.25, zf: 0.2, base: 418, a1: 24, f1: 0.0033, a2: 10, f2: 0.0081, a3: 4, f3: 0.021, p: 4.1, key: 'hillMid', haze: 0.18, trees: true },
  { par: 0.45, zf: 0.35, base: 428, a1: 12, f1: 0.0047, a2: 6, f2: 0.011, a3: 2, f3: 0.03, p: 2.2, key: 'hillNear', haze: 0.05, trees: true, sparse: true },
];
const hillY = (x, L) => L.ridge
  // distant mountains: sharp ridges from folded sines
  ? L.base - Math.pow(1 - Math.abs(Math.sin(x * L.f1 + L.p)), 1.6) * L.a1 - (1 - Math.abs(Math.sin(x * L.f2 + L.p * 2.3))) * L.a2 - Math.sin(x * L.f3 + 1.7) * L.a3
  : L.base - (Math.sin(x * L.f1 + L.p) * L.a1 + Math.sin(x * L.f2 + L.p * 2.3) * L.a2 + Math.sin(x * L.f3 + 1.7) * L.a3) - L.a1 * 0.6;

/* ---------- cloud sprites, recoloured on demand (cached by quantised colour) ---------- */
const cloudCache = new Map();
function cloudSprite(seed, col) {
  const q = col.map((c) => Math.round(c / 12) * 12);
  const key = seed + ':' + q.join(',');
  let c = cloudCache.get(key);
  if (c) return c;
  if (cloudCache.size > 120) cloudCache.clear();
  c = document.createElement('canvas');
  c.width = 480;
  c.height = 200;
  const x = c.getContext('2d');
  const cr = rng(seed);
  const n = 7 + Math.floor(cr() * 5);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const cx = 80 + u * 320 + (cr() - 0.5) * 30;
    const rad = 34 + Math.sin(Math.PI * u) * 42 + cr() * 18;
    const cy = 128 - Math.sin(Math.PI * u) * 30 + (cr() - 0.5) * 14;
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
    g.addColorStop(0, rgb(q, 0.9));
    g.addColorStop(0.55, rgb(q, 0.5));
    g.addColorStop(1, rgb(q, 0));
    x.fillStyle = g;
    x.fillRect(0, 0, 480, 200);
  }
  cloudCache.set(key, c);
  return c;
}

/* ---------- state shared between passes ---------- */
const light = { sunX: 0, sunY: 0, hy: 0 };
let farHill = [];

export function getLight() {
  return light;
}

/** Horizon in screen space for the current view. */
const horizonY = (v) => v.sy(HORIZON);

export function drawSky(ctx, v) {
  const { vw, vh, env, t } = v;
  const hy = horizonY(v);
  light.hy = hy;
  const skyBottom = Math.max(hy, vh * 0.3);
  const g = ctx.createLinearGradient(0, 0, 0, skyBottom);
  g.addColorStop(0, rgb(env.skyTop));
  g.addColorStop(0.55, rgb(env.skyMid));
  g.addColorStop(1, rgb(env.skyLow));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, vw, vh);

  // stars
  if (env.stars > 0.01) {
    ctx.fillStyle = '#fff';
    for (const s of stars) {
      const y = s.y * skyBottom * 0.92;
      const a = env.stars * (0.45 + 0.55 * Math.sin(t * s.sp + s.ph) ** 2) * (1 - y / skyBottom);
      if (a < 0.03) continue;
      ctx.globalAlpha = a;
      ctx.fillRect(s.x * vw - v.mx * 6, y, s.s, s.s);
    }
    ctx.globalAlpha = 1;
  }

  // sun position follows the horizon so it sets *behind* the hills
  const sunX = env.sunX * vw - v.mx * 14;
  const sunY = hy * (0.12 + env.sunY * 0.82) - v.my * 8;
  light.sunX = sunX;
  light.sunY = sunY;
  if (env.glowAlpha > 0.01) {
    const gr = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, Math.max(vw, vh) * 0.6);
    gr.addColorStop(0, rgb(env.sunGlow, 0.85 * env.glowAlpha));
    gr.addColorStop(0.1, rgb(env.sunGlow, 0.45 * env.glowAlpha));
    gr.addColorStop(0.4, rgb(env.sunGlow, 0.14 * env.glowAlpha));
    gr.addColorStop(1, rgb(env.sunGlow, 0));
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, vw, vh);
  }
  // warm band of light along the horizon
  if (env.glowAlpha > 0.01) {
    const band = ctx.createLinearGradient(0, hy - vh * 0.22, 0, hy + 4);
    band.addColorStop(0, rgb(env.sunGlow, 0));
    band.addColorStop(1, rgb(env.sunGlow, 0.55 * env.glowAlpha));
    ctx.fillStyle = band;
    ctx.fillRect(0, hy - vh * 0.22, vw, vh * 0.22 + 4);
  }
  if (env.rays > 0.01 && env.sunAlpha > 0.05) {
    ctx.save();
    ctx.translate(sunX, sunY);
    ctx.rotate(t * 0.012);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 12; i++) {
      ctx.rotate(TAU / 12);
      ctx.fillStyle = rgb(env.sunCore, (0.035 + 0.02 * Math.sin(t * 0.3 + i * 1.7)) * env.rays);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(vh * 1.4, -vh * (0.05 + 0.04 * ((i * 7) % 3)));
      ctx.lineTo(vh * 1.4, vh * (0.05 + 0.04 * ((i * 5) % 3)));
      ctx.fill();
    }
    ctx.restore();
  }
  if (env.sunAlpha > 0.01) {
    ctx.fillStyle = rgb(env.sunCore, env.sunAlpha);
    ctx.beginPath();
    ctx.arc(sunX, sunY, env.sunSize * (vh / 900 + 0.4), 0, TAU);
    ctx.fill();
  }

  // moon
  if (env.moonAlpha > 0.01) {
    const mx = vw * 0.76 - v.mx * 10, my = Math.min(vh * 0.16, hy * 0.35);
    const mr = 22 * (vh / 900 + 0.4);
    const mg = ctx.createRadialGradient(mx, my, mr * 0.8, mx, my, mr * 7);
    mg.addColorStop(0, `rgba(210,220,255,${0.32 * env.moonAlpha})`);
    mg.addColorStop(1, 'rgba(210,220,255,0)');
    ctx.fillStyle = mg;
    ctx.fillRect(mx - mr * 7, my - mr * 7, mr * 14, mr * 14);
    ctx.fillStyle = `rgba(250,248,235,${env.moonAlpha})`;
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, TAU);
    ctx.fill();
    ctx.fillStyle = `rgba(200,200,190,${0.35 * env.moonAlpha})`;
    for (const [dx, dy, rr] of [[-0.3, -0.2, 0.22], [0.25, 0.15, 0.16], [0.05, 0.45, 0.12], [0.35, -0.35, 0.1]]) {
      ctx.beginPath();
      ctx.arc(mx + dx * mr, my + dy * mr, rr * mr, 0, TAU);
      ctx.fill();
    }
  }

  // clouds drift slowly; they live in screen space with a touch of parallax
  const span = vw + 1000;
  const cs = (vh / 1000) * (1 + (v.cam.z - 1) * 0.06);
  for (const c of cloudDefs) {
    const x = ((((c.x + t * c.sp - v.cam.x * v.s * 0.05) % span) + span) % span) - 500;
    const y = hy * (0.1 + c.y * 0.62);
    if (y > hy) continue;
    ctx.globalAlpha = env.cloudAlpha * (0.75 + c.sc * 0.2);
    const w = 480 * c.sc * cs * 1.4, h = 200 * c.sc * cs * 1.4;
    ctx.drawImage(cloudSprite(c.seed, env.cloud), x, y - h * 0.6, w, h);
  }
  ctx.globalAlpha = 1;
}

export function drawHills(ctx, v) {
  const { vw, vh, cam, s, env } = v;
  for (let li = 0; li < HILLS.length; li++) {
    const L = HILLS[li];
    const kL = s * (1 + (cam.z - 1) * L.zf);
    const off = cam.x * L.par;
    // anchored to the meadow's horizon so hills always meet the ground, at any zoom
    const hy = v.sy(HORIZON);
    const toY = (wy) => hy + (wy - HORIZON) * kL;
    const pts = [];
    ctx.beginPath();
    ctx.moveTo(0, vh);
    let minY = vh;
    for (let sx = 0; sx <= vw + 12; sx += 12) {
      const wx = (sx - cam.ax * vw) / kL + off;
      const sy = toY(hillY(wx, L));
      pts.push(sx, sy);
      if (sy < minY) minY = sy;
      ctx.lineTo(sx, sy);
    }
    ctx.lineTo(vw, vh);
    ctx.closePath();
    if (li === 0) farHill = pts;
    const col = env[L.key];
    const g = ctx.createLinearGradient(0, minY, 0, toY(HORIZON + 10));
    g.addColorStop(0, rgb(col));
    g.addColorStop(1, rgb(col.map((c, i) => c + (env.skyLow[i] - c) * L.haze)));
    ctx.fillStyle = g;
    ctx.fill();

    if (L.trees) {
      const wxMin = (0 - cam.ax * vw) / kL + off, wxMax = (vw - cam.ax * vw) / kL + off;
      const i0 = Math.floor(wxMin / 120) - 1, i1 = Math.ceil(wxMax / 120) + 1;
      const tc = rgb(col.map((c) => c * 0.72));
      const th = rgb(col.map((c) => Math.min(255, c * 0.9)));
      for (let i = i0; i <= i1; i++) {
        if (hash1(i + li * 31) > (L.sparse ? 0.22 : 0.62)) continue;
        const wx = i * 120 + hash1(i + 77) * 70;
        const sx = (wx - off) * kL + cam.ax * vw;
        const by = toY(hillY(wx, L) + 3);
        const rr = (7 + hash1(i + 13) * 9) * kL;
        ctx.fillStyle = tc;
        ctx.fillRect(sx - rr * 0.1, by - rr * 0.6, rr * 0.2, rr * 0.8);
        ctx.beginPath();
        ctx.arc(sx, by - rr * 1.2, rr, 0, TAU);
        ctx.arc(sx - rr * 0.6, by - rr * 0.8, rr * 0.7, 0, TAU);
        ctx.arc(sx + rr * 0.6, by - rr * 0.85, rr * 0.75, 0, TAU);
        ctx.fill();
        ctx.fillStyle = th;
        ctx.beginPath();
        ctx.arc(sx - rr * 0.25, by - rr * 1.45, rr * 0.45, 0, TAU);
        ctx.fill();
      }
    }
  }
}

export function drawGround(ctx, v) {
  const { vw, vh, env } = v;
  const hy = horizonY(v);
  if (hy >= vh) return;
  const g = ctx.createLinearGradient(0, hy, 0, Math.max(hy + 1, v.sy(1000)));
  g.addColorStop(0, rgb(env.groundFar));
  g.addColorStop(0.18, rgb(env.groundMid));
  g.addColorStop(1, rgb(env.groundNear));
  ctx.fillStyle = g;
  ctx.fillRect(0, Math.max(0, hy - 1), vw, vh - hy + 1);
  // atmospheric haze where the meadow meets the hills
  const hz = ctx.createLinearGradient(0, hy - 30 * v.K, 0, hy + 60 * v.K);
  hz.addColorStop(0, rgb(env.skyLow, 0));
  hz.addColorStop(0.4, rgb(env.skyLow, 0.35));
  hz.addColorStop(1, rgb(env.skyLow, 0));
  ctx.fillStyle = hz;
  ctx.fillRect(0, hy - 30 * v.K, vw, 90 * v.K);
}

/** World-space ground details: light/dark patches and distant wildflower specks. */
export function drawGroundDetail(ctx, v) {
  for (const p of patches) {
    const dx = wrapDelta(p.x - v.cx);
    if (Math.abs(dx) > v.halfW + p.rx) continue;
    if (p.y < v.topY - 50 || p.y > v.botY + 50) continue;
    ctx.save();
    ctx.translate(v.cx + dx, p.y);
    ctx.scale(1, 0.22);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.rx);
    g.addColorStop(0, p.light ? 'rgba(200,230,140,.2)' : 'rgba(30,70,25,.16)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-p.rx, -p.rx, p.rx * 2, p.rx * 2);
    ctx.restore();
  }
  // one path per colour keeps thousands of dots cheap
  for (const [col, list] of specksByCol) {
    ctx.fillStyle = col;
    ctx.beginPath();
    for (const s of list) {
      if (s.y < v.topY || s.y > v.botY) continue;
      const dx = wrapDelta(s.x - v.cx);
      if (Math.abs(dx) > v.halfW) continue;
      const d = (s.y - HORIZON) / 120;
      const sz = s.s * (0.45 + d * 0.8);
      const x = v.cx + dx;
      // a plus-shaped dot reads as a tiny round flower and is far cheaper than arc()
      if (sz < 1.6) ctx.rect(x, s.y - sz, sz, sz);
      else {
        const q = sz * 0.3;
        ctx.rect(x - q, s.y - sz, sz * 0.6 + q * 0, sz);
        ctx.rect(x - sz * 0.5, s.y - sz * 0.8, sz, sz * 0.6);
      }
    }
    ctx.fill();
  }
}

/** Multiply the landscape (not the sky) with the time-of-day tint. */
export function applyTint(ctx, v) {
  const t = v.env.tint;
  if (t[0] > 250 && t[1] > 250 && t[2] > 250) return;
  const { vw, vh } = v;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, vh);
  for (let i = 0; i < farHill.length; i += 2) ctx.lineTo(farHill[i], farHill[i + 1]);
  ctx.lineTo(vw, vh);
  ctx.closePath();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = rgb(t);
  ctx.fill();
  ctx.restore();
}

/** Final soft light: warm wash from the sun, gentle vignette at the bottom. */
export function drawLight(ctx, v) {
  const { vw, vh, env } = v;
  if (env.washAlpha > 0.005) {
    const g = ctx.createRadialGradient(light.sunX, light.sunY, 0, light.sunX, light.sunY, Math.max(vw, vh) * 1.1);
    g.addColorStop(0, rgb(env.wash, env.washAlpha * 1.6));
    g.addColorStop(1, rgb(env.wash, 0));
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, vw, vh);
    ctx.restore();
  }
  const b = ctx.createLinearGradient(0, vh * 0.72, 0, vh);
  b.addColorStop(0, 'rgba(10,30,15,0)');
  b.addColorStop(1, 'rgba(10,30,15,.16)');
  ctx.fillStyle = b;
  ctx.fillRect(0, vh * 0.72, vw, vh * 0.28);
}
