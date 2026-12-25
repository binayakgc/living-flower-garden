import { useEffect, useState } from 'react';
import { PERIOD_INFO } from '../../data/environments.js';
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

const todayLabel = () => new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

/**
 * Time-of-day greeting card at the top of the garden. It stays on wide
 * screens; on smaller ones it shows for a while, then tucks itself away.
 */
export default function DailyGreeting({ period, dayLabel, visible }) {
  const [expanded, setExpanded] = useState(true);
  useEffect(() => {
    if (!visible) return undefined;
    setExpanded(true);
    const id = setTimeout(() => setExpanded(false), 9000);
    return () => clearTimeout(id);
  }, [period, visible]);
  const info = PERIOD_INFO[period];
  return (
    <div
      className={`greeting ${visible ? 'show' : ''} ${expanded ? 'expanded' : ''}`}
      role="status"
      aria-label={`${info.hello} ${info.wish} Today's flower messages are for ${dayLabel}.`}
    >
      <Laurel />
      <div className="greeting-body">
        <p className="greeting-hello"><Icon period={period} /> {info.hello}</p>
        <p className="greeting-wish">{info.wish}</p>
        <p className="greeting-date">— {todayLabel()} —</p>
      </div>
      <Laurel flip />
    </div>
  );
}
