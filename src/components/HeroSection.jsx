import { ArrowRight, ArrowDown } from 'lucide-react';

export default function HeroSection({ heroImage, onBrowse }) {
  const original = heroImage === '/images/kempu-banner.webp';
  return (
    <section id="top" className="campaign" aria-label="Aabharana Closet">
      <div className="campaign-art">
        <img
          className={original ? 'portrait house-portrait' : 'portrait'}
          fetchPriority="high"
          src={heroImage}
          alt={
            original
              ? 'Jadavu Kempu layered necklaces with matching earrings'
              : ''
          }
        />
      </div>
      <div className="campaign-copy">
        <div>
          <div className="kicker">Indian jewellery in Denmark</div>
          <h1>
            Wear the tradition.
            <em>Return the treasure.</em>
          </h1>
          <p>
            Rent or buy a single piece or a matching set for your celebration.
          </p>
          <button className="gold-button" onClick={onBrowse}>
            Explore collection <ArrowRight size={20} strokeWidth={1.4} />
          </button>
        </div>
      </div>
      <div className="campaign-foot">
        <a className="scroll-cue" href="#edits" aria-label="Shop by category">
          <ArrowDown size={18} />
        </a>
      </div>
    </section>
  );
}
