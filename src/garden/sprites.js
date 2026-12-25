/**
 * Sprite cache for garden flowers.
 *
 * Drawing hundreds of flowers path-by-path every frame is expensive, so each
 * visible flower is rendered once into an offscreen canvas and re-rendered
 * only when its bloom stage (quantised), sun-facing or pixel scale changes.
 * The breeze is applied at draw time with a cheap skew. The focused flower is
 * still drawn live, in full detail, on the focus canvas.
 */
const Q = (v) => Math.round(v * 12);

function looseBounds(f) {
  const sp = f.sp;
  const side = f.type === 'orchid' || f.type === 'bluebell' ? f.h * 0.62 : 0;
  const halfW = Math.max(sp.width * 0.8, side + sp.headR * 1.4, sp.headR * 2);
  const top = f.type === 'cherry' ? f.h + 110 : f.h * 1.08 + sp.headR * 2.4;
  return { x0: -halfW, x1: halfW, top, bottom: 6 };
}

/**
 * Measure the real painted extent of a fully bloomed flower once, so later
 * sprites can be cropped to it. Generous default bounds leave 70-80% of each
 * sprite transparent, and those empty pixels still cost fill-rate every frame.
 */
function measureTight(f, c, b, px) {
  const ctx = c.getContext('2d');
  const { width: W, height: H } = c;
  const d = ctx.getImageData(0, 0, W, H).data;
  let x0 = W, x1 = -1, y0 = H, y1 = -1;
  for (let y = 0; y < H; y++) {
    const row = y * W * 4;
    for (let x = 0; x < W; x++) {
      if (d[row + x * 4 + 3] > 4) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return;
  // margin: sunflowers turn and petals flutter a little after this snapshot
  const m = Math.max(3 / px, f.sp.headR * 0.15);
  f.tight = {
    x0: Math.max(b.x0, x0 / px + b.x0 - m),
    x1: Math.min(b.x1, (x1 + 1) / px + b.x0 + m),
    top: Math.min(b.top, b.top - y0 / px + m),
    bottom: Math.min(b.bottom, (y1 + 1) / px - b.top + m),
  };
}

export function spriteFor(f, px) {
  const full = f.grow > 0.999 && f.leaf > 0.999 && f.open > 0.999;
  const key = `${Q(f.grow)}|${Q(f.leaf)}|${Q(f.open)}|${Math.round(f.turn * 8)}|${px}${full ? 'F' : ''}`;
  if (f.spr && f.spr.key === key) return f.spr;
  const b = f.tight || looseBounds(f);
  const W = Math.max(1, Math.ceil((b.x1 - b.x0) * px));
  const H = Math.max(1, Math.ceil((b.top + b.bottom) * px));
  const c = f.spr?.c || document.createElement('canvas');
  if (c.width !== W || c.height !== H) {
    c.width = W;
    c.height = H;
  }
  const ctx = c.getContext('2d', { willReadFrequently: false });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.setTransform(px, 0, 0, px, -b.x0 * px, b.top * px);
  const saved = [f.bend, f.tilt, f.flutter];
  f.bend = 0;
  f.tilt = 0;
  f.flutter = 0;
  const hd = f.sp.draw(ctx, f, 0, false);
  [f.bend, f.tilt, f.flutter] = saved;
  let k = key;
  if (full && !f.tight && f.type !== 'cherry') {
    measureTight(f, c, b, px);
    k = ''; // rebuild into the cropped canvas next frame
  }
  f.spr = { c, key: k, px, x0: b.x0, w: b.x1 - b.x0, top: b.top, bottom: b.bottom, hd };
  return f.spr;
}

/** Free sprite canvases of off-screen flowers once the cache grows large. */
export function releaseSprites(flowers, max) {
  let n = 0;
  for (const f of flowers) if (f.spr) n++;
  if (n <= max) return;
  for (const f of flowers) {
    if (f.spr && !f.onscreen) {
      f.spr = null;
      if (--n <= max * 0.8) break;
    }
  }
}

/* Grass colours are quantised into a small palette so blades can be batched. */
export const GRASS_COLS = [];
const HUES = [88, 98, 108];
const LIGHTS = [26, 32, 38, 44, 50, 56];
for (const h of HUES) for (const l of LIGHTS) GRASS_COLS.push(`hsl(${h},${h === 98 ? 46 : 40}%,${l}%)`);
export function grassBucket(g) {
  const hi = g.hue < 93 ? 0 : g.hue < 103 ? 1 : 2;
  const li = Math.max(0, Math.min(LIGHTS.length - 1, Math.round((g.light - 26) / 6)));
  return hi * LIGHTS.length + li;
}
