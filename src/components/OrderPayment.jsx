import { formatMoney, zones } from '../data/catalog';
import { settlement } from '../data/settlement';

const actions = {
  received: 'Record payment',
  refund: 'Record full refund',
  deposit: 'Record deposit return',
};
const past = {
  received: 'Payment received',
  refund: 'Refund recorded',
  deposit: 'Deposit returned',
};

export default function OrderPayment({ order, busy, onRecord, timeZone }) {
  const { label, action, amount, currency, held } = settlement(order);
  function record(e) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const prompt =
      actions[action] +
      ' of ' +
      formatMoney(amount / 100, currency) +
      ' for ' +
      order.customer +
      '?\n\nOnly record money already exchanged outside the website. This will not transfer funds.';
    if (window.confirm(prompt))
      onRecord('payment', {
        id: order.id,
        type: action,
        amount,
        currency,
        ...data,
      });
  }
  return (
    <div className="adm-payment">
      <div className="adm-payment-row">
        <span>
          <strong>{label}</strong>
          {held > 0 && <> · {formatMoney(held / 100, currency)} deposit</>}
        </span>
        {order.pendingEvents?.length > 0 && (
          <small>
            {order.pendingEvents
              .map((e) =>
                e.type === 'deposit'
                  ? 'Deposit return pending'
                  : 'Full refund pending',
              )
              .join(', ')}
            . Awaiting payment or order update.
          </small>
        )}
        {action &&
          !order.pendingEvents?.length &&
          !order.payments?.some((e) => e.method === 'adapter') && (
            <form className="ops-record" onSubmit={record}>
              <select
                name="channel"
                aria-label="Actual payment method"
                disabled={busy}
              >
                <option value="">Method unspecified</option>
                {['PayPal', 'PhonePe', 'Cash', 'Bank transfer', 'Other'].map(
                  (m) => (
                    <option key={m}>{m}</option>
                  ),
                )}
              </select>
              <input
                name="reference"
                aria-label="Transaction reference"
                maxLength={120}
                placeholder="Reference (optional)"
                disabled={busy}
              />
              <button type="submit" className="adm-btn" disabled={busy}>
                {actions[action]} · {formatMoney(amount / 100, currency)}
              </button>
            </form>
          )}
      </div>
      {order.payments?.length > 0 && (
        <details>
          <summary>Payment history</summary>
          {order.payments.map((event) => (
            <div className="adm-payment-row" key={event.type}>
              <span>
                {past[event.type]} · {formatMoney(event.amount / 100, currency)}
                {event.channel && <small> · {event.channel}</small>}
                {event.reference && <small> · {event.reference}</small>}
                {event.paymentId && <small> / {event.paymentId}</small>}
              </span>
              <time dateTime={event.recordedAt}>
                {new Date(event.recordedAt).toLocaleString('en-US', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                  timeZone,
                })}{' '}
                · {zones[timeZone]}
              </time>
            </div>
          ))}
        </details>
      )}
    </div>
  );
}
