import { useEffect, useRef } from 'react';
import { createFlower, drawMini } from '../../flowers/renderers.js';
import { setProgress, startBloom, updateBloom } from '../../animations/blooming.js';
import { rng, hashString } from '../../utils/random.js';

/* One shared animation loop for every mini illustration on the page. */
const subscribers = new Set();
let raf = 0;
function loop(ts) {
  for (const fn of subscribers) fn(ts / 1000);
  raf = subscribers.size ? requestAnimationFrame(loop) : 0;
}
function subscribe(fn) {
  subscribers.add(fn);
  if (!raf) raf = requestAnimationFrame(loop);
  return () => subscribers.delete(fn);
}

/** A small code-drawn flower that blooms when shown and sways gently. */
export default function FlowerArt({ type, bloomKey = 0, active = true, className = '' }) {
  const canvasRef = useRef(null);
  const flowerRef = useRef(null);
  if (!flowerRef.current) {
    const f = createFlower(type, rng(hashString(type) + 11));
    f.side = 1;
    setProgress(f, 0.2);
    flowerRef.current = f;
  }

  useEffect(() => {
    const f = flowerRef.current;
    startBloom(f, performance.now() / 1000, { from: 0.25, delay: Math.random() * 0.4, dur: Math.min(3.2, f.sp.bloomDur * 0.6) });
  }, [bloomKey]);

  useEffect(() => {
    if (!active) return undefined;
    const c = canvasRef.current;
    const ctx = c.getContext('2d');
    let w = 0, h = 0, dpr = 1, visible = true;
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = Math.max(1, Math.round(w * dpr));
      c.height = Math.max(1, Math.round(h * dpr));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(c);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(c);
    const unsub = subscribe((t) => {
      if (!visible || !w || document.hidden) return;
      const f = flowerRef.current;
      updateBloom(f, t);
      f.bend = Math.sin(t * 1.1 + f.phase) * f.h * 0.035 * f.sp.flex;
      f.tilt = Math.sin(t * 0.9 + f.phase) * 0.03;
      f.flutter = 1;
      f.turn = 0;
      f.dew = 0;
      drawMini(ctx, f, t, w, h, dpr);
    });
    return () => { unsub(); ro.disconnect(); io.disconnect(); };
  }, [active]);

  return <canvas ref={canvasRef} className={`flower-art ${className}`} aria-hidden="true" />;
}
