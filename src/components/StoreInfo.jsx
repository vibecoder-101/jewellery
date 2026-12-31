import PiecePhoto from './PiecePhoto';
import { useRef, useState } from 'react';
import { ChevronDown, ArrowUpRight, ArrowLeft, ArrowRight } from 'lucide-react';
import { useShop } from '../useShop';
import {
  cardPhoto,
  photoSources,
  whatsapp,
  productPath,
} from '../data/catalog';
import { hasPairing } from './pairings';
import JewelleryShowcase from './JewelleryShowcase';
import PhotoSwap from './PhotoSwap';
import './features.css';

const portrait = (p) => p.photos.find((src) => src.startsWith('/images/worn-'));
const pad = (n) => String(n).padStart(2, '0');
export function Highlights({ featured }) {
  const { products } = useShop();
  const [position, setPosition] = useState(0);
  const index = featured.length ? position % featured.length : 0;
  const piece = featured[index];
  const [modelIndex, selectModel] = useState(0);
  const models = products.filter(hasPairing);

  function chooseModel(next) {
    const position = featured.indexOf(models[next]);
    if (position >= 0) setPosition(position);
    selectModel(next);
  }
  // Show the latest piece from three different collections when possible.
  const recent = products.slice().reverse();
  const arrivals = [];
  for (const piece of recent) {
    if (!arrivals.some((p) => p.category === piece.category))
      arrivals.push(piece);
    if (arrivals.length === 3) break;
  }
  if (arrivals.length < 3)
    arrivals.push(
      ...recent
        .filter((p) => !arrivals.includes(p))
        .slice(0, 3 - arrivals.length),
    );
  const rail = useRef(null);
  function moveArrival(delta) {
    const row = rail.current;
    const distance = row.children[1].offsetLeft - row.children[0].offsetLeft;
    const active = Math.round(row.scrollLeft / distance);
    row.scrollTo({
      left: distance * ((active + delta + arrivals.length) % arrivals.length),
      behavior: matchMedia('(prefers-reduced-motion:reduce)').matches
        ? 'instant'
        : 'smooth',
    });
  }
  function step(delta) {
    const next = (index + delta + featured.length) % featured.length;
    setPosition(next);
    if (hasPairing(featured[next])) selectModel(models.indexOf(featured[next]));
  }
  return (
    <>
      {arrivals.length > 0 && (
        <section className="page-block arrivals" id="new-arrivals">
          <div className="section-heading">
            <h2>
              New <em>arrivals</em>
            </h2>
            <a className="see-pieces" href="/catalogue">
              Full catalogue <ArrowUpRight size={17} />
            </a>
          </div>
          <div className="arrival-rail" ref={rail}>
            {arrivals.map((p) => (
              <a key={p.id} href={productPath(p)}>
                {portrait(p) ? (
                  <img
                    loading="lazy"
                    src={cardPhoto(portrait(p))}
                    alt={'Model wearing ' + p.name}
                  />
                ) : (
                  <PiecePhoto
                    src={p.image}
                    alt={p.name}
                    sizes="(max-width: 760px) 90vw, min(30vw, 540px)"
                  />
                )}
                <div>
                  <span className="label">{p.craft}</span>
                  <h3>{p.name}</h3>
                </div>
                <ArrowUpRight size={22} />
              </a>
            ))}
          </div>
          {arrivals.length > 1 && (
            <div className="arrival-controls">
              <button
                aria-label="Previous arrival"
                onClick={() => moveArrival(-1)}
              >
                <ArrowLeft size={18} />
              </button>
              <button aria-label="Next arrival" onClick={() => moveArrival(1)}>
                <ArrowRight size={18} />
              </button>
            </div>
          )}
        </section>
      )}
      {piece && (
        <section
          id="bestsellers"
          className="spotlight"
          aria-label="In the spotlight"
        >
          <div className="feature-spread">
            <a className="feature-portrait" href={productPath(piece)}>
              <PhotoSwap
                loading="lazy"
                srcSet={photoSources(portrait(piece) || piece.image)}
                sizes="(max-width: 760px) 100vw, min(50vw, 840px)"
                src={portrait(piece) || piece.image}
                alt={
                  portrait(piece) ? 'Model wearing ' + piece.name : piece.name
                }
              />
            </a>
            <div className="feature-copy">
              <h2>
                In the <em>spotlight</em>
              </h2>
              <div className="feature-stage">
                <a href={productPath(piece)}>
                  <PhotoSwap
                    loading="lazy"
                    src={cardPhoto(piece.image)}
                    alt={piece.name}
                  />
                </a>
              </div>
              <a
                className="feature-detail"
                href={productPath(piece)}
                key={piece.id}
                aria-live="polite"
              >
                <h3>{piece.name}</h3>
                <span className="see-pieces">
                  View piece <ArrowUpRight size={16} />
                </span>
              </a>
              {featured.length > 1 && (
                <div className="feature-controls">
                  <button
                    aria-label="Previous featured piece"
                    onClick={() => step(-1)}
                  >
                    <ArrowLeft size={20} />
                  </button>
                  <span>
                    {pad(index + 1)} &nbsp; / &nbsp; {pad(featured.length)}
                  </span>
                  <button
                    aria-label="Next featured piece"
                    onClick={() => step(1)}
                  >
                    <ArrowRight size={20} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      )}
      <JewelleryShowcase
        featured={models}
        index={modelIndex}
        onSelect={chooseModel}
      />
    </>
  );
}
export function Terms() {
  const { settings } = useShop();
  return (
    <div className="policy">
      {settings.demo && (
        <p className="demo-note">
          Test orders only &middot; No payment will be taken
        </p>
      )}
      {Object.entries({
        rental: 'Rental terms',
        refund: 'Deposit refunds',
        cancellation: 'Cancellations',
        returns: 'Returns',
      }).map(([key, title]) => (
        <details key={key}>
          <summary>
            {title}
            <ChevronDown size={18} />
          </summary>
          <p>{settings[key]}</p>
        </details>
      ))}
    </div>
  );
}
export function StoreInfo() {
  const { settings: s } = useShop();
  return (
    <section className="page-block information">
      {s.reviews.trim() && (
        <div id="reviews">
          <h2>Customer Reviews</h2>
          {s.reviews
            .split('\n')
            .filter(Boolean)
            .map((review, i) => (
              <blockquote key={i}>{review}</blockquote>
            ))}
        </div>
      )}
      {(s.email || s.whatsapp) && (
        <div id="contact">
          <h2>Contact Us</h2>
          <p>Aabharana Closet · USA</p>
          {s.email && (
            <a className="under" href={'mailto:' + s.email}>
              {s.email}
            </a>
          )}
          {s.whatsapp && (
            <a
              className="under"
              href={whatsapp(
                s.whatsapp,
                'Hello Aabharana Closet, I have a jewellery enquiry.',
              )}
            >
              WhatsApp +{s.whatsapp}
            </a>
          )}
        </div>
      )}
      <div id="terms">
        <div>
          <p className="label">Client care</p>
          <h2>
            Terms &amp; <em>conditions</em>
          </h2>
        </div>
        <Terms />
      </div>
    </section>
  );
}
