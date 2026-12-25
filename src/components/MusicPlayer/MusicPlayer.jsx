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
      <button type="button" className={`radio-fab ${playing ? 'playing' : ''}`} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="radio-panel" aria-label="Garden Radio controls" title={track ? `Garden Radio · ${track.title}` : 'Garden Radio'}>
        <svg viewBox="0 0 24 24" aria-hidden="true" className="radio-note-ico"><path d="M9 17.5V6l10-2v11.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><circle cx="6.6" cy="17.6" r="2.6" fill="currentColor" /><circle cx="16.6" cy="15.6" r="2.6" fill="currentColor" /></svg>
        <Eq playing={playing} />
      </button>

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
