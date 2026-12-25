import { useEffect, useRef } from 'react';
import './MessageCard.css';

/**
 * Floating glass card for the focused flower: today's shared message, plus
 * personal surprise reminders that never replace the daily message.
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
      style={flower ? { '--accent': flower.accent, '--btn': flower.button } : undefined}
      aria-hidden={!visible}
      aria-live="polite"
      aria-label={flower ? `${flower.name} message` : undefined}
    >
      {flower && (
        <>
          <button type="button" className="message-close" onClick={onBack} aria-label="Close and return to the garden" tabIndex={visible ? 0 : -1}>×</button>
          <p className="message-eyebrow">{flower.symbol}</p>
          <h2 className="message-title">
            <span className="message-flourish" aria-hidden="true">✿</span> {flower.name}
          </h2>
          <div className="message-rule" aria-hidden="true"><span>❦</span></div>
          <p className="message-label">Today’s message · <time title="Messages change at midnight UTC, for everyone at once">{dayLabel}</time></p>
          <blockquote className="message-quote" key={`d-${flower.key}`}>{daily} <span aria-hidden="true">♡</span></blockquote>

          <div className={`surprise ${surprise ? 'has' : ''}`}>
            {surprise && (
              <div className="surprise-body" key={surprise.text}>
                <p className="message-label">A little reminder just for you · {surprise.seen} of {surprise.total} found</p>
                <p className="surprise-text">{surprise.text}</p>
              </div>
            )}
            <button type="button" className="surprise-btn" onClick={onSurprise} tabIndex={visible ? 0 : -1}>
              Give me another little reminder ♡
            </button>
          </div>

          <div className="message-actions">
            <button type="button" ref={backRef} className="btn-ghost" onClick={onBack} tabIndex={visible ? 0 : -1}>
              <span aria-hidden="true">←</span> Back to Garden
            </button>
            <button type="button" className="btn-soft" onClick={onNext} tabIndex={visible ? 0 : -1}>
              Next flower <span aria-hidden="true">→</span>
            </button>
          </div>
        </>
      )}
    </aside>
  );
}
