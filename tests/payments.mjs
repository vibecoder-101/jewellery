import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { quote, today, addDays } from '../src/data/catalog.js';

export async function checkPayments(api) {
  const { products } = await (await api('shop')).json();
  const date = addDays(today(), 120);
  const line = quote(products, 'ac-mint', false, 'rent', date, 1);
  const body = {
    requestId: randomUUID(),
    demo: true,
    termsAccepted: true,
    customer: 'Retry test',
    contact: 'retry@example.org',
    items: [line],
    payments: [{ type: 'received' }],
  };
  const submit = (extra = {}) => api('orders', { ...body, ...extra });
  const both = await Promise.all([submit(), submit()]);
  assert.deepEqual(
    both.map((r) => r.status),
    [200, 200],
  );
  const receipt = await both[0].json();
  assert.deepEqual(receipt, await both[1].json());
  const { id, total, deposit } = receipt;
  assert.equal(total, Math.round(line.total * 100));
  assert.equal(deposit, Math.round(line.deposit * 100));
  assert.equal(receipt.currency, 'DKK');
  assert.equal((await submit({ customer: 'Changed' })).status, 409);
  assert.equal((await submit({ requestId: randomUUID() })).status, 409);
  const pay = (type, amount, extra = {}, auth = true) =>
    api('admin/payment', { id, type, amount, currency: 'DKK', ...extra }, auth);
  const status = (status) => api('admin/status', { id, status }, true);
  assert.equal((await pay('received', total, {}, false)).status, 401);
  assert.equal((await pay('received', total - 1)).status, 409);
  assert.equal((await pay('received', total, { currency: 'USD' })).status, 409);
  assert.equal((await pay('refund', total)).status, 409);
  const payments = await Promise.all([
    pay('received', total),
    pay('received', total),
  ]);
  assert.deepEqual(payments.map((r) => r.status).sort(), [200, 409]);
  assert.equal((await pay('deposit', deposit)).status, 409);
  assert.equal((await status('confirmed')).status, 200);
  assert.equal((await status('completed')).status, 200);
  assert.equal((await pay('deposit', deposit)).status, 200);
  assert.equal((await pay('deposit', deposit)).status, 409);
  const snapshot = await (await api('admin', null, true)).json();
  const orders = snapshot.orders.filter((o) => o.id === id);
  assert.equal(orders.length, 1);
  assert.deepEqual(
    orders[0].payments.map((e) => e.type),
    ['received', 'deposit'],
  );
  assert.equal((await status('cancelled')).status, 409);
  const another = await submit({ requestId: randomUUID() });
  assert.equal(another.status, 200);
  const cancelled = await another.json();
  assert.equal(
    (await pay('received', total, { id: cancelled.id })).status,
    200,
  );
  assert.equal(
    (await api('admin/status', { id: cancelled.id, status: 'cancelled' }, true))
      .status,
    200,
  );
  assert.equal((await pay('refund', total, { id: cancelled.id })).status, 200);
  assert.equal((await pay('refund', total, { id: cancelled.id })).status, 409);
  const publicData = await (await api('shop')).text();
  for (const value of [
    id,
    body.contact,
    body.requestId,
    'payments',
    'fingerprint',
  ])
    assert(!publicData.includes(value));
  console.log('Checkout retry, payment, deposit and cancellation tests passed');
}
