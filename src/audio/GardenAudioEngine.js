/**
 * GardenAudioEngine — the sound system behind Garden Radio.
 *
 * Signal path:  track players → dry bus ┐
 *                             → reverb ─┴→ master volume → compressor → speakers
 *
 * Supports generative tracks (src/audio/compose.js) and optional audio files
 * (lazy-loaded HTMLAudioElement). Switching tracks crossfades smoothly; a
 * track that fails to load reports an error so the playlist can skip it.
 * The AudioContext is only created after a visitor gesture (autoplay rules).
 */
import { GenerativePlayer } from './compose.js';
import { makeImpulse } from './instruments.js';

class FilePlayer {
  constructor(engine, track) {
    this.engine = engine;
    this.track = track;
    this.ctx = engine.ctx;
    this.ended = false;
    this.stopped = false;
  }

  start(fadeIn = 3) {
    const ctx = this.ctx;
    const el = new Audio();
    el.crossOrigin = 'anonymous';
    el.preload = 'auto';
    el.src = this.track.src; // set only now: files load lazily, when first played
    this.el = el;
    const src = ctx.createMediaElementSource(el);
    this.out = ctx.createGain();
    this.out.gain.setValueAtTime(0.0001, ctx.currentTime);
    this.out.gain.linearRampToValueAtTime(this.track.gain ?? 1, ctx.currentTime + fadeIn);
    src.connect(this.out).connect(this.engine.dry);
    el.addEventListener('error', () => this.onError?.(new Error(`Could not load ${this.track.src}`)));
    el.addEventListener('ended', () => { if (!this.ended) { this.ended = true; this.onEnded?.(); } });
    // begin the crossfade into the next track a few seconds before the end
    el.addEventListener('timeupdate', () => {
      if (!this.ended && el.duration && el.duration - el.currentTime < this.engine.crossfade) {
        this.ended = true;
        this.onEnded?.();
      }
    });
    el.play().catch((e) => this.onError?.(e));
  }

  pause() { this.el?.pause(); }
  resume() { if (!this.stopped) this.el?.play().catch(() => {}); }

  fadeOut(dur = 3) {
    if (this.stopped || !this.out) { this.stop(); return; }
    const t = this.ctx.currentTime;
    this.out.gain.cancelScheduledValues(t);
    this.out.gain.setValueAtTime(Math.max(0.0001, this.out.gain.value), t);
    this.out.gain.linearRampToValueAtTime(0.0001, t + dur);
    setTimeout(() => this.stop(), dur * 1000 + 200);
  }

  stop() {
    if (this.stopped) return;
    this.stopped = true;
    if (this.el) {
      this.el.pause();
      this.el.removeAttribute('src');
      this.el.load();
    }
    try { this.out?.disconnect(); } catch { /* ignore */ }
  }
}

export class GardenAudioEngine {
  constructor() {
    this.ctx = null;
    this.current = null;
    this.volume = 0.6;
    this.muted = false;
    this.crossfade = 4;
    this.onTrackEnd = null;
    this.onTrackError = null;
  }

  static get supported() {
    return typeof window !== 'undefined' && !!(window.AudioContext || window.webkitAudioContext);
  }

  /** Must be called from a user gesture. Safe to call repeatedly. */
  init() {
    if (this.ctx) return this.ctx.resume();
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) throw new Error('Web Audio is not supported in this browser');
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : this.volume;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 3;
    this.master.connect(comp).connect(ctx.destination);
    this.dry = ctx.createGain();
    this.dry.connect(this.master);
    const conv = ctx.createConvolver();
    conv.buffer = makeImpulse(ctx);
    this.reverb = ctx.createGain();
    this.reverb.gain.value = 0.9;
    this.reverb.connect(conv).connect(this.master);
    return ctx.resume();
  }

  play(track, { crossfade = this.crossfade } = {}) {
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    const old = this.current;
    const player = track.type === 'file' ? new FilePlayer(this, track) : new GenerativePlayer(this, track);
    player.onEnded = () => { if (this.current === player) this.onTrackEnd?.(track); };
    player.onError = (err) => { if (this.current === player) this.onTrackError?.(track, err); };
    this.current = player;
    try {
      player.start(old ? crossfade : 2);
    } catch (err) {
      this.onTrackError?.(track, err);
    }
    if (old) old.fadeOut(crossfade);
  }

  pause() {
    if (!this.ctx) return;
    this.current?.pause?.();
    this.ctx.suspend();
  }

  resume() {
    if (!this.ctx) return;
    this.ctx.resume();
    this.current?.resume?.();
  }

  get paused() {
    return !this.ctx || this.ctx.state !== 'running';
  }

  setVolume(v) {
    this.volume = v;
    this.applyGain();
  }

  setMuted(m) {
    this.muted = m;
    this.applyGain();
  }

  applyGain() {
    if (!this.master) return;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(this.muted ? 0 : this.volume, t, 0.08);
  }

  stop() {
    this.current?.fadeOut(1.5);
    this.current = null;
  }
}
