import { useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import { ArrowUpRight, MoveHorizontal } from 'lucide-react';
import { productPath } from '../data/catalog';
import CollectionView from './CollectionView';
import { hasPairing, suites } from './pairings';
import bounds from './bounds.json';

// The previews share the orthographic framing used by pairingScene.
function FrontView({ id, ear = false }) {
  const [x, y, size] = bounds[id];
  const width = ((ear ? 14.5 : 56) * size) / x;
  const height = ((ear ? 46 : 92) * size) / y;
  return (
    <img
      alt=""
      src={'/turns/' + id + '-front.webp'}
      loading="lazy"
      decoding="async"
      style={{ width: 'min(' + width + 'cqw, ' + height + 'cqh)' }}
    />
  );
}

export default function JewelleryShowcase({ featured, index, onSelect }) {
  const section = useRef(null);
  const nearby = useInView(section, { amount: 0.08 });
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
      className="showcase"
      data-piece={piece.id}
      id="jewellery-3d"
      ref={section}
      aria-labelledby="showcase-title"
    >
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
        {!painted && (
          <div className="showcase-preview" aria-hidden="true">
            <FrontView id={suite.pair} ear />
            <FrontView id={suite.main} />
            <FrontView id={suite.pair} ear />
          </div>
        )}
        {active && (
          <CollectionView
            piece={piece}
            paired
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
    </section>
  );
}
