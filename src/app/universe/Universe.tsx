import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { defaults } from './renderer';
import { startScene } from './scene';
import './universe.css';

const models = [
  {
    name: 'Kerr', spin: defaults.spin,
    description: 'Described by Roy Kerr in 1963, this rotating black hole drags the surrounding fabric of spacetime with it, changing how light travels around it.',
  },
  {
    name: 'Schwarzschild', spin: 0,
    description: 'Described by Karl Schwarzschild in 1916, this nonrotating black hole bends light symmetrically around its perfectly spherical event horizon.',
  },
];

function Range({ label, value, min, max, step, unit, onChange }: {
  label: string; value: number; min: number; max: number; step: number; unit: string;
  onChange: (value: number) => void;
}) {
  const text = (step < 1 ? value.toFixed(1) : value) + unit;
  return <label className="orbit-range">
    <span>{label}</span><span aria-hidden="true">{text}</span>
    <input type="range" min={min} max={max} step={step} value={value} aria-valuetext={text}
      style={{ '--fill': (value-min)/(max-min)*100+'%' } as CSSProperties}
      onChange={e => onChange(e.currentTarget.valueAsNumber)} />
  </label>;
}

export default function Universe({ chapter, expanded }: { chapter: number; expanded: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof startScene> | null>(null);
  const controls = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [about, setAbout] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const actions = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [view, setView] = useState(defaults);
  const [angle, setAngle] = useState<number | null>(null);
  const elevation = angle ?? (chapter === 2 ? 16 : defaults.elevation);

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setPaused(media.matches);
    media.addEventListener('change', change);
    scene.current = startScene(canvas.current!, {
      view: { ...view, elevation }, chapter, expanded, paused,
    }, setFailed);
    return () => {
      media.removeEventListener('change', change);
      scene.current?.dispose();
    };
  }, []);

  useEffect(() => {
    scene.current?.update({ view: { ...view, elevation }, chapter, expanded, paused });
  }, [chapter, expanded, view, elevation, paused]);

  useLayoutEffect(() => {
    // Keep the disclosure and the start of the text visible on short screens.
    if (panel.current && actions.current) {
      panel.current.scrollTop = about ? actions.current.offsetTop - 56 : 0;
    }
  }, [about, open]);

  function dismiss() {
    setOpen(false);
    trigger.current?.focus();
  }
  useEffect(() => {
    if (!open) {
      setAbout(false);
      return;
    }
    close.current?.focus({ preventScroll: true });
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') dismiss();
    }
    function outside(e: Event) {
      if (!controls.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', key);
    };
  }, [open]);

  return <>
    <div className="universe" aria-hidden="true" data-fallback={failed}><canvas ref={canvas}/></div>
    {!failed && <div ref={controls} className="orbit-controls">
      <button type="button" ref={trigger} aria-label="Explore universe" aria-expanded={open} aria-controls="explore-panel"
        onClick={() => setOpen(!open)}>
        <svg width="23" height="20" viewBox="0 0 26 22" fill="none" stroke="currentColor" strokeWidth="1.35" aria-hidden="true">
          <circle cx="13" cy="11" r="8"/>
          <ellipse cx="13" cy="11" rx="13" ry="3.6" transform="rotate(-29 13 11)"/>
        </svg>
        Explore universe
      </button>
      <button type="button" aria-label={paused ? 'Resume' : 'Pause'} onClick={() => setPaused(!paused)}>
        <svg width="10" height="12" viewBox="0 0 10 12" aria-hidden="true" fill="currentColor">
          <path d={paused ? 'M1 1L9 6L1 11Z' : 'M1 1H3V11H1ZM7 1H9V11H7Z'}/>
        </svg>
        {paused ? 'Resume' : 'Pause'}
      </button>
      <div ref={panel} role="region" id="explore-panel" aria-labelledby="explore-title" hidden={!open}>
        <div className="orbit-heading">
          <span id="explore-title">Explore universe</span>
          <button type="button" aria-label="Close universe controls" ref={close} onClick={dismiss}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
              <path d="M3 3L13 13M13 3L3 13"/>
            </svg>
          </button>
        </div>
        <div className="orbit-model" role="radiogroup" aria-label="Black hole model">
          {models.map(({ name, spin }) =>
            <label key={name}>
              <input type="radio" name="black-hole" value={name} aria-describedby={`about-${name}`} checked={view.spin === spin}
                onChange={() => setView({ ...view, spin })}/>
              <span>{name}</span>
            </label>
          )}
        </div>
        <div className="orbit-description">
          {models.map(({ name, spin, description }) =>
            <span key={name} id={`about-${name}`} aria-hidden={view.spin !== spin}>{description}</span>
          )}
        </div>
        <button type="button" className="orbit-disk" role="switch" aria-checked={view.disk}
          onClick={() => setView({ ...view, disk: !view.disk })}>Accretion disk<span/></button>
        <Range label="Viewing angle" value={elevation} min={2} max={80} step={1} unit="°" onChange={setAngle}/>
        <Range label="Zoom" value={view.zoom} min={.5} max={2} step={.1} unit="×"
          onChange={zoom => setView({ ...view, zoom })}/>
        <div className="orbit-actions" ref={actions}>
          <button type="button" className="orbit-reset" onClick={() => { setView(defaults); setAngle(null); }}>
            <svg width="17" height="17" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="1.5" fill="none" aria-hidden="true">
              <path d="M2.5 2.5V8H8M3 7.5a7.5 7.5 0 1 1 .2 5"/>
            </svg>
            Reset view
          </button>
          <button type="button" className="orbit-about" aria-expanded={about} aria-controls="simulation-notes"
            onClick={() => setAbout(!about)}>
            About this simulation
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true">
              <path d="M1.5 4L6 8.5 10.5 4"/>
            </svg>
          </button>
        </div>
        <div id="simulation-notes" hidden={!about}>
          <p>This visualization explores how light travels through curved spacetime, as described by Einstein's theory of general relativity.</p>
          <p>The surrounding stars appear distorted by gravitational lensing, while the luminous accretion disk represents superheated matter orbiting the black hole.</p>
          <p>Try turning off the accretion disk to see how gravity alone transforms the night sky.</p>
        </div>
      </div>
    </div>}
  </>;
}
