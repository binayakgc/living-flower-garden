/** A little wooden garden sign that invites the first click. */
export default function HintSign({ visible }) {
  return (
    <div className={`hint-sign ${visible ? 'show' : ''}`} aria-hidden={!visible}>
      <div className="hint-board">
        <span>Click a flower</span>
        <span>to discover a</span>
        <span>positive message ♡</span>
      </div>
      <div className="hint-post" />
    </div>
  );
}
