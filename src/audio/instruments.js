/**
 * Synthesised instruments and nature sounds (Web Audio API).
 *
 * Everything is generated live — no samples — so Garden Radio's music is
 * original and needs no licence. Each voice creates short-lived nodes that
 * are garbage collected after they stop.
 */

export const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

const noiseCache = new WeakMap();
export function noiseBuffer(ctx) {
  let b = noiseCache.get(ctx);
  if (b) return b;
  b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  noiseCache.set(ctx, b);
  return b;
}

/** A soft hall reverb impulse response made of decaying noise. */
export function makeImpulse(ctx, seconds = 3, decay = 2.4) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}

function envGain(ctx, t, attack, peak, release, end) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, end + release);
  return g;
}

function osc(ctx, type, freq, t, stop, detune = 0) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.detune.setValueAtTime(detune, t);
  o.start(t);
  o.stop(stop);
  return o;
}

export const INSTRUMENTS = {
  /** Warm felt-piano tone: layered partials through a closing low-pass. */
  piano(ctx, out, t, f, dur, v) {
    const end = t + dur;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.006);
    g.gain.exponentialRampToValueAtTime(v * 0.32, t + 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, end + 1.8);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(7000, f * 7), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(260, f * 1.6), end + 1.6);
    for (const [m, type, a, det] of [[1, 'triangle', 1, 0], [2, 'sine', 0.32, 3], [3, 'sine', 0.1, -4], [1, 'sine', 0.5, 6]]) {
      const pg = ctx.createGain();
      pg.gain.value = a;
      osc(ctx, type, f * m, t, end + 2, det).connect(pg).connect(lp);
    }
    lp.connect(g).connect(out);
  },

  /** Electric-piano bell tone for lo-fi: gentle FM with tremolo. */
  rhodes(ctx, out, t, f, dur, v) {
    const end = t + dur;
    const g = envGain(ctx, t, 0.01, v, 1.2, end);
    const car = osc(ctx, 'sine', f, t, end + 1.4);
    const mod = osc(ctx, 'sine', f * 2, t, end + 1.4);
    const mg = ctx.createGain();
    mg.gain.setValueAtTime(f * 1.2, t);
    mg.gain.exponentialRampToValueAtTime(f * 0.08, t + 0.6);
    mod.connect(mg).connect(car.frequency);
    const trem = ctx.createGain();
    trem.gain.value = 0.85;
    const lfo = osc(ctx, 'sine', 4.2, t, end + 1.4);
    const lg = ctx.createGain();
    lg.gain.value = 0.15;
    lfo.connect(lg).connect(trem.gain);
    car.connect(trem).connect(g).connect(out);
  },

  /** Nylon-string pluck: bright attack that mellows quickly. */
  pluck(ctx, out, t, f, dur, v) {
    const end = t + Math.min(dur, 1.2);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, end + 0.9);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 2;
    lp.frequency.setValueAtTime(f * 9, t);
    lp.frequency.exponentialRampToValueAtTime(f * 1.3, t + 0.5);
    const a = osc(ctx, 'sawtooth', f, t, end + 1, 0);
    const b = osc(ctx, 'triangle', f * 2, t, end + 1, 4);
    const bg = ctx.createGain();
    bg.gain.value = 0.4;
    a.connect(lp);
    b.connect(bg).connect(lp);
    lp.connect(g).connect(out);
  },

  /** Music box: high sine with a glassy partial and short decay. */
  musicbox(ctx, out, t, f, dur, v) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
    const p = ctx.createGain();
    p.gain.value = 0.25;
    osc(ctx, 'sine', f, t, t + 1.7).connect(g);
    osc(ctx, 'sine', f * 4.01, t, t + 0.6).connect(p).connect(g);
    g.connect(out);
  },

  /** Soft breathy flute with delayed vibrato. */
  flute(ctx, out, t, f, dur, v) {
    const end = t + dur;
    const g = envGain(ctx, t, 0.09, v, 0.35, end);
    const o = osc(ctx, 'sine', f, t, end + 0.5);
    const vib = osc(ctx, 'sine', 5, t, end + 0.5);
    const vg = ctx.createGain();
    vg.gain.setValueAtTime(0, t);
    vg.gain.linearRampToValueAtTime(f * 0.006, t + 0.4);
    vib.connect(vg).connect(o.frequency);
    const h = osc(ctx, 'triangle', f * 2, t, end + 0.5);
    const hg = ctx.createGain();
    hg.gain.value = 0.08;
    h.connect(hg).connect(g);
    o.connect(g);
    const n = ctx.createBufferSource();
    n.buffer = noiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = f * 2;
    bp.Q.value = 6;
    const ng = ctx.createGain();
    ng.gain.value = 0.05;
    n.connect(bp).connect(ng).connect(g);
    n.start(t, Math.random());
    n.stop(end + 0.5);
    g.connect(out);
  },

  /** Slow, warm pad: detuned saws through a soft low-pass. */
  pad(ctx, out, t, f, dur, v) {
    const end = t + dur;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + Math.min(1.6, dur * 0.4));
    g.gain.setValueAtTime(v, end);
    g.gain.linearRampToValueAtTime(0.0001, end + 1.8);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = Math.min(1400, f * 3.5);
    lp.Q.value = 0.4;
    for (const det of [-9, 0, 8]) osc(ctx, 'sawtooth', f, t, end + 2, det).connect(lp);
    lp.connect(g).connect(out);
  },

  bass(ctx, out, t, f, dur, v) {
    const end = t + dur;
    const g = envGain(ctx, t, 0.02, v, 0.4, end);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    osc(ctx, 'triangle', f, t, end + 0.5).connect(lp);
    osc(ctx, 'sine', f, t, end + 0.5).connect(lp);
    lp.connect(g).connect(out);
  },
};

/* ------------------------------------------------------------------ drums */
export const DRUMS = {
  kick(ctx, out, t, v = 0.6) {
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    const g = ctx.createGain();
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 0.4);
  },
  snare(ctx, out, t, v = 0.22) {
    const n = ctx.createBufferSource();
    n.buffer = noiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1700;
    bp.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    n.connect(bp).connect(g).connect(out);
    n.start(t, Math.random());
    n.stop(t + 0.22);
  },
  hat(ctx, out, t, v = 0.06) {
    const n = ctx.createBufferSource();
    n.buffer = noiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    n.connect(hp).connect(g).connect(out);
    n.start(t, Math.random());
    n.stop(t + 0.06);
  },
};

/* ------------------------------------------------------------------ nature */

/** Continuous loops (wind, stream, vinyl). Returns a stop(time) function. */
export function startLoop(ctx, out, kind, level = 1) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx);
  src.loop = true;
  const g = ctx.createGain();
  const nodes = [src];
  const t = ctx.currentTime;
  if (kind === 'wind') {
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 480;
    bp.Q.value = 0.7;
    const lfo = osc(ctx, 'sine', 0.07, t, t + 3600);
    const lg = ctx.createGain();
    lg.gain.value = 260;
    lfo.connect(lg).connect(bp.frequency);
    g.gain.value = 0.05 * level;
    const alfo = osc(ctx, 'sine', 0.045, t, t + 3600);
    const ag = ctx.createGain();
    ag.gain.value = 0.035 * level;
    alfo.connect(ag).connect(g.gain);
    src.connect(bp).connect(g);
    nodes.push(lfo, alfo);
  } else if (kind === 'stream') {
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1500;
    bp.Q.value = 0.35;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 500;
    const lfo = osc(ctx, 'sine', 0.31, t, t + 3600);
    const lg = ctx.createGain();
    lg.gain.value = 400;
    lfo.connect(lg).connect(bp.frequency);
    g.gain.value = 0.045 * level;
    src.connect(bp).connect(hp).connect(g);
    nodes.push(lfo);
  } else if (kind === 'vinyl') {
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 2500;
    g.gain.value = 0.008 * level;
    src.connect(hp).connect(g);
  }
  g.connect(out);
  src.start(t, Math.random());
  return (when = ctx.currentTime) => {
    for (const n of nodes) {
      try { n.stop(when); } catch { /* already stopped */ }
    }
  };
}

/** A short songbird phrase. */
export function birdChirp(ctx, out, t, level = 1) {
  const base = 2600 + Math.random() * 2200;
  const notes = 2 + Math.floor(Math.random() * 4);
  for (let i = 0; i < notes; i++) {
    const st = t + i * (0.09 + Math.random() * 0.06);
    const o = ctx.createOscillator();
    o.type = 'sine';
    const f0 = base * (0.85 + Math.random() * 0.3);
    o.frequency.setValueAtTime(f0, st);
    o.frequency.exponentialRampToValueAtTime(f0 * (Math.random() < 0.5 ? 1.35 : 0.75), st + 0.07);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, st);
    g.gain.exponentialRampToValueAtTime(0.025 * level, st + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, st + 0.085);
    o.connect(g).connect(out);
    o.start(st);
    o.stop(st + 0.1);
  }
}

/** Night crickets: a soft pulsed trill. */
export function cricket(ctx, out, t, level = 1) {
  const o = ctx.createOscillator();
  o.type = 'sine';
  o.frequency.value = 4300 + Math.random() * 500;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  for (let i = 0; i < 3; i++) {
    const st = t + i * 0.045;
    g.gain.exponentialRampToValueAtTime(0.012 * level, st + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, st + 0.035);
  }
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + 0.2);
}

/** Crackle pops for lo-fi tracks. */
export function crackle(ctx, out, t) {
  const n = ctx.createBufferSource();
  n.buffer = noiseBuffer(ctx);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.03 + Math.random() * 0.03, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.012);
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 3000;
  n.connect(hp).connect(g).connect(out);
  n.start(t, Math.random());
  n.stop(t + 0.02);
}
