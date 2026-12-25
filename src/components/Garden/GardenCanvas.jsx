import { useEffect, useRef } from 'react';
import { GardenEngine } from '../../garden/GardenEngine.js';
import './Garden.css';

/** Hosts the canvas garden. The engine runs its own render loop outside React. */
export default function GardenCanvas({ engineRef, env, reduced, onFocus, onUnfocus }) {
  const gardenRef = useRef(null);
  const focusRef = useRef(null);
  const tipRef = useRef(null);
  const cbs = useRef({});
  cbs.current = { onFocus, onUnfocus };
  const envRef = useRef(env);
  envRef.current = env;

  useEffect(() => {
    const engine = new GardenEngine(gardenRef.current, focusRef.current, {
      onFocus: (type) => cbs.current.onFocus?.(type),
      onUnfocus: () => cbs.current.onUnfocus?.(),
      tooltipEl: tipRef.current,
    });
    engine.setEnvironment(envRef.current, true);
    engine.start();
    engineRef.current = engine;
    return () => {
      engine.destroy();
      if (engineRef.current === engine) engineRef.current = null;
    };
  }, [engineRef]);

  useEffect(() => {
    engineRef.current?.setEnvironment(env, false, 0.45);
  }, [env, engineRef]);

  useEffect(() => {
    engineRef.current?.setReducedMotion(reduced);
  }, [reduced, engineRef]);

  return (
    <div className="garden-stage">
      <canvas
        ref={gardenRef}
        className="garden-canvas"
        role="img"
        aria-label="A living flower garden. Drag, scroll or use the arrow keys to wander. Select a flower, or use the flower collection, to visit it."
      />
      <canvas ref={focusRef} className="focus-canvas" aria-hidden="true" />
      <div className="garden-vignette" aria-hidden="true" />
      <div ref={tipRef} className="garden-tooltip" aria-hidden="true" />
    </div>
  );
}
