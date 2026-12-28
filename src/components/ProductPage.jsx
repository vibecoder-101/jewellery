import Brand from './Brand';
import { useState } from 'react';
import {
  ArrowRight,
  ArrowLeft,
  Heart,
  MessageCircle,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useShop } from '../useShop';
import { RentalDates } from './HouseDialog';
import ProductGallery from './ProductGallery';
import {
  quote,
  formatDKK as money,
  formatShortDate,
  getRentalWindow,
  today,
  whatsapp,
  productPath,
  setPhoto,
} from '../data/catalog';

export default function ProductPage({
  piece,
  initialMode,
  initialSet,
  onAddToBag,
  saved,
  onSave,
  onSelectPiece,
  ...dates
}) {
  const { products, settings } = useShop();
  const [mode, choose] = useState(initialMode);
  const [set, selectSet] = useState(initialSet);
  if (!piece) return null;
  const { eventDate: date, rentalTier: days } = dates;
  const price = (kind, full) =>
    quote(products, piece.id, full, kind, date, days);
  const sale = price('buy', set);
  const rent = price('rent', set);
  if (!sale)
    return (
      <main className="page-block">
        <button onClick={() => selectSet(false)}>
          Set unavailable. View individual piece
        </button>
      </main>
    );
  const renting = mode === 'rent';
  const line = renting ? rent : sale;
  const win = getRentalWindow(date, days);
  const valid = !renting || date >= today();
  const message = [
    'Hello Aabharana Closet,',
    renting ? 'Rental booking enquiry' : 'Purchase enquiry',
    ...line.ids.map(
      (id, i) =>
        line.names[i] + ' (' + products.find((p) => p.id === id).sku + ')',
    ),
    set ? 'Complete set' : 'Individual piece',
    renting
      ? 'Start ' + date + ' · ' + days + ' day(s) · Return ' + win?.returnDate
      : '',
    'Price ' + money(line.fee),
    renting ? 'Refundable deposit ' + money(line.deposit) : '',
    location.origin + productPath({ ...piece, completeSet: set }),
  ]
    .filter(Boolean)
    .join('\n');
  const position = products.findIndex((p) => p.id === piece.id);
  const adjacent = (step) =>
    products[(position + step + products.length) % products.length];
  const cover = set ? setPhoto(piece) : piece.image;
  const matches = products.filter((p) => piece.members.includes(p.id));
  return (
    <main className="piece-page">
      <nav className="piece-nav" aria-label="Collection navigation">
        <a href="/catalogue">
          <ArrowLeft size={17} /> Back to catalogue
        </a>
        {products.length > 1 && (
          <div>
            <a href={productPath(adjacent(-1))} aria-label="Previous piece">
              <ChevronLeft size={18} />
            </a>
            <span>
              {String(position + 1).padStart(2, '0')} /{' '}
              {String(products.length).padStart(2, '0')}
            </span>
            <a href={productPath(adjacent(1))} aria-label="Next piece">
              <ChevronRight size={18} />
            </a>
          </div>
        )}
      </nav>
      <section className="piece-layout">
        <div className="piece-portrait">
          <ProductGallery
            key={String(set)}
            piece={{
              ...piece,
              photos: [cover, ...piece.photos.filter((url) => url !== cover)],
            }}
          />
          <div className="piece-caption">
            <span>{piece.origin || piece.region}</span>
            <span>{piece.sku}</span>
          </div>
        </div>
        <div className="detail-copy">
          <div className="piece-heading">
            <p className="label">{piece.craft}</p>
            <button
              aria-pressed={saved}
              aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
              onClick={onSave}
            >
              <Heart size={22} fill={saved ? 'currentColor' : 'none'} />
            </button>
          </div>
          <h1 tabIndex={-1}>
            {set
              ? piece.name.replace(/ (Short|Long) Haram$/, ' Combo')
              : piece.name}
          </h1>
          <p className="note">
            {set ? 'Includes ' + line.names.join(' and ') + '.' : piece.story}
          </p>

          <div
            className="modes order-options"
            role="group"
            aria-label="Order type"
          >
            {['rent', 'buy'].map((k) => (
              <button
                key={k}
                aria-pressed={k === mode}
                onClick={() => choose(k)}
              >
                <span>
                  {k === 'buy'
                    ? 'Buy'
                    : 'Rent for ' + days + (days === 1 ? ' day' : ' days')}
                </span>
                <strong>{money(k === 'buy' ? sale.fee : rent.fee)}</strong>
              </button>
            ))}
          </div>
          {price(mode, true) && (
            <>
              <div
                className="piece-options"
                role="group"
                aria-label="Jewellery selection"
              >
                {[false, true].map((v) => (
                  <button
                    key={String(v)}
                    aria-pressed={set === v}
                    onClick={() => selectSet(v)}
                  >
                    {v ? 'Complete set' : 'Individual piece'}
                  </button>
                ))}
              </div>
              {set && (
                <div className="set-items">
                  {line.ids.map((id, i) => (
                    <div key={id}>
                      <img
                        src={products.find((p) => p.id === id).image}
                        alt=""
                      />
                      {line.names[i]}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
          {renting && <RentalDates {...dates} />}
          <div className="piece-summary" aria-live="polite">
            {renting && (
              <div>
                Refundable deposit <span>{money(rent.deposit)}</span>
              </div>
            )}
            {renting && valid && win && (
              <div>
                Return by <span>{formatShortDate(win.returnDate)}</span>
              </div>
            )}
          </div>
          {!line.open && (
            <p role="status" className="note">
              {renting
                ? 'Unavailable for these dates. Try another date.'
                : 'This selection is reserved or sold.'}
            </p>
          )}
          <button
            className="action"
            disabled={!line.open || !valid}
            onClick={() => {
              onAddToBag({ ...line, piece: { ...piece, image: cover } });
            }}
          >
            {!valid
              ? 'Choose a valid date'
              : renting
                ? 'Add rental to bag'
                : 'Add purchase to bag'}{' '}
            <span>{money(line.total)}</span>
            <ArrowRight size={18} />
          </button>
          {settings.demo && (
            <p className="demo-note">Sample prices &middot; Test orders only</p>
          )}
          {valid && (
            <a
              className="wa"
              href={whatsapp(settings.whatsapp, message)}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle size={18} />
              WhatsApp {renting ? 'booking' : 'purchase enquiry'}
            </a>
          )}
          {valid && !settings.whatsapp && (
            <small>
              Business number pending. Opens WhatsApp contact selection.
            </small>
          )}
          {!line.open && (
            <div className="alternatives">
              {products
                .filter(
                  (p) =>
                    p.id !== piece.id &&
                    quote(products, p.id, false, mode, date, days).open,
                )
                .slice(0, 2)
                .map((p) => (
                  <button
                    className="suggest"
                    key={p.id}
                    onClick={() => onSelectPiece(p, mode)}
                  >
                    <img src={p.image} alt="" />
                    {p.name} ↗
                  </button>
                ))}
            </div>
          )}
          <div className="piece-notes">
            <details>
              <summary>Piece details</summary>
              <dl>
                {[
                  ['Style', piece.subcategory],
                  ['Origin', piece.origin || piece.region],
                  [
                    'Weight',
                    piece.weightGrams ? piece.weightGrams + ' g' : null,
                  ],
                  ['Reference', piece.sku],
                ].map(
                  ([label, value]) =>
                    value && (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                      </div>
                    ),
                )}
              </dl>
            </details>
            <details>
              <summary>Rentals &amp; returns</summary>
              <p>{settings.rental}</p>
              <p>{settings.refund}</p>
              <p>{settings.returns}</p>
              <a href="#terms">All terms &amp; conditions</a>
            </details>
          </div>
        </div>
      </section>
      {matches.length > 0 && (
        <section className="piece-matches">
          <h2>Complete the look</h2>
          {matches.map((item) => (
            <a key={item.id} href={productPath(item)}>
              <img src={item.image} alt="" loading="lazy" />
              <div>
                <span className="label">{item.craft}</span>
                <h3>{item.name}</h3>
                <span>
                  View piece <ArrowRight size={16} />
                </span>
              </div>
            </a>
          ))}
        </section>
      )}
      <footer className="piece-footer">
        <Brand footer />
        <a href="#process">How it works</a>
        <a href="#contact">Contact us</a>
        <a href="#terms">Terms &amp; conditions</a>
      </footer>
    </main>
  );
}
