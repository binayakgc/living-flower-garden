import { useEffect, useRef, useState } from 'react';
import { HOTSPOTS, PHOTO_W, PHOTO_H } from '../../garden/photo/hotspots.js';
import { AmbientLayer } from '../../garden/photo/ambient.js';
import { SceneGL } from '../../garden/photo/sceneGL.js';
import { Fireworks } from '../../garden/photo/fireworks.js';
import { skyState, windAt, SkyClock, RIDGE } from '../../garden/photo/sky.js';
import { periodForHour } from '../../data/environments.js';
import { FLOWER_BY_KEY, gardenImage } from '../../data/flowers.js';
import './Garden.css';
import './PhotoGarden.css';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const OVERSCAN = 1.04; // a little extra picture so the gentle parallax never shows an edge

/**
 * The garden as a photograph. Each flower in the picture is a button
 * (see garden/photo/hotspots.js); choosing one glides the view towards it
 * and opens its message. It exposes the same small API the illustrated
 * GardenEngine did (enter, focusType, unfocus, bloomFocused), so the rest
 * of the app does not need to know which garden is showing.
 *
 * Where WebGL is available the photograph comes alive (see garden/photo/sceneGL.js):
 * the wind moves the flowers and the blossom, and the sun rises, crosses the
 * sky and sets with the hour, until night falls. Without WebGL the two still
 * photographs are shown, graded for the time of day.
 */
const CLEAR = { cloud: 0, rain: 0, snow: 0, fog: 0, storm: 0, windScale: 0.8 };

export default function PhotoGarden({ engineRef, period, hour = 17, cycle = false, onPeriod, weather = CLEAR, sun = null, tint = null, fireworks = null, sound = { on: true, volume: 0.5 }, reduced, onFocus, onUnfocus }) {
  const stageRef = useRef(null);
  const worldRef = useRef(null);
  const canvasRef = useRef(null);
  const glRef = useRef(null);
  const fwRef = useRef(null);
  const tipRef = useRef(null);
  const cbs = useRef({});
  cbs.current = { onFocus, onUnfocus, onPeriod };
  const [live, setLive] = useState(null); // null while starting, then true (WebGL) or false (still photographs)
  const night = period === 'night';
  // the living garden is always the one photograph; only the fallback swaps pictures at night
  const set = night && live === false ? 'night' : 'day';
  const setRef = useRef(set);
  setRef.current = set;
  const s = useRef({ pan: 0, par: { x: 0, y: 0 }, focus: null, entered: false, drag: null, dragged: false, reduced: false, lay: null, clock: new SkyClock(hour), dirty: true, wx: { ...CLEAR }, wxTarget: { ...CLEAR }, sun: null, tint: [1, 1, 1] });
  s.current.wxTarget = weather;
  s.current.sun = sun;
  s.current.tint = tint || [1, 1, 1];

  useEffect(() => {
    const st = s.current;
    const world = worldRef.current;
    const stage = stageRef.current;
    const ambient = new AmbientLayer(canvasRef.current);
    const fw = new Fireworks(fwRef.current);
    st.fw = fw;

    const layout = () => {
      const vw = window.innerWidth, vh = window.innerHeight;
      const S = Math.max(vw / PHOTO_W, vh / PHOTO_H) * OVERSCAN;
      const W = PHOTO_W * S, H = PHOTO_H * S;
      // on narrow screens start a little left of centre, so the cherry tree shows
      const fx = vw < 700 ? 0.36 : 0.5;
      const minX = vw - W;
      st.pan = clamp(st.pan, minX - (vw * 0.5 - W * fx), -(vw * 0.5 - W * fx));
      st.lay = { vw, vh, W, H, minX, fx, mobile: vw < 900, pannable: W - vw > 60 };
      world.style.width = `${W}px`;
      world.style.height = `${H}px`;
      stage.classList.toggle('pannable', st.lay.pannable);
      if (st.scene) {
        // keep the drawing sharp but bounded: at most ~3.2 million pixels
        const maxPx = st.lay.mobile ? 1.8e6 : 3.2e6; // phones draw fewer pixels to save battery
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(maxPx / (W * H)));
        st.scene.resize(W, H, Math.max(0.5, dpr));
        st.dirty = true;
      }
    };

    const target = () => {
      const { vw, vh, W, H, minX, fx, mobile } = st.lay;
      if (st.focus) {
        const h = st.focus;
        const z = mobile ? 1.5 : 1.28;
        const tx = mobile ? vw * 0.5 : Math.min(vw * 0.3, vw - Math.min(620, vw * 0.46) - 120);
        const ty = mobile ? vh * 0.24 : vh * 0.5;
        const lx = (h.x / 100) * W, ly = (h.y / 100) * H;
        return { x: clamp(tx - z * lx, vw - W * z, 0), y: clamp(ty - z * ly, vh - H * z, 0), z };
      }
      const x = clamp(vw * 0.5 - W * fx + st.pan + st.par.x, minX, 0);
      const y = clamp((vh - H) / 2 + st.par.y, vh - H, 0);
      return { x, y, z: 1 };
    };

    const apply = () => {
      const t = target();
      world.style.transform = `translate3d(${t.x}px, ${t.y}px, 0) scale(${t.z})`;
      return t;
    };

    const screenOf = (h, t = target()) => ({
      x: t.x + t.z * (h.x / 100) * st.lay.W,
      y: t.y + t.z * (h.y / 100) * st.lay.H,
    });

    const focusSpot = (h) => {
      if (!h) return;
      const before = screenOf(h);
      st.focus = h;
      world.querySelectorAll('.hotspot.active').forEach((el) => el.classList.remove('active'));
      world.querySelector(`[data-id="${setRef.current}-${HOTSPOTS[setRef.current].indexOf(h)}"]`)?.classList.add('active');
      const t = apply();
      const color = FLOWER_BY_KEY[h.type]?.accent;
      ambient.burst(before.x, before.y, color);
      const after = screenOf(h, t);
      setTimeout(() => { if (st.focus === h) ambient.burst(after.x, after.y, color, true); }, st.reduced ? 0 : 1100);
      cbs.current.onFocus?.(h.type);
    };

    const visibleSpots = (type) => {
      const { vw, vh } = st.lay;
      const t = target();
      return HOTSPOTS[setRef.current]
        .filter((h) => !type || h.type === type)
        .map((h) => ({ h, p: screenOf(h, t) }))
        .filter(({ p }) => p.x > vw * 0.04 && p.x < vw * 0.96 && p.y > vh * 0.12 && p.y < vh * 0.9);
    };

    const api = {
      flowers: [],
      enter() {
        st.entered = true;
        stage.classList.add('entered');
        apply();
      },
      focusType(type) {
        const vis = visibleSpots(type).sort((a, b) => b.h.r - a.h.r);
        const all = HOTSPOTS[setRef.current].filter((h) => h.type === type).sort((a, b) => b.r - a.r);
        focusSpot(vis[0]?.h || all[0]);
      },
      focusSpot,
      unfocus() {
        if (!st.focus) return;
        st.focus = null;
        world.querySelectorAll('.hotspot.active').forEach((el) => el.classList.remove('active'));
        apply();
        cbs.current.onUnfocus?.();
      },
      bloomFocused() {
        if (!st.focus) return;
        const p = screenOf(st.focus);
        ambient.burst(p.x, p.y, FLOWER_BY_KEY[st.focus.type]?.accent, true);
      },
      setNight(n) { if (!st.scene) ambient.setMode(n); },
      setReducedMotion(r) {
        st.reduced = r;
        st.fw?.setReduced(r);
        ambient.setReduced(r);
        stage.classList.toggle('reduced', r);
      },
      /** Jump (or glide) the sky clock to an hour; used by tests and the dev tools. */
      setHour(h, instant = true) { st.clock.setCycle(0); st.clock.setTarget(h, { instant }); st.dirty = true; },
      _ambient: ambient,
    };
    engineRef.current = api;

    // the living scene: try WebGL, fall back to the still photographs
    let scene = null;
    try { scene = new SceneGL(glRef.current); } catch { scene = null; }
    let alive = true;
    if (scene) {
      scene.load(gardenImage('day'), `${import.meta.env.BASE_URL}images/garden-mask.png`)
        .then(() => {
          if (!alive) return;
          st.scene = scene;
          layout();
          setLive(true);
        })
        .catch(() => { if (alive) setLive(false); });
      glRef.current.addEventListener('webglcontextlost', (e) => { e.preventDefault(); st.scene = null; setLive(false); });
    } else {
      setLive(false);
    }

    layout();
    apply();
    ambient.start();

    // one frame of the living scene
    let raf = 0, last = performance.now(), lastPeriod = null;
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (document.hidden) return;
      const clock = st.clock;
      const moving = clock.moving;
      const h = clock.update(dt);
      const t = now / 1000;
      // the weather changes gently, over a few seconds
      const wx = st.wx, tg = st.wxTarget;
      let wxMoving = false;
      for (const k of Object.keys(CLEAR)) {
        const d = (tg[k] ?? 0) - wx[k];
        if (Math.abs(d) > 0.001) { wx[k] += st.reduced ? d : d * Math.min(1, dt * 0.8); wxMoving = true; }
      }
      const wind = windAt(t) * wx.windScale;
      const sky = skyState(h, st.sun);
      ambient.setWeather(wx);
      const flash = ambient.flash;
      fw.setWind(wind);
      // after the fireworks, the sky goes back to the real time
      if (st.fwNight && !fw.active && fw.glowA <= 0) {
        st.fwNight = false;
        clock.setCycle(st.cycleRate || 0);
        if (!st.cycleRate) clock.setTarget(st.hourTarget, { duration: 6, instant: st.reduced });
      }
      const fwGlow = fw.glowA > 0 ? fw.glow : null;
      if (st.scene && (!st.reduced || moving || st.dirty || wxMoving || fwGlow)) {
        st.scene.render(t, wind, st.reduced ? 0 : 1, sky, RIDGE, { ...wx, flash, tint: st.tint, fw: fwGlow });
        st.dirty = false;
      }
      if (st.scene) ambient.setLight(sky.day, st.reduced ? 0.6 : wind);
      stage.dataset.hour = h.toFixed(2);
      const p = periodForHour(h);
      if (p !== lastPeriod) {
        lastPeriod = p;
        stage.dataset.period = p;
        cbs.current.onPeriod?.(p);
      }
    };
    raf = requestAnimationFrame(frame);

    // dragging pans the picture where it is wider than the screen (phones)
    const down = (e) => {
      if (!st.lay.pannable || st.focus || e.button > 0) return;
      st.drag = { x: e.clientX, pan: st.pan, id: e.pointerId };
      st.dragged = false;
    };
    const move = (e) => {
      if (st.drag && e.pointerId === st.drag.id) {
        const dx = e.clientX - st.drag.x;
        if (Math.abs(dx) > 6) {
          if (!st.dragged) { st.dragged = true; stage.classList.add('dragging'); }
          st.pan = st.drag.pan + dx;
          layout();
          apply();
        }
        return;
      }
      if (st.reduced || st.focus || e.pointerType !== 'mouse') return;
      const { vw, vh, W, H } = st.lay;
      const sx = Math.min(18, (W - vw) / 2), sy = Math.min(14, (H - vh) / 2);
      st.par = { x: -((e.clientX / vw) - 0.5) * 2 * sx, y: -((e.clientY / vh) - 0.5) * 2 * sy };
      apply();
    };
    const up = () => {
      if (!st.drag) return;
      st.drag = null;
      stage.classList.remove('dragging');
      setTimeout(() => { st.dragged = false; }, 0);
    };
    const swallowDragClick = (e) => {
      if (st.dragged) { e.stopPropagation(); e.preventDefault(); }
    };
    const key = (e) => {
      if (st.focus || !st.entered || !st.lay.pannable) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        st.pan += e.key === 'ArrowLeft' ? 90 : -90;
        layout();
        apply();
      }
    };
    const resize = () => { layout(); apply(); };

    stage.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    stage.addEventListener('click', swallowDragClick, true);
    window.addEventListener('keydown', key);
    window.addEventListener('resize', resize);

    // now and then a flower twinkles, a hint that the picture is clickable
    const twinkle = setInterval(() => {
      if (!st.entered || st.focus || st.reduced || document.hidden) return;
      const vis = visibleSpots().filter(({ p }) => p.y < st.lay.vh - 120);
      const pick = vis[(Math.random() * vis.length) | 0];
      if (pick) ambient.burst(pick.p.x, pick.p.y, FLOWER_BY_KEY[pick.h.type]?.accent);
    }, 3200);

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      fw.destroy();
      clearInterval(twinkle);
      ambient.destroy();
      stage.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      stage.removeEventListener('click', swallowDragClick, true);
      window.removeEventListener('keydown', key);
      window.removeEventListener('resize', resize);
      if (engineRef.current === api) engineRef.current = null;
    };
  }, [engineRef]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (live !== false) return;
    engineRef.current?.setNight(night);
    // switching between the two photographs: the focused spot belongs to the other picture
    if (s.current.focus) engineRef.current?.unfocus();
  }, [night, live, engineRef]);

  // the sky moves towards the chosen hour: forward through sunsets and sunrises
  const firstHour = useRef(true);
  useEffect(() => {
    const st = s.current;
    st.hourTarget = hour;
    st.cycleRate = cycle ? 24 / 150 : 0; // a whole day in two and a half minutes
    if (st.fwNight) return; // the fireworks keep the night until they finish
    st.clock.setCycle(st.cycleRate);
    if (cycle) return;
    const instant = firstHour.current || reduced;
    firstHour.current = false;
    st.clock.setTarget(hour, { instant });
    st.dirty = true;
  }, [hour, cycle, reduced]);

  // New Year fireworks: night falls quickly for the show
  useEffect(() => {
    const st = s.current;
    if (!fireworks || !st.fw) return;
    const h = st.clock.hour;
    const dark = skyState(h, st.sun).day < 0.25;
    st.fwNight = true;
    st.clock.setCycle(0);
    if (!dark) st.clock.setTarget(22.4, { duration: reduced ? 0.01 : 3.5 });
    st.fw.start(fireworks.kind);
    st.dirty = true;
  }, [fireworks?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { s.current.fw?.setSound(sound.on, sound.volume); }, [sound.on, sound.volume]);

  // new sunrise / sunset times or season colours: draw again (matters with reduced motion)
  useEffect(() => { s.current.dirty = true; }, [sun, tint]);

  useEffect(() => {
    engineRef.current?.setReducedMotion(reduced);
  }, [reduced, engineRef]);

  const showTip = (e, h) => {
    const tip = tipRef.current;
    if (!tip) return;
    const r = e.currentTarget.getBoundingClientRect();
    tip.textContent = `${FLOWER_BY_KEY[h.type].name} ♡`;
    tip.style.transform = `translate(${r.left + r.width / 2}px, ${r.top - 6}px) translate(-50%, -100%)`;
    tip.classList.add('show');
  };
  const hideTip = () => tipRef.current?.classList.remove('show');

  return (
    <div className={`photo-stage ${live ? 'live' : ''}`} ref={stageRef}>
      <div className="photo-world" ref={worldRef} data-period={period}>
        <div className="photo-inner">
          <img className="photo-img day" src={gardenImage('day')} alt="" draggable="false" decoding="async" fetchpriority="high" />
          <img className={`photo-img night ${night ? 'on' : ''}`} src={gardenImage('night')} alt="" draggable="false" decoding="async" loading={night ? 'eager' : 'lazy'} />
          <div className="photo-grade" aria-hidden="true" />
          <canvas ref={glRef} className="photo-gl" aria-hidden="true" />
          <div className={`photo-glow sun ${night ? '' : 'on'}`} aria-hidden="true" />
          <div className={`photo-glow moon ${night ? 'on' : ''}`} aria-hidden="true" />
        </div>
        <div className="hotspots" role="group" aria-label="Flowers in the garden">
          {HOTSPOTS[set].map((h, i) => (
            <button
              key={`${set}-${i}`}
              type="button"
              className="hotspot"
              data-id={`${set}-${i}`}
              style={{ left: `${h.x}%`, top: `${h.y}%`, width: `${h.r * 2}%`, '--accent': FLOWER_BY_KEY[h.type].accent }}
              aria-label={`Visit this ${FLOWER_BY_KEY[h.type].name.toLowerCase()}`}
              onClick={() => engineRef.current?.focusSpot(h)}
              onMouseEnter={(e) => showTip(e, h)}
              onMouseLeave={hideTip}
              onFocus={(e) => showTip(e, h)}
              onBlur={hideTip}
            />
          ))}
        </div>
      </div>
      <canvas ref={fwRef} className="ambient-canvas fireworks-canvas" aria-hidden="true" />
      <canvas ref={canvasRef} className="ambient-canvas" aria-hidden="true" />
      <div className="photo-vignette" aria-hidden="true" />
      <div ref={tipRef} className="garden-tooltip" aria-hidden="true" />
    </div>
  );
}
