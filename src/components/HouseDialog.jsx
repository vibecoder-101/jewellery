import { useLayoutEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { today, RENTAL_TIERS } from '../data/catalog';

export default function HouseDialog({ name, onClose, variant = '', children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const node = ref.current;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    node.showModal();
    node.querySelector('[data-focus]')?.focus();
    return () => {
      node.close();
      document.body.style.overflow = previous;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      role="dialog"
      className={'panel ' + variant}
      aria-label={name}
      onCancel={(e) => {
        e.stopPropagation();
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <button
        className="close-panel"
        aria-label={'Close ' + name}
        onClick={onClose}
      >
        <X size={20} />
      </button>
      <div className="panel-body">{children}</div>
    </dialog>
  );
}

export function RentalDates({
  eventDate,
  setEventDate,
  rentalTier,
  setRentalTier,
}) {
  return (
    <div className="rental-fields">
      <label>
        Event date
        <input
          id="inspector-event-date"
          type="date"
          min={today()}
          value={eventDate}
          onChange={(e) => setEventDate(e.target.value)}
        />
      </label>
      <fieldset>
        <legend>Rental period</legend>
        <div>
          {RENTAL_TIERS.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={t.id === rentalTier}
              onClick={() => setRentalTier(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
