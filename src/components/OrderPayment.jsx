import { formatDKK } from '../data/catalog';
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

export default function OrderPayment({ order, busy, onRecord }) {
  const { label, action, amount, currency, held } = settlement(order);
  function record() {
    const prompt =
      actions[action] +
      ' of ' +
      formatDKK(amount / 100) +
      ' for ' +
      order.customer +
      '?\n\nOnly record money already exchanged outside the website. This will not transfer funds.';
    if (window.confirm(prompt))
      onRecord('payment', { id: order.id, type: action, amount, currency });
  }
  return (
    <div className="adm-payment">
      <div className="adm-payment-row">
        <span>
          <strong>{label}</strong>
          {held > 0 && <> · {formatDKK(held / 100)} deposit</>}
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
            <button
              type="button"
              className="adm-btn"
              disabled={busy}
              onClick={record}
            >
              {actions[action]} · {formatDKK(amount / 100)}
            </button>
          )}
      </div>
      {order.payments?.length > 0 && (
        <details>
          <summary>Payment history</summary>
          {order.payments.map((event) => (
            <div className="adm-payment-row" key={event.type}>
              <span>
                {past[event.type]} · {formatDKK(event.amount / 100)}
                {event.paymentId && <small> / {event.paymentId}</small>}
              </span>
              <time dateTime={event.recordedAt}>
                {new Date(event.recordedAt).toLocaleString('en-DK', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                  timeZone: 'Europe/Copenhagen',
                })}{' '}
                · Copenhagen
              </time>
            </div>
          ))}
        </details>
      )}
    </div>
  );
}
