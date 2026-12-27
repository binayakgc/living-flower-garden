import { useEffect, useState } from 'react';
import TimeEnvironment from '../TimeEnvironment/TimeEnvironment.jsx';
import { loadPref, savePref } from '../../utils/storage.js';
import './Navigation.css';

function BloomMark() {
  return (
    <svg viewBox="0 0 48 48" className="brand-mark" aria-hidden="true">
      <g transform="translate(24 21)" fill="none" stroke="currentColor" strokeWidth="1.6">
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} rx="5.5" ry="10" transform={`rotate(${a}) translate(0 -8)`} />
        ))}
        <circle r="3.2" />
      </g>
      <path d="M24 33 Q22 40 25 46" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

/** Easy reading: bigger, plainer, higher-contrast text. On by default when the system asks for more contrast. */
function useEasyRead() {
  const [on, setOn] = useState(() => loadPref('easyRead', null) ?? !!window.matchMedia?.('(prefers-contrast: more)').matches);
  useEffect(() => { document.documentElement.classList.toggle('easy-read', on); }, [on]);
  return [on, () => setOn((v) => { savePref('easyRead', !v); return !v; })];
}

export default function Navigation({ timeMode, period, onTimeChange, visible }) {
  const [about, setAbout] = useState(false);
  const [easy, toggleEasy] = useEasyRead();
  useEffect(() => {
    if (!about) return undefined;
    const esc = (e) => e.key === 'Escape' && setAbout(false);
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [about]);

  return (
    <>
      <header className={`brand ${visible ? 'show' : ''}`}>
        <BloomMark />
        <div>
          <p className="brand-name">Flower Garden</p>
          <p className="brand-sub">Discover. Feel. Be Happy. ♡</p>
        </div>
      </header>
      <nav className={`top-controls ${visible ? 'show' : ''}`} aria-label="Garden settings">
        <TimeEnvironment mode={timeMode} period={period} onChange={onTimeChange} />
        <button type="button" className="glass-pill icon-btn read-btn" onClick={toggleEasy} aria-pressed={easy}
          aria-label="Easy reading: bigger, clearer text" title={easy ? 'Easy reading is on' : 'Easy reading: bigger, clearer text'}>Aa</button>
        <button type="button" className="glass-pill icon-btn info-btn" onClick={() => setAbout(true)} aria-label="About this garden">i</button>
      </nav>
      {about && (
        <div className="about-backdrop" onClick={() => setAbout(false)}>
          <div className="about glass-panel" role="dialog" aria-modal="true" aria-labelledby="about-title" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="about-close" onClick={() => setAbout(false)} aria-label="Close" autoFocus>×</button>
            <h2 id="about-title">A little garden of happiness</h2>
            <p className="about-quote">“Just like flowers, everyone blooms in their own time.”</p>
            <ul>
              <li><strong>Wander</strong> — on narrow screens, drag the garden or use the ← → keys to look around.</li>
              <li><strong>Visit a flower</strong> — click any flower in the garden (it glows when you point at it), or use the Flower Collection.</li>
              <li><strong>Daily messages</strong> — every flower has a new message each day, the same for everyone (it changes at 00:00 UTC).</li>
              <li><strong>Little reminders</strong> — ask a flower for another reminder; these are yours alone to discover.</li>
              <li><strong>Garden Radio ♡</strong> — original music, composed live in your browser.</li>
              <li><strong>Time of day</strong> — the garden follows your clock, or pick morning, afternoon, evening or night.</li>
            </ul>
            <p className="about-small">The garden and flower images were created with AI image generation for this site; the petals, fireflies and music are made live in your browser. No accounts, no tracking — your preferences stay on this device.</p>
          </div>
        </div>
      )}
    </>
  );
}
