import { reconcile } from './reconcile.js';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { ensure } from './logic.js';
import { orderAmounts } from '../src/data/settlement.js';

// Only a trusted payment adapter can send this normalized, signed envelope.
export function verifyNotification(raw, headers, now = Date.now()) {
  const stamp = headers['x-closet-time'];
  const sig = headers['x-closet-signature'];
  ensure(
    typeof stamp === 'string' &&
      /^\d{10}$/.test(stamp) &&
      Math.abs(now / 1000 - Number(stamp)) <= 300 &&
      typeof sig === 'string' &&
      /^[a-f0-9]{64}$/.test(sig),
    'Invalid payment signature.',
    401,
  );
  const body = JSON.parse(raw.toString('utf8'));
  ensure(typeof body?.demo === 'boolean', 'Missing shop mode.');
  const { CLOSET_WEBHOOK_TEST: test, CLOSET_WEBHOOK_LIVE: live } = process.env;
  const key = body.demo ? test : live;
  ensure(
    key?.length >= 32 && test !== live,
    'Payment adapter is not configured.',
    503,
  );
  const expected = createHmac('sha256', key)
    .update(stamp + '.')
    .update(raw)
    .digest();
  ensure(
    timingSafeEqual(expected, Buffer.from(sig, 'hex')),
    'Invalid payment signature.',
    401,
  );
  const { eventId, paymentId, orderId, type, amount, currency, demo } = body;
  ensure(
    [eventId, paymentId, orderId].every(
      (s) => typeof s === 'string' && /^[a-zA-Z0-9_-]{1,150}$/.test(s),
    ) &&
      ['received', 'deposit', 'refund'].includes(type) &&
      Number.isSafeInteger(amount) &&
      amount > 0 &&
      ['USD', 'DKK'].includes(currency),
    'Invalid payment event.',
  );
  return { eventId, paymentId, orderId, type, amount, currency, demo };
}
export function acceptNotification(order, event, previous, binding) {
  ensure(order && order.demo === event.demo, 'Order or mode not found.', 409);
  ensure(
    !binding || binding === order.id,
    'Payment already associated with another order.',
    409,
  );
  if (previous) {
    ensure(
      Object.keys(event).every((k) => event[k] === previous[k]),
      'Conflicting event ID.',
      409,
    );
    return { duplicate: true };
  }
  const { total, deposit, currency } = orderAmounts(order.items);
  ensure(event.currency === currency, 'Payment currency mismatch.');
  ensure(
    event.amount === (event.type === 'deposit' ? deposit : total),
    'Payment amount mismatch.',
    409,
  );
  const history = [...(order.payments || []), ...(order.pendingEvents || [])];
  ensure(
    history.every((e) => e.paymentId === event.paymentId),
    'Payment reference conflict.',
    409,
  );
  if (history.some((e) => e.type === event.type)) return { duplicate: true };
  ensure(
    !history.some(
      (e) =>
        [event.type, e.type].includes('deposit') &&
        [event.type, e.type].includes('refund'),
    ),
    'Conflicting refunds.',
    409,
  );
  ensure(
    !(event.type === 'deposit' && order.status === 'cancelled') &&
      !(event.type === 'refund' && order.status === 'completed'),
    'Order state conflict.',
    409,
  );
  order.pendingEvents = [...(order.pendingEvents || []), event];
  reconcile(order);
  return {
    queued: order.pendingEvents.some((e) => e.eventId === event.eventId),
  };
}
