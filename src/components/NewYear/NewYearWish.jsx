import { useEffect, useRef, useState } from 'react';
import './NewYearWish.css';

const WISHES = [
  'May this year bloom with joy, kindness and little moments that make you smile.',
  'New year, fresh petals. May every day ahead be gentle and full of light.',
  'Here’s to a year of growing, glowing and being proud of how far you’ve come.',
];

/**
 * The New Year moment: the last ten seconds counted down over the garden,
 * then "Happy New Year" with a warm wish while the fireworks fly.
 */
export default function NewYearWish({ show, countdown, onClose }) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef(null);
  const wish = useRef(WISHES[(Math.random() * WISHES.length) | 0]);

  useEffect(() => {
    if (!show) { setOpen(false); return undefined; }
    setOpen(true);
    const id = setTimeout(() => setOpen(false), show.kind === 'midnight' ? 45000 : 26000);
    return () => clearTimeout(id);
  }, [show]);

  useEffect(() => {
    if (!open) return undefined;
    const esc = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open]);

  return (
    <>
      {countdown != null && (
        <div className="ny-countdown" aria-live="assertive">
          <span key={countdown} className="ny-count">{countdown}</span>
        </div>
      )}
      {show && (
        <div className={`ny-wish ${open ? 'show' : ''}`} role="dialog" aria-label={`${show.title || 'Happy New Year'} ${show.year || ''}`} aria-hidden={!open}>
          <button ref={closeRef} type="button" className="cal-close ny-close" onClick={() => { setOpen(false); onClose?.(); }} aria-label="Close New Year wish" tabIndex={open ? 0 : -1}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
          <p className="ny-small">✨ {show.kind === 'midnight' ? 'It’s midnight!' : show.small || 'Welcome to a brand new year'} ✨</p>
          <h2 className="ny-title">{show.title || 'Happy New Year'}</h2>
          {show.local && <p className="ny-local" lang="">{show.local}</p>}
          {show.year && <p className="ny-year">{show.year}</p>}
          <p className="ny-text">{wish.current} ♡</p>
        </div>
      )}
    </>
  );
}
