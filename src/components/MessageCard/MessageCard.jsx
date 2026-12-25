import { useEffect, useRef } from 'react';
import { flowerImage } from '../../data/flowers.js';
import './MessageCard.css';

const Mark = () => (
  <svg viewBox="0 0 48 48" className="message-mark" aria-hidden="true">
    <g transform="translate(24 21)" fill="none" stroke="currentColor" strokeWidth="2">
      {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} rx="5.5" ry="10" transform={`rotate(${a}) translate(0 -8)`} />)}
      <circle r="3.2" />
    </g>
    <path d="M24 33 Q22 40 25 46" fill="none" stroke="currentColor" strokeWidth="2" />
  </svg>
);

/** Thin ornamental rule with a small swirl, like the design's dividers. */
const Ornament = ({ className = '' }) => (
  <svg viewBox="0 0 220 14" className={`message-ornament ${className}`} aria-hidden="true" preserveAspectRatio="none">
    <path d="M2 7 H92" />
    <path d="M128 7 H218" />
    <path d="M94 7 c4 -6 10 -6 12 -1 c2 4 -3 6 -5 3 M126 7 c-4 6 -10 6 -12 1 c-2 -4 3 -6 5 -3" />
    <circle cx="110" cy="7" r="1.8" />
  </svg>
);

// a few petals drifting down over the flower photograph
const PETALS = Array.from({ length: 9 }, (_, i) => ({
  left: `${8 + ((i * 37) % 84)}%`,
  animationDelay: `${(i * 1.13) % 6}s`,
  animationDuration: `${6 + ((i * 7) % 5)}s`,
  '--drift': `${((i % 3) - 1) * 30}px`,
  '--s': `${0.7 + ((i * 13) % 6) / 10}`,
}));

/**
 * Glass card for the focused flower: today's shared message, personal
 * surprise reminders (which never replace the daily message), and the
 * flower itself drawn large beside them.
 */
export default function MessageCard({ flower, daily, dayLabel, surprise, onSurprise, onBack, onNext, visible }) {
  const backRef = useRef(null);
  useEffect(() => {
    if (visible) {
      const id = setTimeout(() => backRef.current?.focus({ preventScroll: true }), 700);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [visible, flower?.key]);

  return (
    <aside
      className={`message-card ${visible ? 'show' : ''}`}
      style={flower ? { '--accent': flower.accent, '--btn': flower.button, '--btn-text': flower.buttonText || '#fff' } : undefined}
      aria-hidden={!visible}
      aria-live="polite"
      aria-label={flower ? `${flower.name} message` : undefined}
    >
      {flower && (
        <>
          <button type="button" className="message-close" onClick={onBack} aria-label="Close and return to the garden" tabIndex={visible ? 0 : -1}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
          <div className="message-text">
            <h2 className="message-title"><Mark /> {flower.name}</h2>
            <Ornament />
            <p className="message-label">
              Today’s message · <time title="Messages change at midnight UTC, for everyone at once">{dayLabel}</time>
            </p>
            <blockquote className="message-quote" key={`d-${flower.key}`}>{daily}{'\u00a0'}<span aria-hidden="true">♡</span></blockquote>
            <Ornament className="short" />

            <div className={`surprise ${surprise ? 'has' : ''}`}>
              {surprise && (
                <div className="surprise-body" key={surprise.text}>
                  <p className="message-label">A little reminder just for you · {surprise.seen} of {surprise.total} found</p>
                  <p className="surprise-text">{surprise.text}</p>
                </div>
              )}
              <button type="button" className="surprise-btn" onClick={onSurprise} tabIndex={visible ? 0 : -1}>
                Another little reminder ♡
              </button>
            </div>

            <div className="message-actions">
              <button type="button" ref={backRef} className="btn-ghost" onClick={onBack} tabIndex={visible ? 0 : -1}>
                <span aria-hidden="true">←</span> Back to Garden
              </button>
              <button type="button" className="btn-link" onClick={onNext} tabIndex={visible ? 0 : -1}>
                Next flower <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
          <div className="message-art" aria-hidden="true">
            <span className="message-glow" />
            <img key={flower.key} src={flowerImage(flower.key)} alt="" decoding="async" draggable="false" />
            <span className="message-petals">{PETALS.map((p, i) => <i key={i} style={p} />)}</span>
          </div>
        </>
      )}
    </aside>
  );
}
