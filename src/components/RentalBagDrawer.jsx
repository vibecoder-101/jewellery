import { useState } from 'react';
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
  onClose,
}) {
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
  const sum = (key) => items.reduce((total, p) => total + p[key], 0);
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    pending(true);
    fail('');
    try {
      const order = await request('orders', {
        demo: settings.demo,
        ...Object.fromEntries(new FormData(e.currentTarget)),
        items: items.map(({ piece: _piece, ...line }) => line),
      });
      done(order.id);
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
          <p className="note">Reference {receipt}</p>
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
                requestAnimationFrame(() =>
                  document.getElementById('catalog').scrollIntoView(),
                );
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
                  Items <span>{money(sum('fee'))}</span>
                </div>
                {sum('deposit') > 0 && (
                  <div className="sum-line">
                    Refundable deposits <span>{money(sum('deposit'))}</span>
                  </div>
                )}
                <div className="sum-line total">
                  Total <span>{money(sum('total'))}</span>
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
