import React, { useState } from 'react';
import HouseDialog, { RentalDates } from './HouseDialog';
import { Search, ArrowRight } from 'lucide-react';
import {
  JEWELLERY_CATALOG,
  checkPieceAvailability,
  formatINR,
  formatShortDate,
} from '../data/catalog';

const QUICK_DATES = [
  { label: 'Late Dec Soirée', date: '2026-12-28' },
  { label: 'Sankranti / Pongal', date: '2027-01-14' },
  { label: 'Feb Muhurtham', date: '2027-02-07' },
  { label: 'Spring Reception', date: '2027-02-20' },
];

export function EventDateModal({ isOpen, onClose, ...dates }) {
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
      <div className="quick-dates">
        {QUICK_DATES.map((q) => (
          <button
            key={q.date}
            aria-pressed={dates.eventDate === q.date}
            onClick={() => dates.setEventDate(q.date)}
          >
            {q.label} · {formatShortDate(q.date)}
          </button>
        ))}
      </div>
      <p className="note" aria-live="polite">
        {dates.eventDate
          ? count + ' pieces available for these dates.'
          : 'Select an event date to see availability.'}
      </p>
      <button
        className="action"
        disabled={!dates.eventDate}
        onClick={() => {
          onClose();
          requestAnimationFrame(() =>
            document.getElementById('catalog').scrollIntoView(),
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
              setSubmitted(true);
            }}
          >
            <label>
              Your name
              <input required autoComplete="name" placeholder="Full name" />
            </label>
            <label>
              WhatsApp number
              <input
                required
                type="tel"
                autoComplete="tel"
                placeholder="Include your country code"
              />
            </label>
            <label>
              Style preference
              <select>
                <option>North & South Indian</option>
                <option>South Indian temple jewellery</option>
                <option>North Indian kundan, polki & jadau</option>
                <option>Contemporary</option>
              </select>
            </label>
            <button className="action">
              Preview request <ArrowRight size={18} />
            </button>
          </form>
        </>
      )}
    </HouseDialog>
  );
}

export function SearchOverlay({ isOpen, onClose, onSelectPiece }) {
  const [query, setQuery] = useState('');
  if (!isOpen) return null;
  const results = JEWELLERY_CATALOG.filter((p) =>
    [p.name, p.craft, p.region, p.category, p.origin, ...p.occasion]
      .join(' ')
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  return (
    <HouseDialog name="search" variant="lookup" onClose={onClose}>
      <p className="label">Aabharan</p>
      <h2>Search the collection</h2>
      <label className="search-field">
        <Search size={20} />
        <input
          type="search"
          data-focus
          aria-label="Search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Try polki, jhumkas or sangeet"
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
          key={p.id}
          onClick={() => {
            onClose();
            onSelectPiece(p);
          }}
        >
          <img src={p.image} alt="" />
          <span>
            {p.name}
            <small>{formatINR(p.baseRent3Day)} / 3 days</small>
          </span>
          <ArrowRight size={17} />
        </button>
      ))}
    </HouseDialog>
  );
}
