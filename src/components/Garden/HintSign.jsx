/** A rustic wooden garden sign that invites the first click. */
export default function HintSign({ visible }) {
  return (
    <div className={`hint-sign ${visible ? 'show' : ''}`} aria-hidden={!visible}>
      <div className="hint-post" />
      <div className="hint-board">
        <span>Click a flower</span>
        <span>to discover a</span>
        <span>positive message! ♡</span>
        <svg viewBox="0 0 60 30" className="hint-arrow" aria-hidden="true">
          <path d="M4 8 C 18 30, 34 26, 50 14" />
          <path d="M42 12 L51 13 L47 21" />
        </svg>
      </div>
    </div>
  );
}
