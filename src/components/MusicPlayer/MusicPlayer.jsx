import { useEffect, useRef, useState } from 'react';
import { PERIOD_INFO } from '../../data/environments.js';
import './MusicPlayer.css';

function Eq({ playing }) {
  return (
    <span className={`eq ${playing ? 'on' : ''}`} aria-hidden="true">
      <i /><i /><i /><i />
    </span>
  );
}

/** Garden Radio ♡ — a small floating player that never interrupts the garden. */
export default function MusicPlayer({ music, period, visible }) {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState(false);
  const ref = useRef(null);
  const { playing, track, prefs, playlist } = music;

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  return (
    <div className={`radio ${visible ? 'show' : ''}`} ref={ref}>
      <div className={`radio-bar ${playing ? 'playing' : ''}`}>
        <button type="button" className="radio-play" onClick={music.toggle} aria-label={playing ? 'Pause music' : 'Play music'} title={playing ? 'Pause' : 'Play'}>
          {playing
            ? <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="5" width="3.6" height="14" rx="1.2" /><rect x="13.9" y="5" width="3.6" height="14" rx="1.2" /></svg>
            : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" /></svg>}
        </button>
        <button type="button" className="radio-mute" onClick={music.toggleMute} aria-pressed={prefs.muted} aria-label={prefs.muted ? 'Unmute' : 'Mute'} title={prefs.muted ? 'Unmute' : 'Mute'}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" className="spk" />
            {prefs.muted || prefs.volume === 0
              ? <path d="M16 9.5l5 5M21 9.5l-5 5" className="wave" />
              : <><path d="M15.5 9a4 4 0 0 1 0 6" className="wave" /><path d="M18 6.5a7.5 7.5 0 0 1 0 11" className="wave" /></>}
          </svg>
        </button>
        <input
          type="range" min="0" max="1" step="0.01" className="radio-slider"
          value={prefs.muted ? 0 : prefs.volume}
          style={{ '--v': `${(prefs.muted ? 0 : prefs.volume) * 100}%` }}
          onChange={(e) => music.setVolume(Number(e.target.value))}
          aria-label="Volume"
        />
        <button type="button" className="radio-now-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="radio-panel" aria-label="Garden Radio: tracks and more controls" title="Tracks and more">
          <Eq playing={playing} />
          <span className="radio-now-text">
            <span className="radio-now-title">{track ? track.title : 'Garden Radio'}</span>
            <small>{playing ? 'Now playing…' : track ? 'Paused' : 'Tap play to begin'}</small>
          </span>
          <svg viewBox="0 0 24 24" className="radio-more-ico" aria-hidden="true"><path d="M4 7h16M4 12h10M4 17h7" /><circle cx="18" cy="16" r="2.3" /><path d="M20.3 16V9.5" /></svg>
        </button>
      </div>

      {open && (
        <div className="radio-panel glass-panel" id="radio-panel" role="region" aria-label="Garden Radio">
          <p className="radio-name">Garden Radio ♡</p>
          <div className="radio-now">
            <p className="radio-track">{track ? track.title : 'Not playing yet'}</p>
            <p className="radio-cat">{track ? track.category : 'Press play to begin'}{track && track.periods.includes(period) ? ` · lovely for the ${PERIOD_INFO[period].label.toLowerCase()}` : ''}</p>
          </div>
          <div className="radio-controls">
            <button type="button" className={`rc ${prefs.shuffle ? 'on' : ''}`} onClick={music.toggleShuffle} aria-pressed={prefs.shuffle} aria-label="Shuffle" title="Shuffle">⤮</button>
            <button type="button" className="rc rc-main" onClick={music.toggle} aria-label={playing ? 'Pause' : 'Play'}>{playing ? '❚❚' : '▶'}</button>
            <button type="button" className="rc" onClick={music.next} aria-label="Next track" title="Next track" disabled={!music.started}>⏭</button>
            <button type="button" className={`rc ${prefs.repeat ? 'on' : ''}`} onClick={music.toggleRepeat} aria-pressed={prefs.repeat} aria-label="Repeat playlist" title="Repeat playlist">↻</button>
          </div>
          <div className="radio-volume">
            <button type="button" className="rc small" onClick={music.toggleMute} aria-pressed={prefs.muted} aria-label={prefs.muted ? 'Unmute' : 'Mute'}>{prefs.muted || prefs.volume === 0 ? '🔇' : '🔊'}</button>
            <input type="range" min="0" max="1" step="0.01" value={prefs.muted ? 0 : prefs.volume} onChange={(e) => music.setVolume(Number(e.target.value))} aria-label="Volume" />
          </div>
          <label className="radio-toggle">
            <input type="checkbox" checked={prefs.timeBased} onChange={music.toggleTimeBased} />
            <span>Match music to the time of day</span>
          </label>
          <button type="button" className="radio-list-btn" onClick={() => setList((l) => !l)} aria-expanded={list}>
            {list ? 'Hide tracks' : 'Choose a track'} <span aria-hidden="true">{list ? '▴' : '▾'}</span>
          </button>
          {list && (
            <ul className="radio-list">
              {playlist.map((t) => (
                <li key={t.id}>
                  <button type="button" className={track?.id === t.id ? 'active' : ''} onClick={() => music.select(t.id)} aria-current={track?.id === t.id}>
                    <span className="rl-title">{t.title}</span>
                    <span className="rl-cat">{t.category}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="radio-note">Original music, composed live in your browser.</p>
        </div>
      )}
    </div>
  );
}
