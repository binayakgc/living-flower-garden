import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { WEATHER_PREVIEWS, formatTemp } from '../../weather/conditions.js';
import { uvLevel } from '../../weather/reminders.js';
import './Weather.css';

/** Keep a popover inside the screen, above the browser's own toolbar, whatever the greeting's height. */
export function useFitToScreen(ref) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const fit = () => {
      const top = el.getBoundingClientRect().top;
      const vh = window.visualViewport?.height || window.innerHeight;
      el.style.maxHeight = `${Math.max(180, vh - top - 12)}px`;
    };
    fit();
    window.addEventListener('resize', fit);
    window.visualViewport?.addEventListener('resize', fit);
    return () => { window.removeEventListener('resize', fit); window.visualViewport?.removeEventListener('resize', fit); };
  }, [ref]);
}

const PREVIEW_ICONS = { sunny: '☀️', partly: '⛅', cloudy: '☁️', rain: '🌧️', storm: '⛈️', snow: '❄️', fog: '🌫️', windy: '🍃' };

/**
 * The weather menu: today's weather and reminders, a choice to preview other
 * weather in the garden, and the optional, privacy-friendly "Use my area".
 */
/** How to switch location on, in the words of the visitor's own device. */
function locationHelp() {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (ios) {
    return 'To allow it on iPhone or iPad: open Settings → Privacy & Security → Location Services, make sure it is on, '
      + 'then tap Safari Websites (or your browser) and choose "While Using the App". Back in the browser, tap the page settings '
      + 'icon next to the address → Website Settings → Location → Allow, then try again.';
  }
  if (/Android/.test(ua)) {
    return 'To allow it: tap the icon left of the address bar → Permissions → Location → Allow, and check that Location is on '
      + 'in your phone\'s quick settings. Then try again.';
  }
  return 'To allow it: click the icon left of the address bar, set Location to Allow, then try again.';
}

export default function WeatherMenu({ weather: w, onClose }) {
  const closeRef = useRef(null);
  const boxRef = useRef(null);
  useFitToScreen(boxRef);
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    const opener = document.activeElement;
    closeRef.current?.focus();
    const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    window.addEventListener('keydown', esc, true);
    return () => { window.removeEventListener('keydown', esc, true); opener?.focus?.(); };
  }, [onClose]);

  const where = w.place ? (w.usingMyArea ? 'Your area (to about 10 km)' : `${w.place.name} area, from your time zone`) : 'Finding your region…';
  const askArea = async () => { setAsking(true); await w.useMyArea(); setAsking(false); };

  return (
    <div ref={boxRef} className="weather-menu" role="dialog" aria-label="Weather">
      <button ref={closeRef} type="button" className="cal-close" onClick={onClose} aria-label="Close weather">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      <div className="wm-main">
      <div className="wm-now">
        <span className="wm-icon" aria-hidden="true">{w.live ? w.desc.icon : '🌤️'}</span>
        <div>
          {w.live ? (
            <p className="wm-temp">{formatTemp(w.temp, w.fahrenheit)} <span>{w.desc.text}</span></p>
          ) : (
            <p className="wm-temp small">{w.status === 'unavailable' ? 'Live weather isn\'t available right now' : 'Checking the weather…'}</p>
          )}
          <p className="wm-where">{where}{w.seasonInfo ? ` · ${w.seasonInfo.icon} ${w.seasonInfo.label}` : ''}</p>
          {w.live && w.uv != null && <p className="wm-where">UV now {Math.round(w.uv)} ({uvLevel(w.uv)})</p>}
        </div>
      </div>

      {w.reminders.length > 0 && (
        <section className="wm-section" aria-label="Reminders">
          <h3>A little reminder ♡</h3>
          <ul className="reminder-list">
            {w.reminders.map((r) => <li key={r.id}><span aria-hidden="true">{r.icon}</span> {r.text}</li>)}
          </ul>
        </section>
      )}
      </div>

      <div className="wm-side">
      <section className="wm-section">
        <h3 id="wm-show">Weather in the garden</h3>
        <div className="wm-choices" role="radiogroup" aria-labelledby="wm-show">
          <button type="button" role="radio" aria-checked={w.mode === 'live'} className={w.mode === 'live' ? 'on' : ''} onClick={() => w.setMode('live')}>
            <span aria-hidden="true">📍</span> Live
          </button>
          {Object.entries(WEATHER_PREVIEWS).map(([k, p]) => (
            <button key={k} type="button" role="radio" aria-checked={w.mode === k} className={w.mode === k ? 'on' : ''} onClick={() => w.setMode(k)}>
              <span aria-hidden="true">{PREVIEW_ICONS[k]}</span> {p.label}
            </button>
          ))}
        </div>
      </section>

      <section className="wm-section">
        <h3 id="wm-unit">Temperature</h3>
        <div className="wm-choices" role="radiogroup" aria-labelledby="wm-unit">
          <button type="button" role="radio" aria-checked={!w.fahrenheit} className={!w.fahrenheit ? 'on' : ''} onClick={() => w.setFahrenheit(false)}>
            °C Celsius
          </button>
          <button type="button" role="radio" aria-checked={w.fahrenheit} className={w.fahrenheit ? 'on' : ''} onClick={() => w.setFahrenheit(true)}>
            °F Fahrenheit
          </button>
        </div>
      </section>

      <section className="wm-section">
        {w.usingMyArea ? (
          <button type="button" className="wm-area" onClick={w.stopUsingMyArea}>Stop using my area</button>
        ) : (
          <button type="button" className="wm-area" onClick={askArea} disabled={asking}>{asking ? 'Asking your browser…' : '📍 Use my area for nearer weather'}</button>
        )}
        {w.areaError && (
          <div className="wm-error" role="alert">
            <p>{w.areaError}, so the weather stays on your time zone's city.</p>
            {w.areaError.startsWith('Location permission') && <p className="wm-fix">{locationHelp()}</p>}
          </div>
        )}
        <p className="wm-privacy">
          Your location is never stored online. With “Use my area” it is rounded to about 10 km on your device before the weather is looked up, and kept only on this device.
          Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo.com</a>.
        </p>
      </section>
      </div>
    </div>
  );
}
