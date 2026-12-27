import { useEffect, useRef, useState } from 'react';
import { PERIODS, PERIOD_INFO } from '../../data/environments.js';
import './TimeEnvironment.css';

const Sun = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="te-ico sun">
    <circle cx="12" cy="12" r="4.6" />
    {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
      <rect key={a} x="11.1" y="1.6" width="1.8" height="3.6" rx="0.9" transform={`rotate(${a} 12 12)`} />
    ))}
  </svg>
);
const Moon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="te-ico moon">
    <path d="M15.5 3.5a8.6 8.6 0 1 0 5 15.2A7.2 7.2 0 0 1 15.5 3.5z" />
  </svg>
);

/**
 * Day / Night switch (as in the design), plus a menu that keeps the full
 * choice: Automatic (follows your clock), Morning, Afternoon, Evening, Night.
 */
export default function TimeEnvironment({ mode, period, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  const isNight = period === 'night';
  const options = [
    { key: 'auto', label: 'Automatic', icon: '🕰️', note: 'Follows your local time' },
    { key: 'cycle', label: 'Watch a day go by', icon: '🌅', note: 'Sunrise to starlight in 2½ minutes' },
    ...PERIODS.map((p) => ({ key: p, label: PERIOD_INFO[p].label, icon: PERIOD_INFO[p].icon }))];

  return (
    <div className="time-env" ref={ref}>
      <div className="daynight glass-pill" role="group" aria-label="Day or night">
        <button type="button" className={!isNight ? 'on' : ''} aria-pressed={!isNight} onClick={() => onChange(isNight || mode === 'auto' || mode === 'cycle' ? 'afternoon' : mode)}>
          <Sun /> <span>Day</span>
        </button>
        <button type="button" className={isNight ? 'on' : ''} aria-pressed={isNight} onClick={() => onChange('night')}>
          <Moon /> <span>Night</span>
        </button>
      </div>
      <button
        type="button" className={`glass-pill icon-btn te-more ${mode === 'auto' || mode === 'cycle' ? 'is-auto' : ''}`}
        onClick={() => setOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={open}
        aria-label={`Time of day: ${mode === 'auto' ? 'automatic, ' : mode === 'cycle' ? 'watching a day go by, ' : ''}${PERIOD_INFO[period].label}. More choices`}
        title={mode === 'auto' ? `Automatic · ${PERIOD_INFO[period].label}` : mode === 'cycle' ? `A day going by · ${PERIOD_INFO[period].label}` : PERIOD_INFO[period].label}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="te-ico clock"><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>
      </button>
      {open && (
        <ul className="time-menu glass-panel" role="listbox" aria-label="Choose the garden's time of day">
          {options.map((o) => (
            <li key={o.key}>
              <button
                type="button" role="option" aria-selected={mode === o.key}
                className={mode === o.key ? 'active' : ''}
                onClick={() => { onChange(o.key); setOpen(false); }}
              >
                <span aria-hidden="true">{o.icon}</span>
                <span>{o.label}{o.note && <small>{o.note}</small>}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
