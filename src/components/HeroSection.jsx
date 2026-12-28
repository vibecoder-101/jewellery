import { useRef } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowDown, Rotate3D } from 'lucide-react';
import CollectionView from './CollectionView';

const stories = [
  [
    'The Aabharana Closet bridal edit',
    'Wear the tradition.',
    'Return the treasure.',
    'Rent or buy Indian jewellery in Denmark, from individual pieces to complete bridal sets.',
  ],
  [
    'The Nakshi collection',
    'Carved gold,',
    'green drops.',
    'Two rows of sculpted links meet in a temple pendant, finished with a fringe of green beads.',
  ],
  [
    'Antique matt collection',
    'Two lengths,',
    'one set.',
    'Layer the short necklace and long haram with their matching gold-tone jhumkas.',
  ],
];

export default function HeroSection({
  heroPiece,
  heroImage,
  slidesEnabled,
  showModels,
  activeSlideIndex: index,
  onSelectHeroSlide,
  onOpenInspector,
  onBrowse,
}) {
  const ref = useRef(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end start'],
  });
  const y = useTransform(scrollYProgress, [0, 1], ['0%', '22%']);
  const opacity = useTransform(scrollYProgress, [0, 0.72], [1, 0]);
  const [label, title, accent, description] =
    index && !heroPiece.model
      ? [heroPiece.craft, heroPiece.subcategory, '', heroPiece.name]
      : stories[index];
  const change = (step) =>
    onSelectHeroSlide((index + stories.length + step) % stories.length);
  return (
    <section
      id="top"
      className={index ? 'campaign campaign-product' : 'campaign'}
      ref={ref}
      aria-label="Featured collections"
    >
      <motion.div className="campaign-art" style={reduced ? {} : { y }}>
        <AnimatePresence initial={false}>
          {index ? (
            <motion.div
              key={index}
              className="campaign-model"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {heroPiece.model ? (
                <CollectionView piece={heroPiece} />
              ) : (
                <img src={heroPiece.image} alt={heroPiece.name} />
              )}
            </motion.div>
          ) : (
            <motion.img
              key={index}
              className={
                heroImage === '/images/kempu-banner.webp'
                  ? 'portrait house-portrait'
                  : 'portrait'
              }
              fetchPriority="high"
              src={heroImage}
              alt="Jadavu Kempu layered necklaces with matching earrings"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduced ? 0 : 0.8 }}
            />
          )}
        </AnimatePresence>
      </motion.div>

      <motion.div
        className="campaign-copy"
        style={reduced ? {} : { opacity }}
        aria-live="polite"
      >
        <div key={index}>
          <div className="kicker">{label}</div>
          <h1>
            {title}
            <em>{accent}</em>
          </h1>
          <p>{description}</p>
          <button
            className="gold-button"
            onClick={index ? () => onOpenInspector(heroPiece) : onBrowse}
          >
            {index ? 'View this piece' : 'Explore collection'}{' '}
            <ArrowRight size={20} strokeWidth={1.4} />
          </button>
        </div>
      </motion.div>
      <div className="campaign-foot">
        <div
          className="pagination"
          style={{ visibility: slidesEnabled ? 'visible' : 'hidden' }}
        >
          <button onClick={() => change(-1)} aria-label="Previous slide">
            <ArrowLeft />
          </button>
          <span>0{index + 1}</span>
          <div>
            <i style={{ transform: 'translateX(' + index * 100 + '%)' }} />
          </div>
          <span>03</span>
          <button onClick={() => change(1)} aria-label="Next slide">
            <ArrowRight />
          </button>
        </div>
        <a
          className="scroll-cue"
          href={showModels ? '#craft-flow' : '#edits'}
          aria-label="Scroll to discover"
        >
          <ArrowDown size={18} />
        </a>
        {showModels && (
          <a href="#craft-flow" className="experience">
            <Rotate3D size={22} /> Explore in 3D
          </a>
        )}
      </div>
    </section>
  );
}
