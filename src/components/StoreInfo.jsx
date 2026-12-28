import { useRef, useState } from 'react';
import { ArrowUpRight, ArrowLeft, ArrowRight } from 'lucide-react';
import { useShop } from '../useShop';
import { cardPhoto, whatsapp, productPath } from '../data/catalog';
import './features.css';

const portrait = (p) => p.photos.find((src) => src.startsWith('/images/worn-'));
const pad = (n) => String(n).padStart(2, '0');
export function Highlights() {
  const { products } = useShop();
  const [position, setPosition] = useState(0);
  const best = products.filter((p) => p.bestseller);
  const featured = best.length ? best : products.filter((p) => p.model);
  const index = featured.length ? position % featured.length : 0;
  const piece = featured[index];
  const arrivals = products.slice(-3).reverse();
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
    setPosition((index + delta + featured.length) % featured.length);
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
                <img
                  loading="lazy"
                  src={cardPhoto(portrait(p) || p.image)}
                  alt={portrait(p) ? 'Model wearing ' + p.name : p.name}
                />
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
          aria-label={best.length ? 'Bestsellers' : 'In the spotlight'}
        >
          <div className="feature-spread">
            <a
              key={piece.id}
              className="feature-portrait"
              href={productPath(piece)}
            >
              <img
                loading="lazy"
                src={portrait(piece) || piece.image}
                alt={
                  portrait(piece) ? 'Model wearing ' + piece.name : piece.name
                }
              />
            </a>
            <div className="feature-copy">
              <h2>
                {best.length ? (
                  'Bestsellers'
                ) : (
                  <>
                    In the <em>spotlight</em>
                  </>
                )}
              </h2>
              <a
                className="feature-detail"
                href={productPath(piece)}
                key={piece.id}
                aria-live="polite"
              >
                <img loading="lazy" src={cardPhoto(piece.image)} alt="" />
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
    </>
  );
}
export function Terms() {
  const { settings } = useShop();
  return (
    <div className="policy">
      {settings.demo && (
        <p>Draft terms for sample orders. No payment will be taken.</p>
      )}
      {Object.entries({
        rental: 'Rental terms',
        refund: 'Deposit refunds',
        cancellation: 'Cancellations',
        returns: 'Returns',
      }).map(([key, title]) => (
        <details key={key}>
          <summary>{title}</summary>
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
      <div id="reviews">
        <h2>Customer Reviews</h2>
        {s.reviews.trim() ? (
          s.reviews
            .split('\n')
            .filter(Boolean)
            .map((review, i) => <blockquote key={i}>{review}</blockquote>)
        ) : (
          <p>No customer reviews published yet.</p>
        )}
      </div>
      <div id="contact">
        <h2>Contact Us</h2>
        <p>Aabharana Closet · Denmark</p>
        {s.email && (
          <a className="under" href={'mailto:' + s.email}>
            {s.email}
          </a>
        )}
        {s.whatsapp ? (
          <a
            className="under"
            href={whatsapp(
              s.whatsapp,
              'Hello Aabharana Closet, I have a jewellery enquiry.',
            )}
          >
            WhatsApp +{s.whatsapp}
          </a>
        ) : (
          <p>Business contact details pending.</p>
        )}
      </div>
      <div id="terms">
        <h2>Terms and Conditions</h2>
        <Terms />
      </div>
    </section>
  );
}
