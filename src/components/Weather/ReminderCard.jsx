import { useEffect, useState } from 'react';
import { loadPref, savePref } from '../../utils/storage.js';
import './Weather.css';

const todayKey = () => new Date().toDateString();

/**
 * "A little reminder ♡": sunscreen, umbrella and other kind nudges from the
 * forecast. It slides in a moment after entering the garden. "Got it" puts it
 * away, and the same reminders don't come back that day (remembered on this
 * device only). They can be read again from the weather menu.
 */
export default function ReminderCard({ reminders, visible }) {
  const [dismissed, setDismissed] = useState(() => {
    const d = loadPref('remindersSeen', null);
    return d?.day === todayKey() ? d.ids : [];
  });
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!visible) return undefined;
    const id = setTimeout(() => setReady(true), 2600);
    return () => clearTimeout(id);
  }, [visible]);

  const fresh = reminders.filter((r) => !dismissed.includes(r.id));
  if (!fresh.length) return null;
  const gotIt = () => {
    const ids = [...new Set([...dismissed, ...reminders.map((r) => r.id)])];
    setDismissed(ids);
    savePref('remindersSeen', { day: todayKey(), ids });
  };

  return (
    <aside className={`reminder-card ${visible && ready ? 'show' : ''}`} aria-label="Weather reminders" aria-live="polite">
      <h2 className="reminder-title">A little reminder ♡</h2>
      <ul className="reminder-list">
        {fresh.map((r) => <li key={r.id}><span aria-hidden="true">{r.icon}</span> {r.text}</li>)}
      </ul>
      <button type="button" className="reminder-ok" onClick={gotIt}>Got it ♡</button>
    </aside>
  );
}
