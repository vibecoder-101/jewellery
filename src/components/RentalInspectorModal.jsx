import { useState } from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { useShop } from '../useShop';
import HouseDialog, { RentalDates } from './HouseDialog';
import ProductGallery from './ProductGallery';
import {
  quote,
  formatDKK as money,
  formatShortDate,
  getRentalWindow,
  today,
  whatsapp,
  productPath,
} from '../data/catalog';

export default function RentalInspectorModal({
  piece,
  initialMode,
  onAddToBag,
  onClose,
  onSelectPiece,
  ...dates
}) {
  const { products, settings } = useShop();
  const [mode, choose] = useState(initialMode);
  const [set, selectSet] = useState(false);
  if (!piece) return null;
  const { eventDate: date, rentalTier: days } = dates;
  const price = (kind, full) =>
    quote(products, piece.id, full, kind, date, days);
  const sale = price('buy', set);
  const rent = price('rent', set);
  if (!sale)
    return (
      <HouseDialog name="selection changed" onClose={onClose}>
        <button onClick={() => selectSet(false)}>
          Set unavailable. View individual piece
        </button>
      </HouseDialog>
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
    location.origin + productPath(piece),
  ]
    .filter(Boolean)
    .join('\n');
  return (
    <HouseDialog name="inspector" variant="detail-panel" onClose={onClose}>
      <div className="inspect-stage">
        <span>
          {piece.sku} · {piece.origin}
        </span>
        <ProductGallery key={piece.id} piece={piece} />
        <div className="sum-line">
          <span>
            {piece.weightGrams} g · {piece.subcategory}
          </span>
          <span>{piece.region}</span>
        </div>
      </div>
      <div className="detail-copy">
        <p className="label">{piece.craft}</p>
        <h2>{piece.name}</h2>
        <p className="note">{piece.story}</p>
        {settings.demo && (
          <p className="demo-note">Sample DKK prices · Test orders only</p>
        )}
        <div
          className="modes order-options"
          role="group"
          aria-label="Order type"
        >
          {['rent', 'buy'].map((k) => (
            <button key={k} aria-pressed={k === mode} onClick={() => choose(k)}>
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
                    <img src={products.find((p) => p.id === id).image} alt="" />
                    {line.names[i]}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
        {renting && <RentalDates {...dates} />}
        <div className="sums">
          {renting && (
            <>
              <div className="sum-line">
                Rental fee <span>{money(rent.fee)}</span>
              </div>
              <div className="sum-line">
                Refundable deposit <span>{money(rent.deposit)}</span>
              </div>
            </>
          )}
          <div className="sum-line total">
            {renting ? 'Rent + deposit' : 'Buy outright'}{' '}
            <span>{money(line.total)}</span>
          </div>
        </div>
        {renting && valid && win && (
          <div className="timeline">
            <span>
              First day<b>{formatShortDate(date)}</b>
            </span>
            <span>
              Last day<b>{formatShortDate(win.wearEndDate)}</b>
            </span>
            <span>
              Return<b>{formatShortDate(win.returnDate)}</b>
            </span>
          </div>
        )}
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
            onAddToBag({ ...line, piece });
            onClose();
          }}
        >
          {!valid
            ? 'Choose a valid date'
            : renting
              ? 'Add rental to bag'
              : 'Add purchase to bag'}{' '}
          <ArrowRight size={18} />
        </button>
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
      </div>
    </HouseDialog>
  );
}
