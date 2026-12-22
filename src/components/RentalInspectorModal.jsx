import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import HouseDialog, { RentalDates } from './HouseDialog';
import Interactive3DStage from './Interactive3DStage';
import {
  JEWELLERY_CATALOG,
  checkPieceAvailability,
  calculateRentalFee,
  formatINR,
  formatShortDate,
} from '../data/catalog';

export default function RentalInspectorModal({
  piece,
  eventDate,
  setEventDate,
  rentalTier,
  setRentalTier,
  onClose,
  onSelectPiece,
  onAddToBag,
}) {
  const [selectedComponents, setSelectedComponents] = useState([]);
  const [damageWaiver, setDamageWaiver] = useState(true);

  if (!piece) return null;

  const availability = checkPieceAvailability(piece, eventDate, rentalTier);
  const pricing = calculateRentalFee(piece, rentalTier, selectedComponents);
  const waiverFee = damageWaiver ? 450 : 0;

  // Closest heirloom open for the same dates (from same region or curated pairings)
  const alternativeMatches = JEWELLERY_CATALOG.filter(
    (p) =>
      p.id !== piece.id &&
      checkPieceAvailability(p, eventDate, rentalTier).available,
  )
    .sort((a, b) =>
      a.region === piece.region ? -1 : b.region === piece.region ? 1 : 0,
    )
    .slice(0, 2);

  const toggleComponent = (id) => {
    setSelectedComponents((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleReserve = () => {
    if (!eventDate || !availability.available) return;
    onAddToBag({
      piece,
      eventDate,
      rentalTier,
      selectedComponentIds: selectedComponents,
      fee: pricing.fee,
      deposit: pricing.deposit,
      waiverFee,
      weight: pricing.weight,
    });
    onClose();
  };

  const win = availability.window;
  return (
    <HouseDialog variant="detail-panel" name="inspector" onClose={onClose}>
      <div className="inspect-stage">
        <span>
          {piece.sku} · {piece.origin}
        </span>
        <Interactive3DStage
          key={piece.id}
          piece={piece}
          heightClass="model-height"
        />
        <div className="sum-line">
          <span>{pricing.weight} g total weight</span>
          <span>Value {formatINR(piece.retailValue)}</span>
        </div>
      </div>
      <div className="detail-copy">
        <p className="label">{piece.craft}</p>
        <h2>{piece.name}</h2>
        <p className="note">{piece.story}</p>
        <RentalDates
          {...{ eventDate, setEventDate, rentalTier, setRentalTier }}
        />
        {win &&
          (availability.available ? (
            <div className="timeline">
              <span>
                Delivery<b>{formatShortDate(win.arriveDate)}</b>
              </span>
              <span>
                Event<b>{formatShortDate(win.eventDate)}</b>
              </span>
              <span>
                Pickup<b>{formatShortDate(win.returnDate)}</b>
              </span>
            </div>
          ) : (
            <div className="alternatives">
              <p>
                Reserved for these dates. Try another date or explore available
                pieces.
              </p>
              {alternativeMatches.map((alt) => (
                <button
                  className="suggest"
                  key={alt.id}
                  onClick={() => onSelectPiece(alt)}
                >
                  <img src={alt.image} alt="" />
                  <span>
                    {alt.name}
                    <small>
                      {formatINR(calculateRentalFee(alt, rentalTier).fee)} /{' '}
                      {rentalTier} days
                    </small>
                  </span>
                  <ArrowRight size={16} />
                </button>
              ))}
            </div>
          ))}
        <h3>Your selection</h3>
        {piece.components.map((comp) => {
          const checked = comp.required || selectedComponents.includes(comp.id);
          return (
            <label className="choice" key={comp.id}>
              <input
                type="checkbox"
                disabled={comp.required}
                checked={checked}
                onChange={() => toggleComponent(comp.id)}
              />
              <span>
                {comp.name}
                <small>{comp.weight} g</small>
              </span>
              <span>
                {comp.required ? 'Included' : '+' + formatINR(comp.rentDelta)}
              </span>
            </label>
          );
        })}
        <label className="choice">
          <input
            type="checkbox"
            checked={damageWaiver}
            onChange={(e) => setDamageWaiver(e.target.checked)}
          />
          <span>Optional damage waiver</span>
          <span>+{formatINR(450)}</span>
        </label>
        <div className="sums">
          <div className="sum-line">
            Rental fee <span>{formatINR(pricing.fee)}</span>
          </div>
          {damageWaiver && (
            <div className="sum-line">
              Damage waiver <span>{formatINR(waiverFee)}</span>
            </div>
          )}
          <div className="sum-line">
            Refundable deposit <span>{formatINR(pricing.deposit)}</span>
          </div>
          <div className="sum-line">
            Insured delivery & pickup <span>Included</span>
          </div>
          <div className="sum-line total">
            Total{' '}
            <span>{formatINR(pricing.fee + pricing.deposit + waiverFee)}</span>
          </div>
        </div>
        <button
          className="action"
          disabled={!eventDate || !availability.available}
          onClick={handleReserve}
        >
          {!eventDate
            ? 'Choose an event date'
            : availability.available
              ? 'Add to Rental Bag'
              : 'Reserved on selected dates'}{' '}
          <ArrowRight size={18} />
        </button>
      </div>
    </HouseDialog>
  );
}
