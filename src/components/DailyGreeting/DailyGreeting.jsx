import { useEffect, useState } from 'react';
import { PERIOD_INFO } from '../../data/environments.js';
import { dailyGreeting, msUntilLocalMidnight } from '../../data/greetings.js';
import { formatTemp } from '../../weather/conditions.js';
import Calendar from '../Calendar/Calendar.jsx';
import WeatherMenu from '../Weather/WeatherMenu.jsx';
import './DailyGreeting.css';

const Icon = ({ period }) => {
  if (period === 'night') {
    return <svg viewBox="0 0 32 32" className="greet-ico moon" aria-hidden="true"><path d="M21 4a12 12 0 1 0 7 19A10 10 0 0 1 21 4z" /></svg>;
  }
  const rays = Array.from({ length: 8 }, (_, i) => i * 45);
  return (
    <svg viewBox="0 0 32 32" className={`greet-ico sun ${period}`} aria-hidden="true">
      <circle cx="16" cy="16" r="6.5" />
      {rays.map((a) => <rect key={a} x="15" y="2" width="2" height="5.5" rx="1" transform={`rotate(${a} 16 16)`} />)}
    </svg>
  );
};

/** A small laurel sprig for either side of the greeting card. */
const Laurel = ({ flip }) => (
  <svg viewBox="0 0 30 60" className={`laurel ${flip ? 'flip' : ''}`} aria-hidden="true">
    <path d="M22 56 C10 46 6 30 12 6" fill="none" />
    {[12, 22, 32, 42].map((y, i) => (
      <g key={y}>
        <ellipse cx={13 - i * 0.3} cy={y} rx="2.4" ry="5.5" transform={`rotate(-38 ${13 - i * 0.3} ${y})`} />
        <ellipse cx={18 - i * 0.2} cy={y + 4} rx="2.4" ry="5.5" transform={`rotate(42 ${18 - i * 0.2} ${y + 4})`} />
      </g>
    ))}
  </svg>
);

/** Today's greeting line, refreshed at the visitor's midnight. */
function useDailyGreeting() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setTimeout(() => setNow(new Date()), msUntilLocalMidnight(now) + 500);
    return () => clearTimeout(id);
  }, [now]);
  return dailyGreeting(now);
}

const todayLabel = () => new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

/**
 * Time-of-day greeting card at the top of the garden, with the local weather
 * (opens the weather menu) and today's date (opens the calendar). On smaller
 * screens it shows in full for a while, then folds down to the weather and date.
 */
export default function DailyGreeting({ period, dayLabel, visible, weather, newYear = '', cal }) {
  const [expanded, setExpanded] = useState(true);
  const [open, setOpen] = useState(null); // 'calendar' | 'weather' | null
  useEffect(() => {
    if (!visible) return undefined;
    setExpanded(true);
    const id = setTimeout(() => setExpanded(false), 9000);
    return () => clearTimeout(id);
  }, [period, visible]);
  useEffect(() => {
    document.body.classList.toggle('is-popover', !!open);
    return () => document.body.classList.remove('is-popover');
  }, [open]);

  const info = PERIOD_INFO[period];
  const wish = useDailyGreeting();
  const w = weather;
  const where = w?.place ? (w.usingMyArea ? 'your area' : `${w.place.name} area`) : '';
  const hasWeather = w && (w.live || w.mode !== 'live');
  const weatherText = hasWeather ? [formatTemp(w.live ? w.temp : null, w.fahrenheit), w.desc.text].filter(Boolean).join(' ') : 'Weather';
  const toggle = (which) => setOpen((o) => (o === which ? null : which));

  return (
    <div className={`greeting-wrap ${visible ? 'show' : ''} ${expanded || open ? 'expanded' : ''}`}>
      <div className="greeting">
        <Laurel />
        <div className="greeting-body">
          <p className="greeting-hello" role="status">{newYear ? <span aria-hidden="true">🎆</span> : <Icon period={period} />} {newYear || info.hello}</p>
          <p className="greeting-wish">{wish} ♡</p>
          <div className="greeting-info">
            <button
              type="button" className={`greet-chip weather-chip ${open === 'weather' ? 'on' : ''}`}
              onClick={() => toggle('weather')} aria-expanded={open === 'weather'} aria-haspopup="dialog"
              aria-label={`Weather: ${weatherText}${where ? `, ${where}` : ''}${w?.seasonInfo ? `, ${w.seasonInfo.label}` : ''}. Open the weather menu`}
              title="Weather and reminders"
            >
              <span aria-hidden="true">{hasWeather ? w.desc.icon : '🌤️'}</span>
              <span>{weatherText}</span>
              {where && <span className="chip-soft">· {where}</span>}
              {w?.seasonInfo && <span className="chip-soft season">· {w.seasonInfo.label}</span>}
              {w?.reminders?.length > 0 && <span className="chip-dot" aria-hidden="true" />}
            </button>
            <button
              type="button" className={`greet-chip date-chip ${open === 'calendar' ? 'on' : ''}`}
              onClick={() => toggle('calendar')} aria-expanded={open === 'calendar'} aria-haspopup="dialog"
              aria-label={`Today is ${todayLabel()}. Open the calendar`} title={`Open the calendar · flower messages for ${dayLabel}`}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="chip-ico"><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>
              {todayLabel()}
            </button>
          </div>
        </div>
        <Laurel flip />
      </div>
      {open === 'calendar' && <Calendar weather={w} cal={cal} onClose={() => setOpen(null)} />}
      {open === 'weather' && <WeatherMenu weather={w} onClose={() => setOpen(null)} />}
    </div>
  );
}
