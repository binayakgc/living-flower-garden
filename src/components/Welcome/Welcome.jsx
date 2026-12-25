import './Welcome.css';

export default function Welcome({ visible, onEnter, greeting }) {
  return (
    <div className={`welcome ${visible ? '' : 'gone'}`} aria-hidden={!visible}>
      <div className="welcome-inner">
        <p className="welcome-brand" aria-hidden="true">Flower Garden</p>
        <h1>Welcome to your little garden of happiness.</h1>
        <p className="welcome-sub">A peaceful place where every flower has a story and every day brings a little hope.</p>
        <button type="button" className="welcome-btn" onClick={() => onEnter(true)} tabIndex={visible ? 0 : -1} autoFocus>
          Enter the Garden ♡
        </button>
        <button type="button" className="welcome-quiet" onClick={() => onEnter(false)} tabIndex={visible ? 0 : -1}>
          or enter quietly, without music
        </button>
        <p className="welcome-greeting">{greeting}</p>
        <p className="welcome-philosophy">
          “Just like flowers, everyone blooms in their own time. Sometimes all we need is a little sunshine,
          a little kindness and a gentle reminder that we are doing just fine.”
        </p>
      </div>
    </div>
  );
}
