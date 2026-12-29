import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import {
  changeCategories,
  defaults,
  money,
  validateProductPayload,
  prepareCheckout,
  updateOrder,
  validateSettingsPayload,
} from '../server/logic.js';
import { quote, today, addDays, shoppingGroups } from '../src/data/catalog.js';
import { settlement, orderAmounts } from '../src/data/settlement.js';
import { acceptNotification } from '../server/webhook.js';
import { checkoutCart } from '../server/accounts.js';

const piece = {
  id: 'a',
  name: 'Kada',
  category: 'bangles',
  subcategory: 'Kadas',
  active: true,
  members: ['b'],
  bookedRanges: [],
  rates: { 1: 16.61, 3: 28, 5: 35, 7: 49 },
  deposit: 50.01,
  sale: 398.69,
};
const products = [
  piece,
  { ...piece, id: 'b', name: 'Studs', category: 'earrings', members: [] },
];
const settings = { ...defaults };
const date = addDays(today(), 5);
const line = quote(products, 'a', true, 'rent', date, 1);
const checkout = {
  demo: true,
  requestId: randomUUID(),
  termsAccepted: true,
  items: [line],
  customer: 'Test user',
  contact: 'me@example.org',
};
const submit = (extra = {}, stock = products, orders = [], owner = null) =>
  prepareCheckout(
    { ...checkout, ...extra },
    { products: stock, settings, orders },
    owner,
  );

test('money in ore includes each selected piece and refundable deposit', () => {
  assert.deepEqual(orderAmounts([line]), {
    total: 13324,
    fees: 3322,
    deposit: 10002,
    currency: 'DKK',
  });
  assert.equal(quote(products, 'a', true, 'buy', date, 7).deposit, 0);
  for (const n of [-1, 1.111, Infinity, NaN, 1e8, '1', null])
    assert.throws(() => money(n));
});
test('rental dates and selected durations are enforced', () => {
  for (const days of [1, 3, 5, 7])
    assert.equal(
      submit({ items: [quote(products, 'b', false, 'rent', date, days)] }).order
        .items[0].days,
      days,
    );
  for (const invalid of [null, {}])
    assert.throws(() => submit({ items: [invalid] }));
  for (const invalid of [
    { days: 2 },
    { days: '1' },
    { date: '2080-02-30' },
    { date: '2020-01-01' },
    { date: '9999-02-01' },
    { date: '' },
    { set: 1 },
    { mode: 'buy', date },
    { mode: 'free' },
  ])
    assert.throws(() => submit({ items: [{ ...line, ...invalid }] }));
});
test('consent, contacts, environment and request identity are required', () => {
  for (const extra of [
    { termsAccepted: false },
    { termsAccepted: 'yes' },
    { requestId: undefined },
    { requestId: 'bad' },
    { customer: ' ' },
    { demo: false },
    { contact: 'abcdef' },
    { contact: '-------' },
    { items: [] },
    { items: Array(31).fill(line) },
  ])
    assert.throws(() => submit(extra));
});
test('tampered fees, overlapping sets and missing inventory fail closed', () => {
  for (const invalid of [
    { fee: 1 },
    { deposit: 0 },
    { ids: ['a'] },
    { id: 'unknown' },
  ])
    assert.throws(() => submit({ items: [{ ...line, ...invalid }] }));
  for (const mode of ['rent', 'buy'])
    assert.throws(() =>
      submit({
        items: [line, quote(products, 'b', false, mode, addDays(date, 1), 1)],
      }),
    );
  assert.throws(() => submit({}, [piece]));
  assert.throws(() => submit({}, [piece, { ...products[1], active: false }]));
  assert.equal(
    submit({
      items: [line, quote(products, 'b', false, 'rent', addDays(date, 2), 1)],
    }).order.items.length,
    2,
  );
});
test('unchanged checkout is replayable only by the same owner', () => {
  const { order } = submit({}, products, [], 'owner');
  assert(submit({}, [], [order], 'owner').replay);
  assert.throws(() => submit({}, products, [order], 'another'));
  assert.throws(() =>
    submit({ customer: 'Other' }, products, [order], 'owner'),
  );
  assert.throws(() =>
    submit({}, products, [{ ...order, status: 'cancelled' }], 'owner'),
  );
});
test('cart clears exactly once at its saved revision', () => {
  const data = { version: 2, cart: [line], wishlist: ['a'] };
  const request = { ...checkout, version: 2 };
  assert.throws(() =>
    checkoutCart(data, { ...request, items: [{ ...line, ids: ['a', 'c'] }] }),
  );
  const result = checkoutCart(data, request);
  assert.deepEqual(result, { version: 3, cart: [], wishlist: ['a'] });
  assert.throws(() => checkoutCart(result, request));
  assert.throws(() =>
    checkoutCart(data, { ...request, items: [{ ...line, fee: 0 }] }),
  );
});
test('category rename preserves ID, settings edits cannot discard categories', () => {
  const added = changeCategories(settings, products, {
    label: '  Hair   pins ',
  });
  const { id, label } = added.categories.at(-1);
  assert.equal(label, 'Hair pins');
  const stock = [{ ...piece, category: id, subcategory: 'Hair ornaments' }];
  const renamed = changeCategories(added, stock, {
    id,
    label: 'Hair jewellery',
  });
  assert.equal(
    shoppingGroups(stock, date, 1, renamed.categories).find((g) => g.id === id)
      .label,
    'Hair jewellery',
  );
  assert.deepEqual(
    validateSettingsPayload(defaults, renamed).categories,
    renamed.categories,
  );
  for (const invalid of [
    { label: 'hair JEWELLERY' },
    { label: '   ' },
    { label: 'View all' },
    { id, remove: true },
    { id: 'rings', remove: true },
    { label: 'X'.repeat(49) },
  ])
    assert.throws(() => changeCategories(renamed, stock, invalid));
  assert(
    !changeCategories(renamed, [], { id, remove: true }).categories.some(
      (c) => c.id === id,
    ),
  );
});
test('new products need a valid SKU, price tiers, category, gallery and unique set members', () => {
  const data = {
    ...piece,
    id: undefined,
    sku: 'ABC',
    bestseller: false,
    region: 'India',
    story: 'Handmade',
    weightGrams: 18,
    craft: 'Jadau',
    occasion: [],
    photos: ['/images/studio-1.webp'],
  };
  const stock = products.map((p) => ({ ...p, sku: p.id }));
  assert(validateProductPayload(data, stock).id);
  for (const invalid of [
    { category: 'unknown' },
    { sku: 'A' },
    { members: ['b', 'b'] },
    { members: ['missing'] },
    { photos: [] },
    { photos: ['javascript:void(0)'] },
    { sale: 0 },
    { rates: { 1: 20 } },
    { active: 'false' },
    { occasion: 'festival' },
  ])
    assert.throws(() => validateProductPayload({ ...data, ...invalid }, stock));
});
test('deposit delivered first waits for payment and rental return', () => {
  const { order } = submit();
  const event = {
    orderId: order.id,
    demo: true,
    type: 'deposit',
    paymentId: 'p',
    amount: 10002,
    eventId: 'd',
    currency: 'DKK',
  };
  assert(acceptNotification(order, event).queued);
  assert.throws(() =>
    updateOrder([order], 'status', { id: order.id, status: 'cancelled' }),
  );
  acceptNotification(order, {
    ...event,
    type: 'received',
    eventId: 'r',
    amount: 13324,
  });
  assert.equal(settlement(order).held, 10002);
  updateOrder([order], 'status', { id: order.id, status: 'completed' });
  assert.equal(settlement(order).held, 0);
  assert.equal(settlement(order).label, 'Deposit returned');
  assert.throws(() =>
    acceptNotification(order, {
      ...event,
      type: 'refund',
      eventId: 'f',
      amount: 13324,
    }),
  );
});
test('late receipt after cancellation exposes the refund due and protects the payment reference', () => {
  const { order } = submit();
  updateOrder([order], 'status', { id: order.id, status: 'cancelled' });
  const event = {
    orderId: order.id,
    demo: true,
    type: 'received',
    paymentId: 'p',
    amount: 13324,
    eventId: 'r',
    currency: 'DKK',
  };
  assert.throws(() => acceptNotification(order, event, null, 'other'));
  acceptNotification(order, event);
  assert.equal(settlement(order).action, 'refund');
  assert(acceptNotification(order, { ...event, eventId: 'another' }).duplicate);
  assert.equal(order.payments.length, 1);
});
