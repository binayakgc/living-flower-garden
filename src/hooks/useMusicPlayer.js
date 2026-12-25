import { useCallback, useEffect, useRef, useState } from 'react';
import { GardenAudioEngine } from '../audio/GardenAudioEngine.js';
import { PLAYLIST, TRACK_BY_ID } from '../data/musicPlaylist.js';
import { chooseNext } from '../utils/playlist.js';
import { loadPref, savePref } from '../utils/storage.js';

/**
 * Garden Radio state + controls. Music only starts after a visitor gesture
 * (start()), keeps playing while flowers are explored, advances automatically
 * with crossfades and never repeats a track until the playlist is explored.
 */
export function useMusicPlayer(period) {
  const engineRef = useRef(null);
  const [prefs, setPrefs] = useState(() => ({
    volume: 0.6, muted: false, shuffle: true, repeat: true, timeBased: true, enabled: true,
    ...loadPref('music', {}),
  }));
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [trackId, setTrackId] = useState(null);
  const [notice, setNotice] = useState('');
  const playedRef = useRef([]);
  const stateRef = useRef({});
  stateRef.current = { prefs, period, trackId };
  const failuresRef = useRef(0);

  useEffect(() => savePref('music', prefs), [prefs]);

  const engine = () => {
    if (!engineRef.current) engineRef.current = new GardenAudioEngine();
    return engineRef.current;
  };

  const playTrack = useCallback((track) => {
    if (!track) return;
    const e = engine();
    e.play(track);
    playedRef.current = playedRef.current.includes(track.id) ? playedRef.current : [...playedRef.current, track.id];
    setTrackId(track.id);
    setPlaying(true);
  }, []);

  const advance = useCallback(() => {
    const { prefs: p, period: per, trackId: cur } = stateRef.current;
    const { track, played } = chooseNext(PLAYLIST, {
      currentId: cur, played: playedRef.current, shuffle: p.shuffle, repeat: p.repeat, period: per, timeBased: p.timeBased,
    });
    playedRef.current = played;
    if (track) {
      engine().play(track);
      setTrackId(track.id);
      setPlaying(true);
    } else {
      engine().stop();
      setPlaying(false);
      setNotice('You’ve heard the whole playlist ♡ Turn on repeat to keep listening.');
    }
  }, []);

  // wire engine callbacks once
  useEffect(() => {
    const e = engine();
    e.onTrackEnd = () => { failuresRef.current = 0; advance(); };
    e.onTrackError = (track) => {
      failuresRef.current += 1;
      setNotice(`“${track.title}” couldn’t be played, so Garden Radio skipped it.`);
      if (failuresRef.current < PLAYLIST.length) advance();
      else setPlaying(false);
    };
    return () => { e.stop(); };
  }, [advance]);

  // apply volume / mute
  useEffect(() => {
    const e = engineRef.current;
    if (!e) return;
    e.setVolume(prefs.volume);
    e.setMuted(prefs.muted);
  }, [prefs.volume, prefs.muted]);

  /** Call from a click/tap (browser autoplay rules). */
  const start = useCallback(async (force = false) => {
    if (!GardenAudioEngine.supported) {
      setNotice('Your browser doesn’t support Web Audio, so Garden Radio is resting.');
      return;
    }
    const e = engine();
    try {
      await e.init();
    } catch {
      setNotice('Garden Radio couldn’t start on this device.');
      return;
    }
    e.setVolume(stateRef.current.prefs.volume);
    e.setMuted(stateRef.current.prefs.muted);
    setStarted(true);
    if (!force && !stateRef.current.prefs.enabled) return;
    const { track, played } = chooseNext(PLAYLIST, { played: [], shuffle: true, repeat: true, period: stateRef.current.period, timeBased: true });
    playedRef.current = played;
    e.play(track);
    setTrackId(track.id);
    setPlaying(true);
  }, []);

  // when the time of day changes, glide into a track that suits it
  const lastPeriod = useRef(period);
  useEffect(() => {
    if (lastPeriod.current === period) return;
    lastPeriod.current = period;
    const cur = TRACK_BY_ID[stateRef.current.trackId];
    if (playing && prefs.timeBased && cur && !cur.periods.includes(period)) advance();
  }, [period, playing, prefs.timeBased, advance]);

  const toggle = useCallback(async () => {
    const e = engine();
    if (!started) { await start(true); setPrefs((p) => ({ ...p, enabled: true })); return; }
    if (!trackId) { advance(); setPrefs((p) => ({ ...p, enabled: true })); return; }
    if (playing) { e.pause(); setPlaying(false); setPrefs((p) => ({ ...p, enabled: false })); }
    else { e.resume(); setPlaying(true); setPrefs((p) => ({ ...p, enabled: true })); }
  }, [started, playing, trackId, start, advance]);

  const select = useCallback(async (id) => {
    if (!started) await engine().init().then(() => setStarted(true)).catch(() => {});
    engine().resume();
    playTrack(TRACK_BY_ID[id]);
  }, [started, playTrack]);

  const next = useCallback(() => {
    if (!started) return;
    engine().resume();
    advance();
  }, [started, advance]);

  const update = (patch) => setPrefs((p) => ({ ...p, ...patch }));

  return {
    started, playing, track: trackId ? TRACK_BY_ID[trackId] : null, playlist: PLAYLIST,
    prefs, start, toggle, next, select, notice, clearNotice: () => setNotice(''),
    setVolume: (v) => update({ volume: v, muted: v === 0 ? prefs.muted : false }),
    toggleMute: () => update({ muted: !prefs.muted }),
    toggleShuffle: () => update({ shuffle: !prefs.shuffle }),
    toggleRepeat: () => update({ repeat: !prefs.repeat }),
    toggleTimeBased: () => update({ timeBased: !prefs.timeBased }),
  };
}
