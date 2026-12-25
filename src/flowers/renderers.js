/**
 * Procedural flower renderers.
 *
 * Every species is drawn entirely with Canvas 2D paths — no images. Each
 * renderer receives a flower instance `f` whose animation state is updated
 * every frame by the blooming and dancing modules:
 *
 *   f.grow    0..1  stem growth
 *   f.leaf    0..1  leaf unfolding
 *   f.open    0..1  petals opening (0 = tight bud, 1 = full bloom)
 *   f.bend    world units of horizontal stem-tip displacement (breeze)
 *   f.tilt    extra head rotation (radians)
 *   f.flutter small petal oscillation amount
 *   f.turn    -1..1 head facing (sunflowers turning to the light)
 *
 * The context is already translated to the base of the stem and scaled, so
 * renderers work in local units with "up" being negative y. Each returns the
 * head position and radius in those local units (used for picking + camera).
 */
import { TAU, PI, lerp, clamp01, smoothstep, easeOutCubic, hsl } from '../utils/math.js';
import { pick } from '../utils/random.js';

const STEM = '#4e8a3a';
const STEM_D = '#3d7230';
const LEAF = '#5d9c45';
const LEAF_L = '#7bb65b';
const LEAF_D = '#407a32';
const VEIN = 'rgba(225,245,205,.5)';

/* ------------------------------------------------------------------ helpers */

export const curve = (h, b) => [0, 0, b * 0.15, -h * 0.55, b, -h];

export function at(c, u) {
  const a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, d = u * u;
  return { x: a * c[0] + b * c[2] + d * c[4], y: a * c[1] + b * c[3] + d * c[5] };
}
export function tangent(c, u) {
  const dx = 2 * (1 - u) * (c[2] - c[0]) + 2 * u * (c[4] - c[2]);
  const dy = 2 * (1 - u) * (c[3] - c[1]) + 2 * u * (c[5] - c[3]);
  return Math.atan2(dy, dx);
}
function stroke(ctx, c, w, col) {
  ctx.beginPath();
  ctx.moveTo(c[0], c[1]);
  ctx.quadraticCurveTo(c[2], c[3], c[4], c[5]);
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.stroke();
}
/** Angle that unfolds from "pressed against the stem" (straight up) to `ang`. */
const unfold = (ang, k) => lerp(-PI / 2, ang, k);

function leaf(ctx, x, y, len, wid, ang, col, vein) {
  if (len < 0.5) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(len * 0.25, -wid, len * 0.7, -wid * 0.9, len, 0);
  ctx.bezierCurveTo(len * 0.7, wid * 0.9, len * 0.25, wid, 0, 0);
  ctx.fillStyle = col;
  ctx.fill();
  if (vein) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.5, -wid * 0.08, len * 0.95, 0);
    ctx.strokeStyle = vein;
    ctx.lineWidth = Math.max(0.5, wid * 0.08);
    ctx.stroke();
  }
  ctx.restore();
}

function heartLeaf(ctx, x, y, len, wid, ang) {
  if (len < 0.5) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.strokeStyle = STEM;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(len * 0.22, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(len * 0.2, 0);
  ctx.bezierCurveTo(len * 0.18, -wid * 1.15, len * 0.85, -wid * 0.75, len, 0);
  ctx.bezierCurveTo(len * 0.85, wid * 0.75, len * 0.18, wid * 1.15, len * 0.2, 0);
  ctx.fillStyle = LEAF;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(len * 0.2, 0);
  ctx.lineTo(len * 0.95, 0);
  for (let i = 1; i < 4; i++) {
    const px = len * (0.2 + i * 0.18);
    ctx.moveTo(px, 0);
    ctx.lineTo(px + len * 0.12, -wid * 0.45);
    ctx.moveTo(px, 0);
    ctx.lineTo(px + len * 0.12, wid * 0.45);
  }
  ctx.strokeStyle = VEIN;
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.restore();
}

function blade(ctx, side, len, w, bend, k = 1) {
  if (k <= 0.01) return;
  ctx.save();
  ctx.rotate(side * 0.22 * k + bend);
  const L = len * (0.3 + 0.7 * k);
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, 0);
  ctx.quadraticCurveTo(side * L * 0.15 - w * 0.6, -L * 0.55, side * L * 0.32 * k, -L);
  ctx.quadraticCurveTo(side * L * 0.12 + w * 0.6, -L * 0.5, w * 0.5, 0);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 0, 0, -L);
  g.addColorStop(0, LEAF_D);
  g.addColorStop(1, LEAF_L);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
}

function feather(ctx, x, y, len, ang) {
  if (len < 1) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.strokeStyle = '#5f9a47';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(len, 0);
  for (let i = 1; i < 5; i++) {
    const px = (len * i) / 5;
    const s = len * 0.22;
    ctx.moveTo(px, 0);
    ctx.lineTo(px + s, -s);
    ctx.moveTo(px, 0);
    ctx.lineTo(px + s, s);
  }
  ctx.stroke();
  ctx.restore();
}

function dew(ctx, x, y, r) {
  ctx.fillStyle = 'rgba(255,255,255,.5)';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.95)';
  ctx.beginPath();
  ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.35, 0, TAU);
  ctx.fill();
}

/** A closed bud: teardrop of petal colour hugged by green sepals. */
function bud(ctx, w, h, col, alpha) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.bezierCurveTo(-w, -h * 0.2, -w * 0.6, -h * 0.8, 0, -h);
  ctx.bezierCurveTo(w * 0.6, -h * 0.8, w, -h * 0.2, 0, 2);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.fillStyle = LEAF_D;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(0, 3);
    ctx.quadraticCurveTo(s * w * 1.05, -h * 0.15, s * w * 0.35, -h * 0.55);
    ctx.quadraticCurveTo(s * w * 0.4, -h * 0.15, 0, 3);
    ctx.fill();
  }
  ctx.restore();
}

function petalPointed(ctx, w, len) {
  ctx.beginPath();
  ctx.moveTo(-w, 0);
  ctx.quadraticCurveTo(-w * 0.9, -len * 0.6, 0, -len);
  ctx.quadraticCurveTo(w * 0.9, -len * 0.6, w, 0);
  ctx.closePath();
}

const headFrame = (ctx, c, extra = 0) => {
  const tp = at(c, 1);
  ctx.translate(tp.x, tp.y);
  ctx.rotate(tangent(c, 1) + PI / 2 + extra);
  return tp;
};

/* ------------------------------------------------------------------ species */

export const SPECIES = {};

/* ROSE — layered spiral petals, thorny stem, serrated leaves. Slow sway. */
SPECIES.rose = {
  hRange: [100, 135], headR: 18, flex: 0.7, shadow: 14, bloomDur: 4.8, width: 70, fit: 1.2,
  make(f, r) {
    f.col = pick(r, [[350, 72, 58], [345, 62, 70], [352, 70, 47], [12, 78, 72], [330, 52, 78], [40, 35, 94], [356, 78, 52]]);
  },
  draw(ctx, f, t, detail) {
    const h = f.h * f.grow, c = curve(h, f.bend), wob = Math.sin(t * 2 + f.phase) * 0.07 * f.flutter;
    const a = at(c, 0.36), b = at(c, 0.58), k = f.leaf;
    leaf(ctx, a.x, a.y, 20 * k, 7.5 * k, unfold(-0.55, k) + wob, LEAF, VEIN);
    leaf(ctx, a.x, a.y, 14 * k, 5.5 * k, unfold(-1.15, k) + wob, LEAF_D);
    leaf(ctx, b.x, b.y, 20 * k, 7.5 * k, unfold(-(PI - 0.5), k) - wob, LEAF, VEIN);
    stroke(ctx, c, 2.8, STEM);
    if (detail) {
      ctx.fillStyle = STEM_D;
      [0.2, 0.47, 0.72].forEach((u, i) => {
        const p = at(c, u), s = i % 2 ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - 2);
        ctx.lineTo(p.x + s * 4, p.y - 3.5);
        ctx.lineTo(p.x, p.y + 1);
        ctx.fill();
      });
    }
    ctx.save();
    const tp = headFrame(ctx, c, f.tilt);
    const R = 18, [H, S, L] = f.col, o = f.open;
    bud(ctx, 7, 18, hsl(H, S, L - 6), 1 - smoothstep(0.25, 0.6, o));
    if (o > 0.15) {
      const sc = 0.35 + 0.65 * easeOutCubic(o);
      ctx.scale(sc, sc * 0.9);
      ctx.fillStyle = LEAF_D;
      for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.rotate((i / 5) * TAU + 0.3);
        ctx.beginPath();
        ctx.ellipse(0, R * 0.82, 2.2, R * 0.38, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha *= smoothstep(0.15, 0.4, o);
      ctx.fillStyle = hsl(H, S, L - 14);
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.78, 0, TAU);
      ctx.fill();
      const rings = [[6, 0.52, 0.6, 0.46, 0, 0.45], [5, 0.34, 0.48, 0.38, -7, 0.25], [4, 0.18, 0.36, 0.3, -13, 0]];
      for (let ri = 0; ri < rings.length; ri++) {
        const g = rings[ri];
        const vis = smoothstep(g[5], g[5] + 0.35, o);
        if (vis <= 0) continue;
        for (let i = 0; i < g[0]; i++) {
          const ang = (i / g[0]) * TAU + ri * 0.55 + Math.sin(t * 1.3 + i + f.phase) * 0.035 * f.flutter;
          ctx.save();
          ctx.rotate(ang);
          ctx.translate(0, -R * g[1] * vis);
          ctx.beginPath();
          ctx.ellipse(0, 0, R * g[2], R * g[3], 0, 0, TAU);
          ctx.fillStyle = hsl(H, S, L + g[4]);
          ctx.fill();
          ctx.lineWidth = 0.7;
          ctx.strokeStyle = hsl(H, S, L - 20, 0.35);
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(0, -R * g[3] * 0.25, R * g[2] * 0.75, R * g[3] * 0.55, 0, PI * 1.1, PI * 1.9);
          ctx.strokeStyle = hsl(H, S, Math.min(97, L + 16), 0.7);
          ctx.lineWidth = 0.9;
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.beginPath();
      for (let a2 = 0; a2 < TAU * 2.3; a2 += 0.25) {
        const rr = 0.6 + a2 * 0.95;
        const x = Math.cos(a2 + t * 0.2) * rr, y = Math.sin(a2 + t * 0.2) * rr;
        a2 === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.strokeStyle = hsl(H, S, L - 24, 0.75);
      ctx.lineWidth = 1.1;
      ctx.stroke();
      if (detail && f.dew > 0.05) {
        ctx.globalAlpha *= f.dew;
        dew(ctx, R * 0.35, -R * 0.45, 1.4);
        dew(ctx, -R * 0.5, R * 0.1, 1);
      }
    }
    ctx.restore();
    return { x: tp.x, y: tp.y, r: R };
  },
};

/* SUNFLOWER — tall, heart leaves, two rings of pointed petals, seed spiral. Turns to the sun. */
SPECIES.sunflower = {
  hRange: [220, 280], headR: 32, flex: 0.4, shadow: 20, bloomDur: 6.5, width: 110, fit: 1.15, pollen: true,
  make(f, r) {
    f.col = [pick(r, [44, 40, 48, 36]), 92, 55 + r() * 6];
    f.data.n = 20 + Math.floor(r() * 5);
  },
  draw(ctx, f, t, detail) {
    const h = f.h * f.grow, c = curve(h, f.bend), wob = Math.sin(t * 1.6 + f.phase) * 0.06 * f.flutter, k = f.leaf;
    [[0.28, 1], [0.5, -1], [0.7, 1]].forEach(([u, sd], i) => {
      const p = at(c, u);
      heartLeaf(ctx, p.x, p.y, (40 - i * 6) * k, (17 - i * 2) * k, sd > 0 ? unfold(-0.35, k) + wob : unfold(-(PI - 0.35), k) - wob);
    });
    stroke(ctx, c, 4.6, STEM);
    ctx.save();
    const tp = headFrame(ctx, c, f.tilt + 0.08 + f.turn * 0.12);
    const R = 32, [H, S, L] = f.col, n = f.data.n, o = f.open;
    // facing: squash horizontally when turned towards the sun
    ctx.translate(f.turn * R * 0.12, 0);
    ctx.scale(1 - Math.abs(f.turn) * 0.22, 0.94);
    const sc = 0.4 + 0.6 * easeOutCubic(o);
    ctx.scale(sc, sc);
    ctx.fillStyle = LEAF_D;
    for (let i = 0; i < n; i++) {
      ctx.save();
      ctx.rotate((i / n) * TAU + 0.1);
      ctx.translate(0, -R * 0.4);
      petalPointed(ctx, 3, R * (0.3 + 0.25 * (1 - o)));
      ctx.fill();
      ctx.restore();
    }
    const pl = smoothstep(0.12, 1, o);
    if (pl > 0) {
      for (let ring = 0; ring < 2; ring++) {
        for (let i = 0; i < n; i++) {
          const a = ((i + ring * 0.5) / n) * TAU + Math.sin(t * 1.4 + i * 0.7 + f.phase) * 0.025 * f.flutter;
          ctx.save();
          ctx.rotate(a);
          ctx.translate(0, -R * 0.48);
          petalPointed(ctx, 4.6 - ring * 0.4, R * (0.62 - ring * 0.06) * pl * (1 + Math.sin(t * 1.1 + i) * 0.02));
          ctx.fillStyle = ring ? hsl(H + 4, S, L + 4) : hsl(H - 6, S, L - 8);
          ctx.fill();
          if (detail) {
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(0, -R * 0.5 * pl);
            ctx.strokeStyle = hsl(H - 8, S, L - 14, 0.45);
            ctx.lineWidth = 0.6;
            ctx.stroke();
          }
          ctx.restore();
        }
      }
    }
    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, R * 0.55);
    g.addColorStop(0, '#5a3a17');
    g.addColorStop(0.6, '#6e4720');
    g.addColorStop(1, '#3e2810');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.55, 0, TAU);
    ctx.fill();
    const N = detail ? 170 : 45;
    for (let i = 0; i < N; i++) {
      const rr = Math.sqrt(i / N) * R * 0.52, a = i * 2.39996;
      ctx.fillStyle = i % 3 ? 'rgba(40,24,8,.7)' : 'rgba(170,120,40,.75)';
      ctx.fillRect(Math.cos(a) * rr - 0.6, Math.sin(a) * rr - 0.6, 1.2, 1.2);
    }
    ctx.restore();
    return { x: tp.x, y: tp.y, r: R * 1.05 };
  },
};

/* TULIP — strap leaves, closed cup of overlapping petals. Bends and returns. */
function tulipPetal(ctx, xo, w, ph, fill, rot) {
  ctx.save();
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(xo, 2);
  ctx.bezierCurveTo(xo - w, -ph * 0.1, xo - w * 0.95, -ph * 0.75, xo, -ph);
  ctx.bezierCurveTo(xo + w * 0.95, -ph * 0.75, xo + w, -ph * 0.1, xo, 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}
SPECIES.tulip = {
  hRange: [115, 150], headR: 17, flex: 0.65, shadow: 12, bloomDur: 3.6, width: 70, fit: 1.25,
  make(f, r) {
    f.col = pick(r, [[350, 75, 62], [0, 72, 55], [45, 90, 62], [290, 40, 62], [330, 70, 75], [20, 85, 62], [50, 30, 95]]);
    f.data.side = r() < 0.5 ? -1 : 1;
  },
  draw(ctx, f, t, detail) {
    const h = f.h * f.grow, c = curve(h, f.bend), wob = Math.sin(t * 1.7 + f.phase) * 0.05 * f.flutter, k = f.leaf;
    blade(ctx, f.data.side, f.h * 0.62, 9, wob + f.bend * 0.004, k);
    blade(ctx, -f.data.side, f.h * 0.48, 8, -wob, k);
    stroke(ctx, c, 3, STEM);
    ctx.save();
    const tp = headFrame(ctx, c, f.tilt);
    const [H, S, L] = f.col, o = f.open;
    const sc = 0.45 + 0.55 * easeOutCubic(o);
    ctx.scale(sc, sc);
    const open = (detail ? 0.2 : 0.1) * o, br = Math.sin(t * 1.2 + f.phase) * 0.02 * f.flutter;
    const ph = 30;
    tulipPetal(ctx, 0, 14, ph, hsl(H, S, L - 14), 0);
    tulipPetal(ctx, -6, 10, ph + 1, hsl(H, S, L - 6), -open - br);
    tulipPetal(ctx, 6, 10, ph + 1, hsl(H, S, L - 6), open + br);
    const g = ctx.createLinearGradient(0, 0, 0, -ph);
    g.addColorStop(0, hsl(H, S, L - 10));
    g.addColorStop(0.6, hsl(H, S, L));
    g.addColorStop(1, hsl(H, S, Math.min(96, L + 12)));
    tulipPetal(ctx, 0, 11, ph - 2, g, 0);
    // green tint while still a bud
    if (o < 0.6) {
      ctx.globalAlpha *= 1 - o / 0.6;
      tulipPetal(ctx, 0, 14, ph, 'rgba(110,160,80,.85)', 0);
    }
    if (detail) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(1, -ph * 0.5, 0, -ph + 4);
      ctx.strokeStyle = hsl(H, S, L - 22, 0.35);
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
    ctx.restore();
    return { x: tp.x, y: tp.y - 14, r: 17 };
  },
};

/* DAISY — slender, many thin white petals around a golden disc. Playful. */
SPECIES.daisy = {
  hRange: [70, 100], headR: 13, flex: 0.95, shadow: 9, bloomDur: 2.6, width: 50, fit: 1.3, pollen: true,
  make(f, r) {
    f.col = r() < 0.2 ? [340, 70, 92] : [50, 30, 98];
    f.data.n = 16 + Math.floor(r() * 5);
    f.data.tilt = (r() - 0.5) * 0.4;
  },
  draw(ctx, f, t, detail) {
    const h = f.h * f.grow, c = curve(h, f.bend), wob = Math.sin(t * 2.4 + f.phase) * 0.08 * f.flutter, k = f.leaf;
    leaf(ctx, 0, -2, 16 * k, 4.5 * k, unfold(-0.6, k) + wob, LEAF, VEIN);
    leaf(ctx, 0, -2, 15 * k, 4.2 * k, unfold(-(PI - 0.7), k) - wob, LEAF_D);
    const m = at(c, 0.42);
    leaf(ctx, m.x, m.y, 10 * k, 3 * k, unfold(-0.7, k) + wob, LEAF);
    stroke(ctx, c, 1.8, STEM);
    ctx.save();
    const tp = headFrame(ctx, c, f.data.tilt + f.tilt);
    const R = 13, [H, S, L] = f.col, n = f.data.n, o = f.open;
    bud(ctx, 4, 8, '#e9f0d0', 1 - smoothstep(0.15, 0.45, o));
    ctx.scale(1, 0.82);
    const pl = smoothstep(0.1, 1, o);
    if (pl > 0) {
      for (let i = 0; i < n; i++) {
        ctx.save();
        ctx.rotate((i / n) * TAU + Math.sin(t * 2.2 + i + f.phase) * 0.05 * f.flutter);
        ctx.beginPath();
        ctx.ellipse(0, -R * 0.56 * pl, R * 0.17, R * 0.44 * pl, 0, 0, TAU);
        if (S > 50) {
          const g = ctx.createLinearGradient(0, 0, 0, -R);
          g.addColorStop(0, '#fffdf8');
          g.addColorStop(1, hsl(H, S, L - 10));
          ctx.fillStyle = g;
        } else ctx.fillStyle = hsl(H, S, L);
        ctx.fill();
        ctx.strokeStyle = 'rgba(170,170,150,.45)';
        ctx.lineWidth = 0.5;
        ctx.stroke();
        ctx.restore();
      }
    }
    const g = ctx.createRadialGradient(-1, -1, 0, 0, 0, R * 0.32);
    g.addColorStop(0, '#ffe066');
    g.addColorStop(1, '#e09a12');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.3 * (0.5 + 0.5 * o), 0, TAU);
    ctx.fill();
    if (detail) {
      for (let i = 0; i < 40; i++) {
        const rr = Math.sqrt(i / 40) * R * 0.26, a = i * 2.39996;
        ctx.fillStyle = 'rgba(160,100,10,.55)';
        ctx.fillRect(Math.cos(a) * rr - 0.4, Math.sin(a) * rr - 0.4, 0.8, 0.8);
      }
      if (f.dew > 0.05) {
        ctx.globalAlpha *= f.dew;
        dew(ctx, R * 0.5, -R * 0.6, 0.9);
      }
    }
    ctx.restore();
    return { x: tp.x, y: tp.y, r: R };
  },
};

/* LAVENDER — a clump of slender stems with spikes of tiny buds. Moves in waves. */
SPECIES.lavender = {
  hRange: [120, 160], headR: 24, flex: 1.1, shadow: 16, bloomDur: 4.2, width: 90, fit: 1.1, pollen: true,
  make(f, r) {
    const n = 5 + Math.floor(r() * 3);
    f.data.stems = [];
    for (let i = 0; i < n; i++) {
      f.data.stems.push({ a: (i / (n - 1) - 0.5) * 0.9 + (r() - 0.5) * 0.15, k: 0.78 + r() * 0.25, ph: r() * TAU });
    }
    f.data.stems.sort((a, b) => Math.abs(b.a) - Math.abs(a.a));
    f.col = [262 + r() * 14, 45, 60];
  },
  draw(ctx, f, t, detail) {
    const g = f.grow, k = f.leaf, o = f.open;
    ctx.strokeStyle = '#7fa070';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const a = (i / 6 - 0.5) * 1.4 * k;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(Math.sin(a) * 10, -14 * k, Math.sin(a) * 22, (-18 - Math.cos(a) * 6) * k);
      ctx.stroke();
    }
    const [H, S, L] = f.col;
    let head = { x: 0, y: -f.h * g * 0.8 };
    const stems = f.data.stems;
    for (let idx = 0; idx < stems.length; idx++) {
      const s = stems[idx];
      const hh = f.h * s.k * g;
      const bend = f.bend * (0.8 + s.k * 0.3) + Math.sin(t * 1.8 + s.ph) * 2 * f.flutter;
      const c = [0, 0, Math.sin(s.a) * hh * 0.12, -hh * 0.5, Math.sin(s.a) * hh * 0.45 + bend, -hh * Math.cos(s.a * 0.5)];
      ctx.strokeStyle = '#6f9a5e';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(c[2], c[3], c[4], c[5]);
      ctx.stroke();
      const N = detail ? 22 : 12;
      for (let i = 0; i < N; i++) {
        const u = 0.62 + (i / (N - 1)) * 0.38;
        const p = at(c, u), ang = tangent(c, u);
        // buds colour in from the bottom of the spike as it blooms
        const coloured = i / N < o * 1.15;
        const sz = (detail ? 2.6 : 3.2) * (1 - (i / N) * 0.45) * (coloured ? 1 : 0.7);
        const nx = Math.cos(ang + PI / 2), ny = Math.sin(ang + PI / 2);
        for (const sd of [-1, 1]) {
          ctx.fillStyle = coloured ? hsl(H + (i % 3) * 4, S, L - 8 + ((i + (sd > 0 ? 1 : 0)) % 2) * 10) : '#8fae7a';
          ctx.beginPath();
          ctx.ellipse(p.x + nx * sd * 2.1, p.y + ny * sd * 2.1, sz * 0.62, sz, ang + PI / 2, 0, TAU);
          ctx.fill();
        }
      }
      if (idx === stems.length - 1) head = at(c, 0.8);
    }
    return { x: head.x, y: head.y, r: 24 };
  },
};

/* LILY — six recurved, gradient petals with spots and long stamens. Gentle nod. */
SPECIES.lily = {
  hRange: [140, 175], headR: 25, flex: 0.6, shadow: 14, bloomDur: 5.2, width: 80, fit: 1.2,
  make(f, r) {
    f.col = pick(r, [
      { p: [340, 60, 94], c: [340, 70, 70] },
      { p: [24, 90, 66], c: [18, 85, 55] },
      { p: [50, 40, 97], c: [60, 70, 80] },
      { p: [335, 70, 78], c: [335, 75, 55] },
    ]);
  },
  draw(ctx, f, t, detail) {
    const h = f.h * f.grow, c = curve(h, f.bend), k = f.leaf;
    let side = 1;
    for (let u = 0.18; u < 0.78; u += 0.1) {
      const p = at(c, u), w = Math.sin(t * 1.5 + u * 9 + f.phase) * 0.05 * f.flutter;
      leaf(ctx, p.x, p.y, 24 * k, 5 * k, side > 0 ? unfold(-0.45, k) + w : unfold(-(PI - 0.45), k) - w, side > 0 ? LEAF : LEAF_D);
      side = -side;
    }
    stroke(ctx, c, 2.6, STEM);
    ctx.save();
    const tp = headFrame(ctx, c, f.tilt);
    const R = 25, o = f.open, [H, S, L] = f.col.p, [h2, s2, l2] = f.col.c;
    // long closed bud
    bud(ctx, 6, 30, hsl(H, S * 0.6, Math.min(90, L - 4)), 1 - smoothstep(0.25, 0.55, o));
    const pl = smoothstep(0.2, 1, o);
    if (pl > 0) {
      ctx.scale(1, 0.88);
      for (let i = 0; i < 6; i++) {
        const outer = i % 2 === 0;
        const a = (i / 6) * TAU;
        const Lp = R * (outer ? 1 : 0.92) * (1 + Math.sin(t * 1.2 + i + f.phase) * 0.02 * f.flutter) * (0.35 + 0.65 * pl);
        const w = (outer ? 7 : 8.5) * (0.5 + 0.5 * pl), curl = (i % 2 ? 2 : -2) * pl;
        ctx.save();
        ctx.rotate(a * pl);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(w, -Lp * 0.25, w * 0.9, -Lp * 0.75, curl, -Lp);
        ctx.bezierCurveTo(-w * 0.8, -Lp * 0.75, -w, -Lp * 0.25, 0, 0);
        const g = ctx.createLinearGradient(0, 0, 0, -Lp);
        g.addColorStop(0, hsl(h2, s2, l2));
        g.addColorStop(0.45, hsl(H, S, L));
        g.addColorStop(1, hsl(H, S, Math.min(98, L + 4)));
        ctx.fillStyle = g;
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, -2);
        ctx.quadraticCurveTo(curl * 0.3, -Lp * 0.5, curl * 0.8, -Lp * 0.9);
        ctx.strokeStyle = hsl(h2, s2, l2, 0.35);
        ctx.lineWidth = 0.7;
        ctx.stroke();
        if (detail) {
          ctx.fillStyle = hsl(h2, s2, Math.max(20, l2 - 22), 0.8);
          for (let s = 0; s < 6; s++) {
            ctx.beginPath();
            ctx.arc(Math.sin(s * 2.1) * 2, -Lp * (0.15 + s * 0.07), 0.7, 0, TAU);
            ctx.fill();
          }
        }
        ctx.restore();
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU + 0.5, rr = R * 0.55 * pl;
        const ex = Math.cos(a) * rr, ey = Math.sin(a) * rr;
        ctx.strokeStyle = '#cfd9a0';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(ex * 0.5, ey * 0.5 - 3, ex, ey);
        ctx.stroke();
        ctx.save();
        ctx.translate(ex, ey);
        ctx.rotate(a);
        ctx.fillStyle = '#a8521f';
        ctx.beginPath();
        ctx.ellipse(0, 0, 2.4, 1, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#c7d98a';
      ctx.beginPath();
      ctx.arc(0, 0, 1.8, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    return { x: tp.x, y: tp.y, r: R };
  },
};

/* CHERRY BLOSSOM — a small tree: tapered trunk, branches, clouds of pink blossom. */
SPECIES.cherry = {
  hRange: [260, 300], headR: 110, flex: 0.15, shadow: 60, bloomDur: 8, width: 250, fit: 1.05,
  make(f, r) {
    const d = f.data;
    d.branches = [];
    for (let i = 0; i < 6; i++) d.branches.push({ u: 0.45 + r() * 0.45, ang: (i % 2 ? 1 : -1) * (0.45 + r() * 0.8), len: 50 + r() * 50 });
    d.blobs = [];
    for (let i = 0; i < 17; i++) {
      const a = r() * TAU, rad = Math.sqrt(r());
      d.blobs.push({ x: Math.cos(a) * rad * 95, y: Math.sin(a) * rad * 52, r: 26 + r() * 22, l: 74 + r() * 14 });
    }
    d.blobs.sort((a, b) => a.l - b.l);
    d.bl = [];
    for (let i = 0; i < 64; i++) {
      const a = r() * TAU, rad = Math.sqrt(r());
      d.bl.push({ x: Math.cos(a) * rad * 104, y: Math.sin(a) * rad * 62, s: 4 + r() * 3, rot: r() * TAU, l: 86 + r() * 10 });
    }
    d.fallen = [];
    for (let i = 0; i < 16; i++) d.fallen.push({ x: (r() - 0.5) * 220, y: (r() - 0.5) * 24, rot: r() * TAU });
  },
  draw(ctx, f, t, detail) {
    const h = f.h * f.grow, d = f.data, o = f.open, k = f.leaf;
    // fallen petals around the base
    ctx.fillStyle = 'rgba(248,196,210,.8)';
    for (const p of d.fallen) {
      ctx.save();
      ctx.translate(p.x * o, p.y);
      ctx.rotate(p.rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, 2.6 * o, 1.6 * o, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    const c = [0, 0, f.bend * 0.1 + 8, -h * 0.5, f.bend * 0.35 - 4, -h * 0.78];
    // tapered trunk
    const left = [], right = [];
    for (let i = 0; i <= 12; i++) {
      const u = i / 12, p = at(c, u), a = tangent(c, u) + PI / 2, w = 12 * (1 - u) + 4;
      left.push([p.x + Math.cos(a) * w * 0.5, p.y + Math.sin(a) * w * 0.5]);
      right.push([p.x - Math.cos(a) * w * 0.5, p.y - Math.sin(a) * w * 0.5]);
    }
    ctx.beginPath();
    ctx.moveTo(left[0][0], left[0][1]);
    for (const p of left) ctx.lineTo(p[0], p[1]);
    for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
    ctx.closePath();
    const tg = ctx.createLinearGradient(-8, 0, 8, 0);
    tg.addColorStop(0, '#5b3b2c');
    tg.addColorStop(1, '#7a5440');
    ctx.fillStyle = tg;
    ctx.fill();
    ctx.strokeStyle = '#664433';
    ctx.lineCap = 'round';
    for (const b of d.branches) {
      const p = at(c, b.u);
      const ex = p.x + Math.sin(b.ang) * b.len * k + f.bend * 0.2, ey = p.y - Math.cos(b.ang) * b.len * 0.8 * k;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.quadraticCurveTo((p.x + ex) / 2, (p.y + ey) / 2 - 10, ex, ey);
      ctx.stroke();
    }
    const tip = at(c, 1);
    const cc = { x: tip.x + f.bend * 0.25, y: tip.y - 30 * f.grow };
    const sx = f.bend * 0.35;
    if (o > 0.02) {
      const bo = easeOutCubic(o);
      for (let i = 0; i < d.blobs.length; i++) {
        const b = d.blobs[i];
        ctx.fillStyle = hsl(342, 72, b.l, 0.92 * clamp01(o * 1.6));
        ctx.beginPath();
        ctx.arc(cc.x + b.x * bo + sx * (1 + b.y / 120) + Math.sin(t * 1.3 + i) * 1.5 * f.flutter, cc.y + b.y * bo, b.r * bo, 0, TAU);
        ctx.fill();
      }
      const count = detail ? d.bl.length : 34;
      for (let i = 0; i < count; i++) {
        const b = d.bl[i];
        const bx = cc.x + b.x * bo + sx * (1 + b.y / 120), by = cc.y + b.y * bo;
        const s = b.s * bo;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(b.rot + Math.sin(t + i) * 0.1 * f.flutter);
        ctx.fillStyle = hsl(345, 80, b.l);
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * TAU;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55, s * 0.5, 0, TAU);
          ctx.fill();
        }
        ctx.fillStyle = hsl(340, 70, 62);
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.22, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    }
    return { x: cc.x + sx, y: cc.y, r: 100 };
  },
};

/* BLUEBELL — an arching stem with nodding bells hung along one side. Bells swing. */
function bell(ctx, H, S, L, detail) {
  const g = ctx.createLinearGradient(0, 0, 0, 13);
  g.addColorStop(0, hsl(H, S, L - 12));
  g.addColorStop(1, hsl(H + 6, S, L + 8));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-2.5, 0);
  ctx.bezierCurveTo(-5, 2, -5.5, 8, -6, 11);
  ctx.lineTo(-7.5, 13);
  ctx.lineTo(-4.5, 12.2);
  ctx.lineTo(-2.5, 13.5);
  ctx.lineTo(0, 12.4);
  ctx.lineTo(2.5, 13.5);
  ctx.lineTo(4.5, 12.2);
  ctx.lineTo(7.5, 13);
  ctx.lineTo(6, 11);
  ctx.bezierCurveTo(5.5, 8, 5, 2, 2.5, 0);
  ctx.closePath();
  ctx.fill();
  if (detail) {
    ctx.strokeStyle = hsl(H, S, L - 22, 0.4);
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(0, 1);
    ctx.lineTo(0, 12);
    ctx.moveTo(-2.5, 1.5);
    ctx.lineTo(-4.2, 11.5);
    ctx.moveTo(2.5, 1.5);
    ctx.lineTo(4.2, 11.5);
    ctx.stroke();
  }
}
SPECIES.bluebell = {
  hRange: [95, 125], headR: 20, flex: 1, shadow: 10, bloomDur: 3.8, width: 70, fit: 1.2, offset: -0.18,
  make(f, r) {
    f.side = r() < 0.5 ? -1 : 1;
    f.data.n = 5 + Math.floor(r() * 3);
    f.col = [222 + r() * 18, 62, 58];
  },
  draw(ctx, f, t, detail) {
    const g = f.grow, h = f.h * g, sd = f.side, k = f.leaf;
    blade(ctx, 1, f.h * 0.5, 5, Math.sin(t + f.phase) * 0.04, k);
    blade(ctx, -1, f.h * 0.45, 5, -Math.sin(t + f.phase) * 0.04, k);
    blade(ctx, sd, f.h * 0.35, 4, 0.1 * sd, k);
    const c = [0, 0, f.bend * 0.3 + sd * 4, -h * 1.08, sd * h * 0.32 + f.bend, -h * 0.8];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(c[2], c[3], c[4], c[5]);
    ctx.strokeStyle = STEM;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.stroke();
    const [H, S, L] = f.col, n = f.data.n;
    let head = at(c, 0.75);
    for (let i = 0; i < n; i++) {
      // bells appear and swell one after another, base first
      const bo = clamp01(f.open * (n + 1) - i);
      const u = 0.48 + (i / (n - 1)) * 0.5;
      const p = at(c, u);
      const sz = (1 - (i / n) * 0.35) * (0.3 + 0.7 * easeOutCubic(bo));
      const sw = Math.sin(t * 2.2 + i * 0.8 + f.phase) * 0.18 * f.flutter + f.bend * 0.01;
      ctx.strokeStyle = STEM;
      ctx.lineWidth = 1;
      const bx = p.x + sd * 2, by = p.y + 5;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.quadraticCurveTo(p.x + sd * 3, p.y + 1, bx, by);
      ctx.stroke();
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(sw - sd * 0.15);
      ctx.scale(sz, sz);
      if (bo > 0) bell(ctx, H, S, L, detail);
      else {
        ctx.fillStyle = '#7fa86a';
        ctx.beginPath();
        ctx.ellipse(0, 4, 2.2, 4, 0, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
      if (i === Math.floor(n / 2)) head = { x: bx, y: by + 6 };
    }
    return { x: head.x, y: head.y, r: 20 };
  },
};

/* ORCHID — broad basal leaves, an arching spray of flowers with sepals, petals and a lip. */
function orchidFlower(ctx, col, detail, o) {
  const [H, S, L] = col.p, [h2, s2, l2] = col.l;
  const sc = 0.3 + 0.7 * easeOutCubic(o);
  ctx.scale(sc, sc);
  ctx.fillStyle = hsl(H, S, L - 4);
  for (const a of [0, 2.2, -2.2]) {
    ctx.save();
    ctx.rotate(a * (0.4 + 0.6 * o));
    ctx.beginPath();
    ctx.ellipse(0, -8, 3.4, 8.5, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  for (const a of [1.2, -1.2]) {
    ctx.save();
    ctx.rotate(a * (0.3 + 0.7 * o));
    ctx.beginPath();
    ctx.ellipse(0, -7.5, 6.5, 7.8, 0, 0, TAU);
    const g = ctx.createRadialGradient(0, -3, 1, 0, -7, 9);
    g.addColorStop(0, hsl(H, S, L - 8));
    g.addColorStop(1, hsl(H, S, Math.min(97, L + 6)));
    ctx.fillStyle = g;
    ctx.fill();
    if (detail) {
      ctx.fillStyle = hsl(h2, s2, l2, 0.45);
      for (let s = 0; s < 7; s++) {
        ctx.beginPath();
        ctx.arc(Math.sin(s * 1.7) * 2.5, -3 - s * 0.9, 0.5, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  ctx.beginPath();
  ctx.moveTo(-3, 1);
  ctx.bezierCurveTo(-7, 3, -6, 11, 0, 11.5);
  ctx.bezierCurveTo(6, 11, 7, 3, 3, 1);
  ctx.closePath();
  ctx.fillStyle = hsl(h2, s2, l2);
  ctx.fill();
  ctx.strokeStyle = hsl(h2, s2, Math.min(95, l2 + 22), 0.6);
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  for (const x of [-2, 0, 2]) {
    ctx.moveTo(x * 0.5, 2.5);
    ctx.lineTo(x, 9.5);
  }
  ctx.stroke();
  ctx.fillStyle = '#fff7e6';
  ctx.beginPath();
  ctx.ellipse(0, -0.5, 2, 2.6, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#f2c94c';
  ctx.beginPath();
  ctx.arc(0, 1.4, 1.1, 0, TAU);
  ctx.fill();
}
SPECIES.orchid = {
  hRange: [125, 160], headR: 24, flex: 0.5, shadow: 16, bloomDur: 5.5, width: 110, fit: 1.1, offset: -0.22,
  make(f, r) {
    f.side = r() < 0.5 ? -1 : 1;
    f.col = pick(r, [
      { p: [318, 65, 78], l: [320, 70, 45] },
      { p: [330, 30, 96], l: [330, 75, 58] },
      { p: [285, 45, 82], l: [290, 55, 48] },
      { p: [20, 70, 88], l: [350, 65, 55] },
    ]);
  },
  draw(ctx, f, t, detail) {
    const g = f.grow, h = f.h * g, sd = f.side, k = f.leaf;
    leaf(ctx, 0, -3, 46 * k, 15 * k, unfold(-0.25, k), LEAF_D, VEIN);
    leaf(ctx, 0, -3, 44 * k, 14 * k, unfold(-(PI - 0.2), k), LEAF, VEIN);
    leaf(ctx, 0, -4, 34 * k, 11 * k, unfold(sd > 0 ? -0.7 : -(PI - 0.7), k), LEAF_L);
    const c = [0, 0, sd * 8 + f.bend * 0.3, -h * 1.1, sd * h * 0.42 + f.bend, -h * 0.78];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(c[2], c[3], c[4], c[5]);
    ctx.strokeStyle = '#5f7d45';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.stroke();
    const us = [0.5, 0.66, 0.82, 0.97], sizes = [1, 0.95, 0.85, 0.5];
    let head = at(c, 0.66);
    for (let i = 0; i < us.length; i++) {
      const p = at(c, us[i]);
      const fo = clamp01(f.open * 4 - i * 0.8);
      ctx.save();
      ctx.translate(p.x, p.y + 4);
      ctx.rotate(sd * 0.15 + Math.sin(t * 1.5 + i + f.phase) * 0.05 * f.flutter);
      ctx.scale(sizes[i], sizes[i]);
      if (i === 3) {
        ctx.fillStyle = hsl(f.col.p[0], f.col.p[1], f.col.p[2] - 10);
        ctx.beginPath();
        ctx.ellipse(0, 0, 5, 7, 0, 0, TAU);
        ctx.fill();
      } else if (fo > 0) orchidFlower(ctx, f.col, detail, fo);
      else {
        ctx.fillStyle = '#9cbf7c';
        ctx.beginPath();
        ctx.ellipse(0, 0, 3, 4.5, 0, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
      if (i === 1) head = { x: p.x, y: p.y + 4 };
    }
    return { x: head.x, y: head.y, r: 24 };
  },
};

/* COSMOS — feathery leaves, eight broad notched petals on a wiry, bouncy stem. */
SPECIES.cosmos = {
  hRange: [110, 150], headR: 18, flex: 1.1, shadow: 10, bloomDur: 3.1, width: 60, fit: 1.25,
  make(f, r) {
    f.col = pick(r, [[330, 75, 75], [320, 70, 55], [0, 0, 97], [340, 60, 85], [300, 45, 72]]);
    f.data.tilt = (r() - 0.5) * 0.5;
  },
  draw(ctx, f, t, detail) {
    const h = f.h * f.grow, c = curve(h, f.bend), k = f.leaf;
    for (const [u, sd] of [[0.3, 1], [0.48, -1], [0.62, 1]]) {
      const p = at(c, u);
      feather(ctx, p.x, p.y, 18 * k, sd > 0 ? unfold(-0.5, k) : unfold(-(PI - 0.5), k));
    }
    stroke(ctx, c, 1.8, STEM);
    ctx.save();
    const tp = headFrame(ctx, c, f.data.tilt + f.tilt);
    const R = 18, [H, S, L] = f.col, o = f.open;
    bud(ctx, 4.5, 9, '#9dbf6e', 1 - smoothstep(0.15, 0.45, o));
    ctx.scale(1, 0.86);
    const pl = smoothstep(0.1, 1, o);
    if (pl > 0) {
      for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.rotate((i / 8) * TAU + Math.sin(t * 1.9 + i + f.phase) * 0.04 * f.flutter);
        ctx.scale(pl, pl);
        ctx.beginPath();
        ctx.moveTo(-2, -R * 0.2);
        ctx.quadraticCurveTo(-R * 0.38, -R * 0.6, -R * 0.3, -R);
        ctx.lineTo(-R * 0.15, -R * 0.93);
        ctx.lineTo(0, -R * 1.02);
        ctx.lineTo(R * 0.15, -R * 0.93);
        ctx.lineTo(R * 0.3, -R);
        ctx.quadraticCurveTo(R * 0.38, -R * 0.6, 2, -R * 0.2);
        ctx.closePath();
        const g = ctx.createLinearGradient(0, 0, 0, -R);
        g.addColorStop(0, hsl(H, S, Math.max(30, L - 14)));
        g.addColorStop(0.35, hsl(H, S, L));
        g.addColorStop(1, hsl(H, S, Math.min(97, L + 6)));
        ctx.fillStyle = g;
        ctx.fill();
        if (detail) {
          ctx.strokeStyle = hsl(H, S, Math.max(25, L - 20), 0.3);
          ctx.lineWidth = 0.5;
          ctx.beginPath();
          for (const x of [-0.12, 0, 0.12]) {
            ctx.moveTo(0, -R * 0.22);
            ctx.lineTo(x * R, -R * 0.9);
          }
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    ctx.fillStyle = '#f2c230';
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.22 * (0.6 + 0.4 * o), 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(170,110,10,.6)';
    for (let i = 0; i < (detail ? 24 : 8); i++) {
      const a = i * 2.39996, rr = Math.sqrt(i / 24) * R * 0.18;
      ctx.fillRect(Math.cos(a) * rr - 0.4, Math.sin(a) * rr - 0.4, 0.8, 0.8);
    }
    ctx.restore();
    return { x: tp.x, y: tp.y, r: R * 1.05 };
  },
};

export const SPECIES_ORDER = ['rose', 'sunflower', 'tulip', 'daisy', 'lavender', 'lily', 'cherry', 'orchid', 'cosmos', 'bluebell'];

/** Create a flower instance with its own random look and independent animation timeline. */
export function createFlower(type, r, x = 0, y = 0) {
  const sp = SPECIES[type];
  const f = {
    type, sp, x, y,
    sc: 1,
    h: lerp(sp.hRange[0], sp.hRange[1], r()),
    seed: r() * 1000,
    phase: r() * TAU,
    data: {},
    side: 1,
    // animation state
    grow: 1, leaf: 1, open: 1, bend: 0, tilt: 0, flutter: 1, turn: 0, lean: 0, glow: 0, dew: 0,
    // independent dance personality
    dance: {
      freq: 0.7 + r() * 0.6,
      amp: 0.6 + r() * 0.7,
      phase: r() * TAU,
      shape: 0.7 + r() * 0.9, // easing exponent of the sway curve
      dir: r() < 0.5 ? -1 : 1,
    },
    bloom: null,
    // picking / camera caches (world units)
    xe: x, hx: 0, hy: 0, hr: sp.headR, onscreen: false,
  };
  sp.make(f, r);
  f.hy = -f.h;
  return f;
}

/** Draw a flower into a small standalone canvas (collection cards). */
export function drawMini(ctx, f, t, w, h, dpr) {
  const sp = f.sp;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  // crop the lower stem so the bloom fills the card (except the tree)
  // tall species lose more stem; tulips and lavender keep their leaves in view
  // show a short length of stem in proportion to the bloom, like a close-up
  const STEM = { tulip: 3, lavender: 2.6, bluebell: 2.4, orchid: 2.4, sunflower: 1.5, lily: 2 };
  const crop = f.type === 'cherry' ? 0 : Math.max(0, 1 - (sp.headR * (STEM[f.type] ?? 1.8)) / f.h);
  const headroom = f.type === 'tulip' || f.type === 'lavender' ? 1.7 : 1.05;
  const fitH = (f.type === 'cherry' ? f.h + 70 : f.h + sp.headR * sp.fit * headroom) - f.h * crop;
  // size by the bloom itself (leaves may run off the card edge, which reads as a close-up)
  const s = f.type === 'cherry' ? Math.min((h - 10) / fitH, (w - 12) / sp.width) : Math.min((h - 6) / fitH, (w * 0.34) / sp.headR);
  ctx.translate(w / 2 + (sp.offset || 0) * f.h * s, h - 6 + f.h * crop * s);
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(40,70,30,.14)';
  ctx.beginPath();
  ctx.ellipse(0, 1, sp.shadow, sp.shadow * 0.25, 0, 0, TAU);
  ctx.fill();
  sp.draw(ctx, f, t, true);
}
