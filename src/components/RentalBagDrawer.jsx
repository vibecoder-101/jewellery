import { useState } from 'react';
import { Trash2, ArrowRight } from 'lucide-react';
import HouseDialog from './HouseDialog';
import { formatINR, formatShortDate, getRentalWindow } from '../data/catalog';

export default function RentalBagDrawer({
  isOpen,
  items,
  onClose,
  onRemoveItem,
  onClearBag,
}) {
  const [checkedOut, setCheckedOut] = useState(false);
  const [bookingRef, setBookingRef] = useState('');

  const subtotalRent = items.reduce(
    (sum, item) => sum + item.fee + item.waiverFee,
    0,
  );
  const totalDeposit = items.reduce((sum, item) => sum + item.deposit, 0);
  const grandTotal = subtotalRent + totalDeposit;

  const handleConfirm = () => {
    const code = 'AAB-' + Math.floor(100000 + Math.random() * 900000);
    setBookingRef(code);
    setCheckedOut(true);
  };

  const handleDone = () => {
    setCheckedOut(false);
    onClearBag();
    onClose();
  };

  if (!isOpen) return null;
  return (
    <HouseDialog
      name="rental bag"
      onClose={checkedOut ? handleDone : onClose}
      variant="bag-panel"
    >
      <p className="label">Aabharan</p>
      {checkedOut ? (
        <>
          <h2>Reservation preview</h2>
          <p className="note">
            Demo reference {bookingRef}. No dates have been held and no payment
            has been taken.
          </p>
          <button className="action" onClick={handleDone}>
            Back to collection
          </button>
        </>
      ) : (
        <>
          <h2>Your rental bag</h2>
          {!items.length ? (
            <>
              <p className="note">
                Your bag is empty. Choose a piece to see available dates and
                matching jewellery.
              </p>
              <button
                className="action"
                onClick={() => {
                  onClose();
                  requestAnimationFrame(() =>
                    document.getElementById('catalog').scrollIntoView(),
                  );
                }}
              >
                Explore collection <ArrowRight size={18} />
              </button>
            </>
          ) : (
            <>
              {items.map((item, i) => {
                const win = getRentalWindow(item.eventDate, item.rentalTier);
                return (
                  <div className="bag-item" key={i}>
                    <img src={item.piece.image} alt="" />
                    <div>
                      <h3>{item.piece.name}</h3>
                      <small>
                        {formatShortDate(item.eventDate)} · {item.rentalTier}{' '}
                        days
                      </small>
                      <small>
                        Delivery {formatShortDate(win.arriveDate)} · Pickup{' '}
                        {formatShortDate(win.returnDate)}
                      </small>
                      <small>Deposit {formatINR(item.deposit)}</small>
                      <strong>{formatINR(item.fee + item.waiverFee)}</strong>
                    </div>
                    <button
                      aria-label="Remove item"
                      onClick={() => onRemoveItem(i)}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                );
              })}
              <div className="sums">
                <div className="sum-line">
                  Rental & care <span>{formatINR(subtotalRent)}</span>
                </div>
                <div className="sum-line">
                  Refundable deposits <span>{formatINR(totalDeposit)}</span>
                </div>
                <div className="sum-line">
                  Insured delivery & pickup <span>Included</span>
                </div>
                <div className="sum-line total">
                  Total <span>{formatINR(grandTotal)}</span>
                </div>
              </div>
              <p className="note">
                ID verification takes place before dispatch. Deposits are
                refundable within 48 hours of return.
              </p>
              <button className="action" onClick={handleConfirm}>
                Preview reservation <ArrowRight size={18} />
              </button>
            </>
          )}
        </>
      )}
    </HouseDialog>
  );
}
