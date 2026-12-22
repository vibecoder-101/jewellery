import { useRef, useState } from 'react';
import {
  useInView,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { MoveHorizontal, ArrowUpRight } from 'lucide-react';
import { JEWELLERY_CATALOG } from '../data/catalog';
import { lazy, Suspense } from 'react';
import { LotusCrest } from './OrnamentMarks';
import { suites } from './pairings';
const Canvas = lazy(() => import('./CollectionCanvas'));

function Niche({ side }) {
  const outline =
    'M12 230V116 Q-1 104 18 87 Q10 61 39 55 Q42 31 66 33 Q90 25 100 6 Q110 25 134 33 Q158 31 161 55 Q190 61 182 87 Q201 104 188 116 V230';
  return (
    <svg
      className="niche"
      style={{ '--side': side }}
      viewBox="0 0 200 300"
      fill="none"
      stroke="currentColor"
      strokeWidth=".7"
      aria-hidden="true"
    >
      <path d={outline} />
      <path
        d={outline}
        transform="translate(5 8) scale(.95)"
        strokeDasharray="1 3"
      />
      <path d="M12 230Q42 228 64 254Q76 271 100 274Q124 271 136 254Q158 228 188 230 M100 274L100 290 M88 269Q99 264 100 253 Q101 264 112 269 M95 284L100 293L105 284L100 279Z" />
      {[12, 188].map((x) => (
        <g key={x} transform={'translate(' + x + ' 0)'}>
          <path d="M0 131l4 8 -4 8 -4 -8Z M0 201l4 8 -4 8 -4 -8Z" />
          <circle cy="174" r="2" />
        </g>
      ))}
    </svg>
  );
}
export default function ScrollShowcase3D({ onOpenInspector }) {
  const section = useRef(null);
  const reduced = useReducedMotion();
  const [index, select] = useState(0);
  const [failed, setFailed] = useState(false);
  const visible = useInView(section, { margin: '500px', once: true });
  const { scrollYProgress } = useScroll({
    target: section,
    offset: ['start 65%', 'end end'],
  });
  // Finish the first descent just as the stage pins under the header.
  const target = useTransform(scrollYProgress, (p) => {
    const node = section.current;
    if (
      !node ||
      reduced ||
      window.matchMedia('(max-height:580px)').matches ||
      node.offsetHeight <= innerHeight
    )
      return index;
    const range = node.offsetHeight - innerHeight;
    const lead = innerHeight * 0.65;
    const distance = p * (range + lead) - lead;
    return distance < 0
      ? distance / lead
      : Math.min(2, (distance / range) * 2.4);
  });
  const smooth = useSpring(target, {
    stiffness: 185,
    damping: 27,
    mass: 0.78,
    skipInitialAnimation: true,
  });
  useMotionValueEvent(smooth, 'change', (v) => {
    if (
      !reduced &&
      !window.matchMedia('(max-height:580px)').matches &&
      section.current.offsetHeight > innerHeight
    )
      select(Math.max(0, Math.min(2, Math.round(v))));
  });
  function choose(i) {
    const node = section.current,
      range = node.offsetHeight - innerHeight;
    if (
      !reduced &&
      !window.matchMedia('(max-height:580px)').matches &&
      range > 0
    ) {
      window.scrollTo({
        top: scrollY + node.getBoundingClientRect().top + (range * i) / 2.4,
        behavior: 'smooth',
      });
    } else {
      select(i);
      smooth.jump(i);
    }
  }
  const suite = suites[index];
  const main = JEWELLERY_CATALOG[suite.main - 1],
    pair = JEWELLERY_CATALOG[suite.pair - 1];
  return (
    <section
      ref={section}
      id="craft-flow"
      className="suite-scroll"
      aria-label="Jewellery pairings"
    >
      <div className={'suite suite-' + index}>
        <div className="suite-pieces">
          <div className="suite-rail" aria-label="Select a pairing">
            {suites.map((s, i) => (
              <button
                key={s.title}
                aria-pressed={i === index}
                onClick={() => choose(i)}
              >
                <span>{s.title}</span>
                {failed ? (
                  <img src={JEWELLERY_CATALOG[s.main - 1].image} alt="" />
                ) : (
                  <LotusCrest className="rail-mark" />
                )}
              </button>
            ))}
          </div>
          {!failed && (
            <>
              <Niche side={-1} />
              <Niche side={1} />
            </>
          )}
          {failed ? (
            <div className="photo-pair">
              {[main, pair].map((item) => (
                <img key={item.id} src={item.image} alt={item.name} />
              ))}
            </div>
          ) : (
            visible && (
              <Suspense fallback={null}>
                <Canvas
                  progress={smooth}
                  onFail={setFailed}
                  label="Three jewellery pairings. Drag to turn the selected pieces."
                />
              </Suspense>
            )
          )}
        </div>
        <div className="suite-heading" key={suite.title}>
          <div className="kicker">The art of pairing · 0{index + 1}</div>
          <h2>
            {suite.title} <em>{suite.detail}</em>
          </h2>
        </div>
        <div className="pair-links">
          {[main, pair].map((item, i) => (
            <button key={item.id} onClick={() => onOpenInspector(item)}>
              {suite.labels[i]} <ArrowUpRight size={15} />
            </button>
          ))}
        </div>
        <div className="suite-nav">
          <span>
            {!failed && (
              <>
                <MoveHorizontal size={18} /> Drag to turn
              </>
            )}
          </span>
          <a href="#catalog">
            All jewellery <ArrowUpRight size={15} />
          </a>
        </div>
      </div>
    </section>
  );
}
