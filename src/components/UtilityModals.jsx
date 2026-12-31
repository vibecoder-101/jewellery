import PiecePhoto from './PiecePhoto';
import { useShop } from '../useShop';
import React, { useState } from 'react';
import HouseDialog, { RentalDates } from './HouseDialog';
import { Search, ArrowRight } from 'lucide-react';
import {
  today,
  whatsapp,
  checkPieceAvailability,
  productPath,
} from '../data/catalog';

export function EventDateModal({ isOpen, onClose, ...dates }) {
  const { products: JEWELLERY_CATALOG, settings } = useShop();
  if (!isOpen) return null;
  const count = JEWELLERY_CATALOG.filter(
    (p) =>
      checkPieceAvailability(p, dates.eventDate, dates.rentalTier).available,
  ).length;
  return (
    <HouseDialog name="event dates" onClose={onClose}>
      <p className="label">Rental availability</p>
      <h2>When is your celebration?</h2>
      <RentalDates {...dates} />

      <p className="note" aria-live="polite">
        {dates.eventDate
          ? count + ' pieces available for these dates.'
          : 'Select an event date to see availability.'}
      </p>
      <button
        className="action"
        disabled={
          !dates.eventDate || dates.eventDate < today(settings.timeZone)
        }
        onClick={() => {
          onClose();
          requestAnimationFrame(() =>
            document.getElementById('catalog')?.scrollIntoView(),
          );
        }}
      >
        Apply dates <ArrowRight size={18} />
      </button>
    </HouseDialog>
  );
}

export function ConsultationModal({ isOpen, onClose }) {
  const [submitted, setSubmitted] = useState(false);
  const { settings } = useShop();
  if (!isOpen) return null;
  function close() {
    setSubmitted(false);
    onClose();
  }
  return (
    <HouseDialog name="private styling" onClose={close}>
      <p className="label">Complimentary video consultation</p>
      {submitted ? (
        <>
          <h2>Styling request preview</h2>
          <p className="note">
            This is a demonstration. No request has been sent and no appointment
            has been scheduled.
          </p>
          <button className="action" onClick={close}>
            Done
          </button>
        </>
      ) : (
        <>
          <h2>Private bridal styling</h2>
          <p className="note">
            Choose jewellery to complement your sari or lehenga with a bridal
            stylist.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              if (settings.whatsapp)
                window.open(
                  whatsapp(
                    settings.whatsapp,
                    'Hello Aabharana Closet, I would like a bridal styling consultation. ' +
                      [...data.values()].join(' / '),
                  ),
                  '_blank',
                  'noopener,noreferrer',
                );
              else setSubmitted(true);
            }}
          >
            <label>
              Your name
              <input
                required
                name="name"
                autoComplete="name"
                placeholder="Full name"
              />
            </label>
            <label>
              WhatsApp number
              <input
                required
                type="tel"
                name="phone"
                autoComplete="tel"
                placeholder="Include your country code"
              />
            </label>
            <label>
              Style preference
              <select name="style">
                <option>North & South Indian</option>
                <option>South Indian temple jewellery</option>
                <option>North Indian kundan, polki & jadau</option>
                <option>Contemporary</option>
              </select>
            </label>
            <button className="action">
              {settings.whatsapp ? 'Enquire on WhatsApp' : 'Preview request'}{' '}
              <ArrowRight size={18} />
            </button>
          </form>
        </>
      )}
    </HouseDialog>
  );
}

export function SearchOverlay({ groups, isOpen, onClose, onSelectPiece }) {
  const [query, setQuery] = useState('');
  const { products: JEWELLERY_CATALOG, settings } = useShop();
  if (!isOpen) return null;
  const belts = new Set(
    JEWELLERY_CATALOG.filter((p) => p.category === 'belts').map((p) => p.id),
  );
  const sets = groups.flatMap((g) =>
    g.items.filter((p) => p.completeSet && p.setCategory === g.id),
  );
  const results = [...sets, ...JEWELLERY_CATALOG].filter((p) =>
    [
      p.name,
      p.category === 'belts' ||
      (p.completeSet && p.members.some((id) => belts.has(id)))
        ? 'Vaddanam'
        : '',
      p.alsoBridal
        ? settings.categories.find((c) => c.id === 'bridal')?.label
        : '',
      p.sku,
      p.story,
      p.craft,
      p.region,
      settings.categories.find((c) => c.id === p.category)?.label,
      p.subcategory,
      p.origin,
      ...p.occasion,
    ]
      .join(' ')
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  return (
    <HouseDialog name="search" variant="lookup" onClose={onClose}>
      <p className="label">Aabharana Closet</p>
      <h2>Search the collection</h2>
      <label className="search-field">
        <Search size={20} />
        <input
          type="search"
          data-focus
          aria-label="Search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Try Nakshi, kasu or short haram"
        />
      </label>
      <p className="note" aria-live="polite">
        {results.length
          ? results.length +
            ' matching ' +
            (results.length === 1 ? 'piece' : 'pieces')
          : 'No matches. Try a craft, region or occasion.'}
      </p>
      {results.map((p) => (
        <button
          className="suggest"
          key={productPath(p)}
          onClick={() => {
            onClose();
            onSelectPiece(p);
          }}
        >
          <PiecePhoto src={p.image} />
          <span>
            {p.name}
            <small>
              {p.completeSet
                ? settings.categories.find((c) => c.id === p.setCategory)?.label
                : p.craft}
            </small>
          </span>
          <ArrowRight size={17} />
        </button>
      ))}
    </HouseDialog>
  );
}
