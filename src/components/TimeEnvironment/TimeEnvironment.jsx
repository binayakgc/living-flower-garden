import { useEffect, useRef, useState } from 'react';
import { PERIODS, PERIOD_INFO } from '../../data/environments.js';
import './TimeEnvironment.css';

/** Choose Automatic (follows your clock) or a specific time of day. */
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

  const info = PERIOD_INFO[period];
  const options = [{ key: 'auto', label: 'Automatic', icon: '🕰️', note: 'Follows your local time' }, ...PERIODS.map((p) => ({ key: p, label: PERIOD_INFO[p].label, icon: PERIOD_INFO[p].icon }))];

  return (
    <div className="time-env" ref={ref}>
      <button type="button" className="glass-pill time-btn" onClick={() => setOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={open} aria-label={`Time of day: ${mode === 'auto' ? 'automatic, ' : ''}${info.label}. Change`}>
        <span aria-hidden="true">{info.icon}</span>
        <span className="time-label">{info.label}</span>
        {mode === 'auto' && <span className="time-auto">auto</span>}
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
