import { useRef, useState } from 'react';
import FlowerArt from '../FlowerArt/FlowerArt.jsx';
import { FLOWERS } from '../../data/flowers.js';
import './FlowerCards.css';

function FlowerCard({ flower, visited, onVisit, open }) {
  const [bloomKey, setBloomKey] = useState(0);
  return (
    <article
      className="flower-card"
      style={{ '--accent': flower.accent, '--btn': flower.button, '--btn-text': flower.buttonText || '#fff' }}
      onMouseEnter={() => setBloomKey((k) => k + 1)}
      title={flower.symbol}
    >
      <div className="flower-card-art">
        <FlowerArt type={flower.key} bloomKey={bloomKey} active={open} />
        {visited && <span className="flower-card-badge" title="You've visited this flower" aria-label="visited">♡</span>}
      </div>
      <h3>{flower.name}</h3>
      <p className="flower-card-tagline">{flower.tagline}</p>
      <button type="button" className="flower-card-btn" onClick={() => onVisit(flower.key)} aria-label={`Visit the ${flower.name} in the garden`}>
        Visit Flower <span aria-hidden="true">→</span>
      </button>
    </article>
  );
}

/** The flower collection tray: browse every species without leaving the garden. */
export default function FlowerCards({ open, onToggle, visited, onVisit, hidden }) {
  const rowRef = useRef(null);
  const scrollBy = (dir) => rowRef.current?.scrollBy({ left: dir * rowRef.current.clientWidth * 0.8, behavior: 'smooth' });
  return (
    <section className={`flower-tray ${open ? 'open' : ''} ${hidden ? 'hidden' : ''}`} aria-label="Flower collection">
      <button type="button" className="flower-tray-tab" onClick={onToggle} aria-expanded={open} aria-controls="flower-row">
        <svg viewBox="0 0 48 48" className="tray-icon" aria-hidden="true">
          <g transform="translate(24 21)" fill="none" stroke="currentColor" strokeWidth="2.2">
            {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} rx="5.5" ry="10" transform={`rotate(${a}) translate(0 -8)`} />)}
            <circle r="3.2" />
          </g>
          <path d="M24 33 Q22 40 25 46" fill="none" stroke="currentColor" strokeWidth="2.2" />
        </svg>
        <span className="tray-title">Our Flower Collection</span>
        <span className="tray-line" aria-hidden="true" />
        <span className="tray-chevron" aria-hidden="true">{open ? '▾' : '▴'}</span>
      </button>
      <div className="flower-tray-body" aria-hidden={!open}>
        <button type="button" className="tray-arrow left" onClick={() => scrollBy(-1)} aria-label="Scroll collection left" tabIndex={open ? 0 : -1}>‹</button>
        <div className="flower-row" id="flower-row" ref={rowRef}>
          {FLOWERS.map((f) => (
            <FlowerCard key={f.key} flower={f} visited={visited.includes(f.key)} onVisit={onVisit} open={open} />
          ))}
        </div>
        <button type="button" className="tray-arrow right" onClick={() => scrollBy(1)} aria-label="Scroll collection right" tabIndex={open ? 0 : -1}>›</button>
      </div>
    </section>
  );
}
