import { useEffect, useMemo, useRef, useState } from 'react';
import { describe, formatTemp } from '../../weather/conditions.js';
import { useFitToScreen } from '../Weather/WeatherMenu.jsx';
import { eventsOn, eventsInMonth, categoryLabel, countryName } from '../../calendar/holidays.js';
import { ALT_CALENDARS, altParts, altFull, altMonthName, supportsCalendar } from '../../calendar/altCalendars.js';
import { newYearKind } from '../../calendar/worldNewYears.js';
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

const MAJOR = new Set(['public', 'mandatory']);
const whereText = (h, data, sub) => (h.where === '*' || sub ? '' : h.where.map((s) => s).join(', '));

/** The country, state and second-calendar choices, under the month grid. */
function CalendarSettings({ cal, lang }) {
  const { prefs, index, data, update, reset } = cal;
  const countries = useMemo(() => (index?.countries || [])
    .map((c) => [c, countryName(c, lang)]).sort((a, b) => a[1].localeCompare(b[1], lang)), [index, lang]);
  const subs = Object.entries(data?.sub || {});
  const alts = useMemo(() => ALT_CALENDARS.filter((a) => supportsCalendar(a.id)), []);
  return (
    <div className="cal-settings">
      <label className="cal-field">
        <span>Holidays in</span>
        <select value={prefs.country} onChange={(e) => update({ country: e.target.value })} disabled={!countries.length}>
          {!countries.length && <option value="">Loading…</option>}
          {countries.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
        </select>
      </label>
      {subs.length > 0 && (
        <label className="cal-field">
          <span>State / region</span>
          <select value={prefs.sub} onChange={(e) => update({ sub: e.target.value })}>
            <option value="">Whole country</option>
            {subs.map(([k, n]) => <option key={k} value={k}>{n}</option>)}
          </select>
        </label>
      )}
      <label className="cal-field">
        <span>Also show</span>
        <select value={prefs.alt} onChange={(e) => update({ alt: e.target.value })}>
          {alts.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
        </select>
      </label>
      <p className="cal-source">
        {prefs.source === 'chosen' ? (
          <>Your choice, kept on this device. <button type="button" className="cal-auto" onClick={reset}>Choose automatically</button></>
        ) : prefs.source === 'area' ? (
          '📍 Region picked from your area (rounded to about 10 km, worked out on this device).'
        ) : (
          <>Picked from your device's time zone. For your exact state, turn on “Use my area” in the weather.</>
        )}
      </p>
    </div>
  );
}

const SPECIAL = { '12-31': { icon: '🎆', name: "New Year's Eve" }, '01-01': { icon: '🎉', name: "New Year's Day" }, '02-14': { icon: '💝', name: "Valentine's Day" } };

/**
 * A see-through calendar that opens from the date in the greeting card. The
 * next week's forecast is shown on its days. Close it with the × or Escape.
 */
export default function Calendar({ weather, cal, onClose }) {
  const today = new Date();
  const [view, setView] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const closeRef = useRef(null);
  const start = useMemo(weekStart, []);
  const lang = navigator.language || 'en';
  const data = cal?.data;
  const { sub = '', alt = '', country = '' } = cal?.prefs || {};
  const [picked, setPicked] = useState(() => iso(today));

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
  const monthEvents = useMemo(() => eventsInMonth(data, sub, y, m), [data, sub, y, m]);
  const pickedDate = new Date(`${picked}T12:00:00`);
  const pickedEvents = eventsOn(data, sub, picked);
  const inRange = !data || (y >= data.years[0] && y <= data.years[1]);
  const place = country ? `${countryName(country, lang)}${sub && data?.sub?.[sub] ? `, ${data.sub[sub]}` : ''}` : '';

  return (
    <div ref={boxRef} className="calendar" role="dialog" aria-label={`Calendar, ${title}`}>
      <button ref={closeRef} type="button" className="cal-close" onClick={onClose} aria-label="Close calendar">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      <div className="cal-main">
      <div className="cal-head">
        <button type="button" className="cal-nav" onClick={() => step(-1)} aria-label="Previous month">‹</button>
        <h2 className="cal-title" aria-live="polite">{title}</h2>
        <button type="button" className="cal-nav" onClick={() => step(1)} aria-label="Next month">›</button>
      </div>
      <table className={`cal-grid ${alt ? 'has-alt' : ''}`}>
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
                const evs = eventsOn(data, sub, key);
                const major = evs.some((h) => MAJOR.has(h.cat));
                const ny = evs.find((h) => newYearKind(h.name));
                const special = SPECIAL[key.slice(5)] || (ny ? { icon: '🎊', name: ny.name } : null);
                const ap = alt ? altParts(alt, d) : null;
                const isToday = key === iso(today);
                const fd = f ? describe(f.code) : null;
                const label = [
                  d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }),
                  isToday && 'today', ...evs.map((h) => `${h.name} (${categoryLabel(h.cat).toLowerCase()})`),
                  !evs.length && special?.name, ap && altFull(alt, d),
                  f && `${fd.text}, ${formatTemp(f.max, weather.fahrenheit)} high${f.ppMax >= 30 ? `, ${f.ppMax}% chance of rain` : ''}`,
                ].filter(Boolean).join(', ');
                return (
                  <td key={i}>
                    <button type="button" className={`cal-day ${isToday ? 'today' : ''} ${f ? 'has-wx' : ''} ${major ? 'holiday' : ''} ${key === picked ? 'picked' : ''}`}
                      aria-label={label} title={label} aria-pressed={key === picked} onClick={() => setPicked(key)}>
                      {ap && <span className={`cal-alt ${ap.day === 1 ? 'first' : ''}`} aria-hidden="true">{ap.day === 1 ? altMonthName(alt, d).slice(0, 4) : ap.day}</span>}
                      <span className="cal-num" aria-hidden="true">{d.getDate()}</span>
                      {f ? (
                        <span className="cal-wx" aria-hidden="true">{fd.icon}<small>{formatTemp(f.max, weather.fahrenheit)}</small></span>
                      ) : special ? <span className="cal-wx" aria-hidden="true">{special.icon}</span> : null}
                      {evs.length > 0 && <span className={`cal-dot ${major ? 'major' : ''}`} aria-hidden="true" />}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      <div className="cal-side">
      <section className="cal-detail" aria-live="polite">
        <h3>
          {pickedDate.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          {alt && altFull(alt, pickedDate) && <small>{altFull(alt, pickedDate)}</small>}
        </h3>
        {pickedEvents.length ? (
          <ul className="cal-events">
            {pickedEvents.map((h, k) => (
              <li key={k} className={MAJOR.has(h.cat) ? 'major' : ''}>
                <span className="ev-name">{h.name}{h.local && <span className="ev-local"> · {h.local}</span>}</span>
                <span className="ev-meta">{categoryLabel(h.cat)}{whereText(h, data, sub) && ` · ${whereText(h, data, sub)}`}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="cal-none">{SPECIAL[picked.slice(5)]?.name || (cal?.status === 'loading' ? 'Loading holidays…' : `No holidays${place ? ` in ${place}` : ''} on this day.`)}</p>
        )}
      </section>
      {monthEvents.length > 0 && (
        <section className="cal-month">
          <h3>This month{place ? ` in ${place}` : ''}</h3>
          <ul className="cal-events">
            {monthEvents.map((h, k) => {
              const d = new Date(`${h.date}T12:00:00`);
              return (
                <li key={k} className={MAJOR.has(h.cat) ? 'major' : ''}>
                  <button type="button" className="ev-row" onClick={() => setPicked(h.date)}>
                    <span className="ev-date">{d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>
                    <span className="ev-name">{h.name}{h.local && <span className="ev-local"> · {h.local}</span>}</span>
                    <span className="ev-meta">{categoryLabel(h.cat)}{whereText(h, data, sub) && ` · ${whereText(h, data, sub)}`}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {!inRange && <p className="cal-none">Holidays are listed for {data.years[0]}–{data.years[1]}.</p>}
      {cal && <CalendarSettings cal={cal} lang={lang} />}
      <div className="cal-foot">
        {!isThisMonth && <button type="button" className="cal-today" onClick={() => { setView(new Date(today.getFullYear(), today.getMonth(), 1)); setPicked(iso(today)); }}>Back to today</button>}
        <span className="cal-note">Holiday dates: the open-source <a href="https://github.com/vacanza/holidays" target="_blank" rel="noopener noreferrer">holidays</a> project; places for “Use my area” from <a href="https://www.geonames.org" target="_blank" rel="noopener noreferrer">GeoNames</a>. Lunar dates can differ by a day locally.</span>
        {weather?.days?.length > 0 && <span className="cal-note">The coming week shows the forecast{weather.place ? ` for ${weather.usingMyArea ? 'your area' : `the ${weather.place.name} area`}` : ''}.</span>}
      </div>
      </div>
    </div>
  );
}
