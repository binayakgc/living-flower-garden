/**
 * Generative composer — turns a track "preset" into gentle music in real time.
 *
 * A preset describes tempo, key, scale, a chord progression and which
 * instruments play chords, arpeggios, melody, bass, drums and nature sounds.
 * Bars are scheduled slightly ahead of time with a look-ahead timer so
 * playback is sample-accurate. Each track is seeded by its id, so it keeps a
 * consistent character while its melodies keep evolving.
 */
import { INSTRUMENTS, DRUMS, midiToFreq, startLoop, birdChirp, cricket, crackle } from './instruments.js';
import { rng, hashString } from '../utils/random.js';

const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  minor: [0, 2, 3, 5, 7, 8, 10],
};

function degreeToMidi(root, scale, deg) {
  const n = scale.length;
  const oct = Math.floor(deg / n);
  const idx = ((deg % n) + n) % n;
  return root + oct * 12 + scale[idx];
}

export class GenerativePlayer {
  constructor(engine, track) {
    const ctx = engine.ctx;
    this.ctx = ctx;
    this.engine = engine;
    this.track = track;
    this.p = { meter: 4, swing: 0, density: 0.6, gain: 1, reverb: 0.4, octave: 0, ...track.preset };
    this.scale = SCALES[this.p.scale] || SCALES.major;
    this.r = rng(hashString(track.id));
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.level = ctx.createGain();
    this.level.gain.value = this.p.gain;
    this.out.connect(this.level);
    this.level.connect(engine.dry);
    this.send = ctx.createGain();
    this.send.gain.value = this.p.reverb;
    this.level.connect(this.send).connect(engine.reverb);
    this.bar = 0;
    this.melodyDeg = 7;
    this.loops = [];
    this.ended = false;
    this.stopped = false;
  }

  get barDur() {
    return (60 / this.p.bpm) * this.p.meter;
  }

  start(fadeIn = 3) {
    const ctx = this.ctx;
    const t = ctx.currentTime;
    this.startTime = t;
    this.nextBar = t + 0.08;
    this.nextNature = t + 1 + this.r() * 2;
    this.out.gain.setValueAtTime(0.0001, t);
    this.out.gain.linearRampToValueAtTime(1, t + Math.max(0.05, fadeIn));
    const nat = this.p.nature || {};
    if (nat.wind) this.loops.push(startLoop(ctx, this.out, 'wind', nat.wind));
    if (nat.stream) this.loops.push(startLoop(ctx, this.out, 'stream', nat.stream));
    if (this.p.drums === 'lofi') this.loops.push(startLoop(ctx, this.out, 'vinyl', 1));
    this.timer = setInterval(() => this.tick(), 80);
    this.tick();
  }

  tick() {
    if (this.stopped) return;
    const ctx = this.ctx;
    const ahead = typeof document !== 'undefined' && document.hidden ? 3 : 0.7;
    if (this.p.melodicBars !== 0) {
      while (this.nextBar < ctx.currentTime + ahead) {
        this.scheduleBar(this.nextBar);
        this.nextBar += this.barDur;
        this.bar++;
      }
    }
    const nat = this.p.nature || {};
    while (this.nextNature < ctx.currentTime + ahead) {
      const t = this.nextNature;
      if (nat.birds && this.r() < nat.birds) birdChirp(ctx, this.out, t, 0.9);
      if (nat.crickets && this.r() < nat.crickets) cricket(ctx, this.out, t, 0.9);
      if (this.p.drums === 'lofi' && this.r() < 0.5) crackle(ctx, this.out, t);
      this.nextNature += 0.6 + this.r() * 2.2;
    }
    const dur = this.track.duration || 180;
    if (!this.ended && ctx.currentTime - this.startTime > dur) {
      this.ended = true;
      this.onEnded?.();
    }
  }

  scheduleBar(t) {
    const { ctx, out, p, r, scale } = this;
    const I = INSTRUMENTS;
    const beat = 60 / p.bpm;
    const root = p.key + p.octave * 12;
    const deg = p.progression[this.bar % p.progression.length];
    const chordDegs = [deg, deg + 2, deg + 4, ...(p.sevenths ? [deg + 6] : [])];
    const chord = chordDegs.map((d) => degreeToMidi(root, scale, d));
    const sw = (i) => (i % 2 ? p.swing * beat * 0.5 : 0); // swing on off-beats
    const hum = () => (r() - 0.5) * 0.012; // human timing
    const vel = (v) => v * (0.85 + r() * 0.3);
    const bd = this.barDur;

    // chords
    switch (p.chords) {
      case 'pad':
        for (const m of chord) I.pad(ctx, out, t, midiToFreq(m - 12), bd * 1.05, 0.035);
        break;
      case 'piano': {
        // gentle broken chord, one note per beat with the root held
        I.piano(ctx, out, t + hum(), midiToFreq(chord[0] - 12), bd, vel(0.16));
        for (let b = 0; b < p.meter; b++) {
          const m = chord[(b % (chord.length - 1)) + 1];
          I.piano(ctx, out, t + b * beat + hum(), midiToFreq(m), beat * 1.6, vel(b === 0 ? 0.11 : 0.08));
        }
        break;
      }
      case 'rhodes':
        for (const [b, v] of [[0, 0.09], [2.5, 0.06]]) {
          if (b >= p.meter) continue;
          chord.forEach((m, i) => I.rhodes(ctx, out, t + b * beat + i * 0.012 + sw(1) * (b % 1 ? 1 : 0), midiToFreq(m), beat * 1.4, vel(v)));
        }
        break;
      case 'pluck':
        chord.forEach((m, i) => I.pluck(ctx, out, t + i * 0.028 + hum(), midiToFreq(m - 12), beat * 2, vel(0.07)));
        for (let b = 1; b < p.meter; b++) {
          const m = chord[(b + 1) % chord.length];
          I.pluck(ctx, out, t + b * beat + hum(), midiToFreq(m), beat, vel(0.05));
        }
        break;
      default:
        break;
    }

    // arpeggio
    if (p.arp) {
      const steps = p.meter * 2;
      const pattern = p.arpPattern || [0, 1, 2, 3, 2, 1, 0, 2];
      for (let i = 0; i < steps; i++) {
        if (r() > p.density + 0.25) continue;
        const m = chord[pattern[i % pattern.length] % chord.length] + 12 * (p.arpOctave ?? 1);
        I[p.arp](ctx, out, t + i * beat * 0.5 + sw(i) + hum(), midiToFreq(m), beat * 0.9, vel(p.arp === 'musicbox' ? 0.05 : 0.05));
      }
    }

    // melody: a wandering phrase over the chord, with breathing space
    if (p.melody && r() < (p.melodyChance ?? 0.7)) {
      const steps = p.meter * 2;
      for (let i = 0; i < steps; i++) {
        if (r() > p.density * 0.6) continue;
        const step = [-2, -1, -1, 0, 1, 1, 2][Math.floor(r() * 7)];
        this.melodyDeg = Math.max(4, Math.min(13, this.melodyDeg + step));
        // lean onto chord tones on strong beats
        let d = this.melodyDeg;
        if (i % 4 === 0) d = chordDegs.reduce((a, c) => (Math.abs(c + 7 - d) < Math.abs(a - d) ? c + 7 : a), d);
        const m = degreeToMidi(root, scale, d) + 12;
        const len = beat * (r() < 0.3 ? 1.5 : 0.8);
        I[p.melody](ctx, out, t + i * beat * 0.5 + sw(i) + hum(), midiToFreq(m), len, vel(p.melody === 'flute' ? 0.045 : 0.07));
      }
    }

    // bass
    if (p.bass) {
      I.bass(ctx, out, t, midiToFreq(chord[0] - 24), beat * 1.8, 0.14);
      if (p.meter === 4) I.bass(ctx, out, t + beat * 2 + sw(1), midiToFreq(chord[r() < 0.5 ? 0 : 2] - 24), beat * 1.5, 0.1);
    }

    // drums
    if (p.drums === 'lofi') {
      DRUMS.kick(ctx, out, t, 0.42);
      DRUMS.kick(ctx, out, t + beat * 2.5 + sw(1), 0.3);
      DRUMS.snare(ctx, out, t + beat, 0.12);
      DRUMS.snare(ctx, out, t + beat * 3, 0.12);
      for (let i = 0; i < 8; i++) DRUMS.hat(ctx, out, t + i * beat * 0.5 + sw(i), i % 2 ? 0.025 : 0.04);
    } else if (p.drums === 'brush') {
      for (let i = 0; i < p.meter; i++) DRUMS.hat(ctx, out, t + i * beat, 0.025);
      DRUMS.kick(ctx, out, t, 0.2);
    }
  }

  fadeOut(dur = 3) {
    if (this.stopped) return;
    const t = this.ctx.currentTime;
    const g = this.out.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(Math.max(0.0001, g.value), t);
    g.linearRampToValueAtTime(0.0001, t + dur);
    clearTimeout(this.fadeTimer);
    this.fadeTimer = setTimeout(() => this.stop(), dur * 1000 + 300);
  }

  stop() {
    if (this.stopped) return;
    this.stopped = true;
    clearInterval(this.timer);
    for (const s of this.loops) s();
    setTimeout(() => {
      try { this.level.disconnect(); this.send.disconnect(); } catch { /* ignore */ }
    }, 2500);
  }
}
