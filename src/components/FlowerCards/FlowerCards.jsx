import { useRef, useState } from 'react';
import FlowerArt from '../FlowerArt/FlowerArt.jsx';
import { FLOWERS } from '../../data/flowers.js';
import './FlowerCards.css';

function FlowerCard({ flower, message, visited, onVisit, open }) {
  const [bloomKey, setBloomKey] = useState(0);
  return (
    <article
      className="flower-card"
      style={{ '--accent': flower.accent, '--btn': flower.button }}
      onMouseEnter={() => setBloomKey((k) => k + 1)}
    >
      <div className="flower-card-art">
        <FlowerArt type={flower.key} bloomKey={bloomKey} active={open} />
        {visited && <span className="flower-card-badge" title="You've visited this flower">♡ visited</span>}
      </div>
      <h3>{flower.name}</h3>
      <p className="flower-card-symbol">{flower.symbol}</p>
      <p className="flower-card-message">“{message}”</p>
      <button type="button" className="flower-card-btn" onClick={() => onVisit(flower.key)} aria-label={`Visit the ${flower.name} in the garden`}>
        Visit Flower <span aria-hidden="true">→</span>
      </button>
    </article>
  );
}

/** The flower collection tray: browse every species without leaving the garden. */
export default function FlowerCards({ open, onToggle, getDaily, visited, onVisit, hidden }) {
  const rowRef = useRef(null);
  const scrollBy = (dir) => rowRef.current?.scrollBy({ left: dir * rowRef.current.clientWidth * 0.8, behavior: 'smooth' });
  return (
    <section className={`flower-tray ${open ? 'open' : ''} ${hidden ? 'hidden' : ''}`} aria-label="Flower collection">
      <button type="button" className="flower-tray-tab" onClick={onToggle} aria-expanded={open} aria-controls="flower-row">
        <span className="tray-icon" aria-hidden="true">✿</span>
        <span>Our Flower Collection</span>
        <span className="tray-chevron" aria-hidden="true">{open ? '▾' : '▴'}</span>
      </button>
      <div className="flower-tray-body" aria-hidden={!open}>
        <button type="button" className="tray-arrow left" onClick={() => scrollBy(-1)} aria-label="Scroll collection left" tabIndex={open ? 0 : -1}>‹</button>
        <div className="flower-row" id="flower-row" ref={rowRef}>
          {FLOWERS.map((f) => (
            <FlowerCard key={f.key} flower={f} message={getDaily(f.key)} visited={visited.includes(f.key)} onVisit={onVisit} open={open} />
          ))}
        </div>
        <button type="button" className="tray-arrow right" onClick={() => scrollBy(1)} aria-label="Scroll collection right" tabIndex={open ? 0 : -1}>›</button>
      </div>
    </section>
  );
}
