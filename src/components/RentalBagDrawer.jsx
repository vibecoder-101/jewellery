import { orderAmounts } from '../data/settlement';
import { useState, useRef } from 'react';
import { Trash2, ArrowRight } from 'lucide-react';
import HouseDialog from './HouseDialog';
import { request, formatDKK as money, getRentalWindow } from '../data/catalog';
import { useShop } from '../useShop';
import { Terms } from './StoreInfo';

export default function RentalBagDrawer({
  isOpen,
  items,
  onRemoveItem,
  onClearBag,
  onBrowse,
  onClose,
}) {
  const attempt = useRef(null);
  const [busy, pending] = useState(false);
  const [error, fail] = useState('');
  const [receipt, done] = useState('');
  const { refresh, settings } = useShop();
  if (!isOpen) return null;
  function close() {
    if (!busy) {
      done('');
      fail('');
      onClose();
    }
  }
  const totals = orderAmounts(items);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    pending(true);
    fail('');
    try {
      const payload = {
        demo: settings.demo,
        ...Object.fromEntries(new FormData(e.currentTarget)),
        items: items.map(
          ({ id, set, mode, date, days, ids, fee, deposit }) => ({
            id,
            set,
            mode,
            date,
            days,
            ids,
            fee,
            deposit,
          }),
        ),
      };
      const serialized = JSON.stringify(payload);
      if (attempt.current?.serialized !== serialized)
        attempt.current = {
          serialized,
          requestId:
            crypto.randomUUID?.() ??
            [4, 2, 2, 2, 6]
              .map((n) =>
                Array.from(crypto.getRandomValues(new Uint8Array(n)), (byte) =>
                  byte.toString(16).padStart(2, '0'),
                ).join(''),
              )
              .join('-'),
        };
      const order = await request('orders', {
        ...payload,
        requestId: attempt.current.requestId,
      });
      attempt.current = null;
      done(order);
      onClearBag();
    } catch (err) {
      fail(err.message);
    } finally {
      refresh();
      pending(false);
    }
  }
  return (
    <HouseDialog name="shopping bag" variant="bag-panel" onClose={close}>
      <p className="label">Aabharana Closet</p>
      {receipt ? (
        <>
          <h2>Order received</h2>
          <p className="note">Reference {receipt.id}</p>
          <p>Order total {money(receipt.total / 100)}</p>
          <p className="note">
            {settings.demo
              ? 'Test order saved.'
              : 'Your items are held pending confirmation. Payment and handover will be arranged directly.'}{' '}
            No payment has been taken.
          </p>
          <button className="action" onClick={close}>
            Done
          </button>
        </>
      ) : (
        <>
          <h2>Your bag</h2>
          {!items.length ? (
            <button
              className="action"
              onClick={() => {
                close();
                onBrowse();
              }}
            >
              Explore collection <ArrowRight size={18} />
            </button>
          ) : (
            <>
              {items.map((item, i) => (
                <div className="bag-item" key={i}>
                  <img src={item.piece.image} alt="" />
                  <div>
                    <h3>{item.names.join(' + ')}</h3>
                    {item.mode === 'buy' ? (
                      <small>Direct purchase</small>
                    ) : (
                      <>
                        <small>
                          Rental · {item.date} · {item.days}{' '}
                          {item.days === 1 ? 'day' : 'days'}
                        </small>
                        <small>
                          Return{' '}
                          {getRentalWindow(item.date, item.days).returnDate}
                        </small>
                        <small>Refundable deposit {money(item.deposit)}</small>
                      </>
                    )}
                    <strong>{money(item.fee)}</strong>
                  </div>
                  <button
                    disabled={busy}
                    onClick={() => {
                      fail('');
                      onRemoveItem(i);
                    }}
                    aria-label="Remove item"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              ))}
              <div className="sums">
                <div className="sum-line">
                  Items <span>{money(totals.fees / 100)}</span>
                </div>
                {totals.deposit / 100 > 0 && (
                  <div className="sum-line">
                    Refundable deposits{' '}
                    <span>{money(totals.deposit / 100)}</span>
                  </div>
                )}
                <div className="sum-line total">
                  Total <span>{money(totals.total / 100)}</span>
                </div>
              </div>
              <form onSubmit={submit}>
                <label>
                  Your name
                  <input
                    required
                    maxLength="100"
                    name="customer"
                    autoComplete="name"
                  />
                </label>
                <label>
                  Phone or email
                  <input required maxLength="150" name="contact" />
                </label>
                <Terms />
                <label>
                  <input type="checkbox" required /> I agree to the terms and
                  conditions.
                </label>
                <p>
                  {settings.demo
                    ? 'Test orders reserve sample stock.'
                    : 'Payment and handover are arranged after confirmation.'}{' '}
                  No online payment.
                </p>
                {error && <p role="alert">{error}</p>}
                <button disabled={busy} className="action">
                  {busy
                    ? 'Saving…'
                    : settings.demo
                      ? 'Place test order'
                      : 'Place order'}
                </button>
              </form>
            </>
          )}
        </>
      )}
    </HouseDialog>
  );
}
