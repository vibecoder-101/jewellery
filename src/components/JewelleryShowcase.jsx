import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useInView, useMotionValue } from 'framer-motion';
import { ArrowUpRight, MoveHorizontal } from 'lucide-react';
import { productPath } from '../data/catalog';
import CollectionView from './CollectionView';
import { hasPairing, suites } from './pairings';
import { pairingLayout } from './pairingLayout';
import bounds from './bounds.json';

function PairingPreview({ suite, progress }) {
  const container = useRef(null);
  useLayoutEffect(() => {
    const node = container.current;
    const [left, middle, right] = node.children;
    const [x, y, size] = bounds[suite.main];
    const [ex, ey, earSize] = bounds[suite.pair];
    const necklace = { x, y };
    const ear = { x: ex, y: ey };
    let width, height;
    function place(image, x, y, scale) {
      image.style.transform = `translate(${x}px, ${-y}px) scale(${scale})`;
    }
    function update(value) {
      const { spread, earY, earScale, necklaceY, necklaceScale } =
        pairingLayout(width, height, necklace, ear, value);
      place(middle, 0, necklaceY, necklaceScale);
      place(left, -spread, earY, earScale);
      place(right, spread, earY, earScale);
    }
    function resize() {
      width = node.clientWidth;
      height = node.clientHeight;
      middle.style.width = size + 'px';
      left.style.width = right.style.width = earSize + 'px';
      update(progress.get());
    }
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(node);
    const unsubscribe = progress.on('change', update);
    return () => {
      observer.disconnect();
      unsubscribe();
    };
  }, [suite, progress]);
  return (
    <div className="showcase-preview" aria-hidden="true" ref={container}>
      {[suite.pair, suite.main, suite.pair].map((id, index) => (
        <img
          key={index}
          alt=""
          src={'/turns/' + id + '-front.webp'}
          loading="lazy"
          decoding="async"
        />
      ))}
    </div>
  );
}

export default function JewelleryShowcase({ featured, index, onSelect }) {
  const section = useRef(null);
  const nearby = useInView(section, { amount: 0.08 });
  const progress = useMotionValue(0);
  useLayoutEffect(() => {
    if (!nearby) return;
    const track = section.current;
    const panel = track.firstElementChild;
    // Sticky travel is clamped by the browser at both ends of the section.
    function measure() {
      const outer = track.getBoundingClientRect();
      const inner = panel.getBoundingClientRect();
      const travel = outer.height - inner.height;
      progress.set(travel > 1 ? (inner.top - outer.top) / travel : 0);
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    observer.observe(panel);
    window.addEventListener('scroll', measure, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', measure);
    };
  }, [nearby, progress]);
  const [active, activate] = useState(false);
  const [painted, setPainted] = useState(false);
  useEffect(() => {
    if (!nearby || active) return;
    const stage = section.current;
    function engage(e) {
      if (e.pointerType !== 'touch') activate(true);
    }
    stage.addEventListener('pointerdown', engage, { passive: true });
    // A passing scroll should never have to wait for WebGL setup.
    let timer;
    function afterScroll() {
      clearTimeout(timer);
      timer = setTimeout(() => activate(true), 150);
    }
    afterScroll();
    window.addEventListener('scroll', afterScroll, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener('scroll', afterScroll);
      stage.removeEventListener('pointerdown', engage);
    };
  }, [nearby, active]);
  const models = featured.filter(hasPairing);
  const piece = hasPairing(featured[index]) ? featured[index] : models[0];
  if (!piece) return null;
  const suite = suites.find((s) => s.main === piece.id);

  return (
    <section
      className="showcase-track"
      id="jewellery-3d"
      ref={section}
      aria-labelledby="showcase-title"
    >
      <div className="showcase" data-piece={piece.id}>
        <h2 id="showcase-title">
          Explore in <em>3D</em>
        </h2>
        {models.length > 1 && (
          <div
            className="showcase-choices"
            role="group"
            aria-label="Choose a jewellery set"
          >
            {models.map((model) => (
              <button
                key={model.id}
                aria-pressed={piece.id === model.id}
                onClick={() => onSelect(featured.indexOf(model))}
              >
                {suites.find((s) => s.main === model.id).title}
              </button>
            ))}
          </div>
        )}
        <div className="showcase-stage">
          {!painted && <PairingPreview suite={suite} progress={progress} />}
          {active && (
            <CollectionView
              piece={piece}
              paired
              progress={progress}
              onReady={setPainted}
              fallback={false}
            />
          )}
        </div>
        <div className="showcase-hint">
          <MoveHorizontal size={18} /> Drag to turn
        </div>
        <div className="showcase-product" aria-live="polite">
          <a key={piece.id} href={productPath(piece)}>
            {piece.name} <ArrowUpRight size={18} />
          </a>
        </div>
      </div>
    </section>
  );
}
