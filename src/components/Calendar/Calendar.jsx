import { useEffect, useMemo, useRef, useState } from 'react';
import { describe, formatTemp } from '../../weather/conditions.js';
import { useFitToScreen } from '../Weather/WeatherMenu.jsx';
import './Calendar.css';

const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** First day of the week for the visitor's locale (Monday in most places, Sunday in some). */
function weekStart() {
  try {
    const loc = new Intl.Locale(navigator.language);
    const info = loc.getWeekInfo?.() || loc.weekInfo;
    if (info?.firstDay) return info.firstDay % 7; // 1 = Monday … 7 = Sunday
    return ['US', 'CA', 'JP', 'BR', 'IN', 'PH', 'IL', 'MX'].includes(loc.maximize().region) ? 0 : 1;
  } catch {
    return 1;
  }
}

const SPECIAL = { '12-31': { icon: '🎆', name: "New Year's Eve" }, '01-01': { icon: '🎉', name: "New Year's Day" }, '02-14': { icon: '💝', name: "Valentine's Day" } };

/**
 * A see-through calendar that opens from the date in the greeting card. The
 * next week's forecast is shown on its days. Close it with the × or Escape.
 */
export default function Calendar({ weather, onClose }) {
  const today = new Date();
  const [view, setView] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const closeRef = useRef(null);
  const start = useMemo(weekStart, []);

  const boxRef = useRef(null);
  useFitToScreen(boxRef);
  useEffect(() => {
    const opener = document.activeElement;
    closeRef.current?.focus();
    const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', esc, true);
    return () => { window.removeEventListener('keydown', esc, true); opener?.focus?.(); };
  }, [onClose]);

  const forecast = useMemo(() => Object.fromEntries((weather?.days || []).map((d) => [d.date, d])), [weather?.days]);
  const y = view.getFullYear(), m = view.getMonth();
  const lead = (new Date(y, m, 1).getDay() - start + 7) % 7;
  const daysIn = new Date(y, m + 1, 0).getDate();
  const cells = [...Array(lead).fill(null), ...Array.from({ length: daysIn }, (_, i) => new Date(y, m, i + 1))];
  while (cells.length % 7) cells.push(null);
  const names = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 7 + ((start + i) % 7)).toLocaleDateString(undefined, { weekday: 'narrow' }));
  const longNames = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 7 + ((start + i) % 7)).toLocaleDateString(undefined, { weekday: 'long' }));
  const title = view.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const isThisMonth = y === today.getFullYear() && m === today.getMonth();
  const step = (n) => setView(new Date(y, m + n, 1));

  return (
    <div ref={boxRef} className="calendar" role="dialog" aria-label={`Calendar, ${title}`}>
      <button ref={closeRef} type="button" className="cal-close" onClick={onClose} aria-label="Close calendar">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      <div className="cal-head">
        <button type="button" className="cal-nav" onClick={() => step(-1)} aria-label="Previous month">‹</button>
        <h2 className="cal-title" aria-live="polite">{title}</h2>
        <button type="button" className="cal-nav" onClick={() => step(1)} aria-label="Next month">›</button>
      </div>
      <table className="cal-grid">
        <thead>
          <tr>{names.map((n, i) => <th key={i} scope="col"><abbr title={longNames[i]}>{n}</abbr></th>)}</tr>
        </thead>
        <tbody>
          {Array.from({ length: cells.length / 7 }, (_, r) => (
            <tr key={r}>
              {cells.slice(r * 7, r * 7 + 7).map((d, i) => {
                if (!d) return <td key={i} />;
                const key = iso(d);
                const f = forecast[key];
                const special = SPECIAL[key.slice(5)];
                const isToday = key === iso(today);
                const fd = f ? describe(f.code) : null;
                const label = [
                  d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }),
                  isToday && 'today', special?.name,
                  f && `${fd.text}, ${formatTemp(f.max, weather.fahrenheit)} high${f.ppMax >= 30 ? `, ${f.ppMax}% chance of rain` : ''}`,
                ].filter(Boolean).join(', ');
                return (
                  <td key={i}>
                    <div className={`cal-day ${isToday ? 'today' : ''} ${f ? 'has-wx' : ''}`} aria-label={label} title={label} role="img">
                      <span className="cal-num" aria-hidden="true">{d.getDate()}</span>
                      {f ? (
                        <span className="cal-wx" aria-hidden="true">{fd.icon}<small>{formatTemp(f.max, weather.fahrenheit)}</small></span>
                      ) : special ? <span className="cal-wx" aria-hidden="true">{special.icon}</span> : null}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="cal-foot">
        {!isThisMonth && <button type="button" className="cal-today" onClick={() => setView(new Date(today.getFullYear(), today.getMonth(), 1))}>Back to today</button>}
        {weather?.days?.length > 0 && <span className="cal-note">The coming week shows the forecast{weather.place ? ` for ${weather.usingMyArea ? 'your area' : `the ${weather.place.name} area`}` : ''}.</span>}
      </div>
    </div>
  );
}
