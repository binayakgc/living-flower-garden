import { useEffect, useState } from 'react';
import { PERIOD_INFO } from '../../data/environments.js';
import './DailyGreeting.css';

/** Time-of-day greeting; collapses to a small chip after a while, tap to reopen. */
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
    <button
      type="button"
      className={`greeting glass-pill ${visible ? 'show' : ''} ${expanded ? 'expanded' : ''}`}
      onClick={() => setExpanded((e) => !e)}
      aria-expanded={expanded}
      aria-label={`${info.greeting} Today's messages are for ${dayLabel}.`}
      tabIndex={visible ? 0 : -1}
    >
      <span className="greeting-icon" aria-hidden="true">{info.icon}</span>
      <span className="greeting-text">
        <span className="greeting-line">{info.greeting}</span>
        <small>Today’s flower messages · {dayLabel}</small>
      </span>
    </button>
  );
}
