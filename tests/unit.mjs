import { handleAdmin } from '../server/admin-session.js';
import {
  catalogueUpdate,
  catalogueMigration,
  inventory,
  studioUpdates,
} from '../server/inventory.js';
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
import {
  quote,
  today,
  addDays,
  shoppingGroups,
  setPhoto,
  galleryPhotos,
} from '../src/data/catalog.js';
import { settlement, orderAmounts } from '../src/data/settlement.js';
import { acceptNotification } from '../server/webhook.js';
import { checkoutCart } from '../server/accounts.js';
import { pairingLayout } from '../src/components/pairingLayout.js';
import { suites } from '../src/components/pairings.js';
import bounds from '../src/components/bounds.json' with { type: 'json' };

test('scroll brings both earrings inward without clipping or crossing the necklace', () => {
  const size = ([x, y]) => ({ x, y });
  for (const { main, pair } of suites) {
    const necklace = size(bounds[main]);
    const ear = size(bounds[pair]);
    for (const [w, h] of [
      [320, 240],
      [945, 459],
      [410, 144],
    ]) {
      const at = (p) => pairingLayout(w, h, necklace, ear, p);
      let last = at(0);
      for (let step = 1; step <= 100; step++) {
        const frame = at(step / 100);
        const { spread, earScale, earY, necklaceScale, necklaceY } = frame;
        const halfEar = (ear.x * earScale) / 2;
        assert(spread <= last.spread && earScale >= last.earScale);
        assert(spread + halfEar <= w / 2);
        assert(Math.abs(earY) + (ear.y * earScale) / 2 <= h / 2);
        assert(necklaceY + (necklace.y * necklaceScale) / 2 <= h / 2);
        assert(spread - halfEar > (necklace.x * necklaceScale) / 2);
        last = frame;
      }
      assert.equal(last.necklaceScale, 0);
      assert(last.spread < w / 4);
      assert.deepEqual(at(0), at(-1));
    }
  }
});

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
    label: 'Bridal pins',
  });
  assert.equal(
    shoppingGroups(stock, date, 1, renamed.categories).find((g) => g.id === id)
      .label,
    'Bridal pins',
  );
  assert.deepEqual(
    validateSettingsPayload(defaults, renamed).categories,
    renamed.categories,
  );
  for (const invalid of [
    { label: 'bridal PINS' },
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
    { setCategory: 'missing' },
    { setCategory: 'black-beads' },
    { setPhotos: ['javascript:void(0)'] },
    { setPhotos: 'bad' },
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

test('December upgrade preserves edited products and does not repeat or publish unpriced stock in a live shop', () => {
  const old = [...inventory, { ...piece, id: 'admin-test', sku: 'CUSTOM' }];
  const custom = { id: 'cat-custom', label: 'Gift pieces' };
  const existing = { ...defaults, categories: [custom] };
  const upgrade = catalogueUpdate(existing, old, true);
  assert.equal(upgrade.added.length, 35);
  assert.deepEqual(upgrade.retired, []);
  assert(upgrade.updated.categories.includes(custom));
  assert(upgrade.updated.categories.some((c) => c.id === 'black-beads'));
  assert.equal(
    catalogueUpdate(upgrade.updated, [...old, ...upgrade.added], true).added
      .length,
    0,
  );
  assert(
    catalogueUpdate({ ...existing, demo: false }, old, true).added.every(
      (p) => !p.active,
    ),
  );
});
test('Black Beads are purchase only, including new admin uploads and crafted set requests', () => {
  const stock = catalogueUpdate(defaults, []).added.map((p) => ({
    ...p,
    bookedRanges: [],
  }));
  const beads = stock.filter((p) => p.category === 'black-beads');
  assert.equal(beads.length, 13);
  for (const p of beads) {
    assert.equal(quote(stock, p.id, false, 'rent', date, 1), null);
    const line = quote(stock, p.id, false, 'buy', '', 1);
    assert.equal(line.deposit, 0);
    assert.throws(
      () => submit({ items: [{ ...line, mode: 'rent', date }] }, stock),
      /purchase only/,
    );
    assert.equal(submit({ items: [line] }, stock).order.items[0].fee, p.sale);
  }
  const newItem = validateProductPayload(
    {
      ...beads[0],
      id: undefined,
      sku: 'BB-NEW',
      rates: undefined,
      deposit: undefined,
    },
    stock,
  );
  assert.equal(newItem.deposit, 0);
  assert.deepEqual(newItem.rates, {});
  assert.throws(() =>
    validateProductPayload({ ...stock[0], members: [beads[0].id] }, stock),
  );
  assert.throws(() =>
    validateProductPayload({ ...beads[0], members: [stock[0].id] }, stock),
  );
});
test('the bridal set reserves both necklaces and its belt together', () => {
  const stock = catalogueUpdate(defaults, []).added.map((p) => ({
    ...p,
    bookedRanges: [],
  }));
  const combo = quote(stock, 'ac-replica-choker', true, 'rent', date, 3);
  assert.deepEqual(combo.ids, [
    'ac-replica-choker',
    'ac-replica-long',
    'ac-cz-belt',
  ]);
  assert.throws(
    () =>
      submit(
        { items: [combo, quote(stock, 'ac-cz-belt', false, 'rent', date, 1)] },
        stock,
      ),
    /overlapping/,
  );
});

// Before the bridal update the individual piece and set shared one gallery.
function previousGallery(p) {
  if (!p.setPhotos) return p;
  const { setPhotos, setCategory, ...old } = p;
  assert.equal(setCategory, 'bridal');
  return { ...old, photos: [...p.photos, ...setPhotos.slice(2), setPhotos[0]] };
}

test('Existing bridal listings migrate once without overwriting custom photos, labels or rates', () => {
  const stock = catalogueUpdate(defaults, []).added;
  const choker = stock.find((p) => p.id === 'ac-replica-choker');
  const old = previousGallery(choker);
  const portrait = '/images/worn-231650310.webp';
  old.photos.push(portrait, '/media/new.webp');
  old.sale = 500;
  const settings = { categories: [{ id: 'bridal', label: 'Celebrations' }] };
  const { updated, changed, added } = catalogueMigration(settings, [old], 4);
  assert.equal(added.length, 0);
  assert.equal(updated.categories[0].label, 'Bridal Jewellery');
  assert.deepEqual(changed, [
    {
      ...choker,
      sale: 500,
      photos: [...choker.photos, '/media/new.webp'],
      setPhotos: [...choker.setPhotos, '/media/new.webp'],
    },
  ]);
  const edited = validateProductPayload(
    { ...changed[0], setPhotos: ['/media/personal.jpg'] },
    stock,
  );
  assert.deepEqual(galleryPhotos(edited, true), ['/media/personal.jpg']);
  assert.equal(setPhoto(edited), '/media/personal.jpg');
  assert.deepEqual(galleryPhotos(edited, false), changed[0].photos);
  const custom = { categories: [{ id: 'bridal', label: 'Weddings' }] };
  assert.deepEqual(catalogueMigration(custom, [edited], 4).updated, custom);
});

test('Bridal Jewellery opens the full set and preserves individual stock and availability', () => {
  const stock = catalogueUpdate(defaults, []).added.map((p) => ({
    ...p,
    bookedRanges: [],
  }));
  const collection = () =>
    shoppingGroups(stock, date, 3).find((g) => g.id === 'bridal');
  const group = collection();
  assert.equal(group.items.length, 6);
  assert(group.items.some((p) => p.id === 'ac-victorian'));
  const set = group.items[0];
  assert.equal(set.name, 'Emerald Fan Bridal Set');
  assert.equal(set.category, 'bridal');
  assert.equal(set.completeSet, true);
  assert.equal(set.rates[3], quote(stock, set.id, true, 'rent', date, 3).fee);
  assert.equal(stock.find((p) => p.id === set.id).category, 'chokers');
  const belt = stock.find((p) => p.id === 'ac-cz-belt');
  belt.bookedRanges.push({ sale: true });
  assert.equal(collection().items[0].setOpen, false);
  belt.active = false;
  assert.equal(collection().items.length, 5);
});

test('A checkout preference never marks an order paid', () => {
  for (const paymentPreference of ['PhonePe', 'PayPal', '']) {
    const { order } = submit({ paymentPreference });
    assert.equal(order.paymentPreference, paymentPreference);
    assert.deepEqual(order.payments, []);
    assert.equal(settlement(order).action, 'received');
  }
  assert.throws(() => submit({ paymentPreference: 'Other' }), /preference/);
});

test('Studio covers upgrade original galleries once and preserve admin changes', () => {
  const products = catalogueUpdate(defaults, [], true).added;
  const previous = products.map(previousGallery).map((p) => {
    const photos = p.photos.filter((url) => url.startsWith('/images/closet-'));
    return { ...p, photos, image: photos[0], sale: 211, active: false };
  });
  const upgraded = studioUpdates(previous);
  assert.equal(upgraded.length, 35);
  for (const [i, p] of upgraded.entries()) {
    assert.deepEqual(p, {
      ...products[i],
      sale: 211,
      active: false,
    });
    assert.equal(p.image, previous[i].image.replace('/closet-', '/studio-'));
    assert.deepEqual(
      previousGallery(p).photos.filter((u) => u.startsWith('/images/closet-')),
      previous[i].photos,
    );
  }
  assert.equal(
    setPhoto(upgraded.find((p) => p.members.length === 2)),
    '/images/studio-231650310.webp',
  );
  const p = previous[1];
  assert.deepEqual(
    studioUpdates([
      ...upgraded,
      { ...p, photos: [...p.photos, '/media/custom.webp'] },
      { ...previous[2], image: '/media/edited.webp' },
      { ...previous[3], sku: 'CUSTOM' },
    ]),
    [],
  );
});

test('Model photographs update only untouched studio galleries and follow the chosen bridal option', () => {
  const expected = catalogueUpdate(defaults, [], true).added;
  const old = expected.map(previousGallery).map((p) => ({
    ...p,
    sale: 111,
    active: false,
    photos: p.photos.filter((u) => !u.startsWith('/images/worn-')),
  }));
  const updated = studioUpdates(old, true);
  assert.equal(updated.length, 35);
  for (const [index, p] of updated.entries()) {
    assert.deepEqual(p, { ...expected[index], sale: 111, active: false });
    assert.equal(p.photos[1], p.image.replace('/studio-', '/worn-'));
  }
  const edited = {
    ...old[1],
    photos: [...old[1].photos, '/media/upload.webp'],
  };
  const removed = {
    ...old[2],
    photos: old[2].photos.slice(1),
    image: old[2].photos[1],
  };
  assert.deepEqual(studioUpdates([...updated, edited, removed], true), []);
  const choker = updated.find((p) => p.id === 'ac-replica-choker');
  for (const set of [false, true]) {
    const gallery = galleryPhotos(choker, set);
    assert.equal(gallery[0], set ? setPhoto(choker) : choker.image);
    assert.equal(
      gallery[1],
      set ? '/images/worn-230249527.webp' : '/images/worn-232235182.webp',
    );
    assert(!gallery.includes('/images/worn-231650310.webp'));
    assert.equal(
      gallery.filter((u) => u.startsWith('/images/worn-')).length,
      1,
    );
    assert.equal(
      gallery.filter((u) => u.startsWith('/images/closet-')).length,
      set ? 4 : 2,
    );
    assert.equal(gallery.length, new Set(gallery).size);
  }
});

test('Admin sessions expire, are bound to credentials and limit repeated failed logins', async () => {
  const records = new Map();
  const store = {
    readPrivate: (id) => records.get(id),
    changePrivate: (id, cb) => records.set(id, cb(records.get(id))),
    snapshot: () => ({ products: [] }),
  };
  const email = process.env.CLOSET_ADMIN_EMAIL || 'admin@aabharanacloset.com';
  const password = randomUUID();
  let cookie;
  const response = {
    setHeader: (key, value) => {
      if (key === 'Set-Cookie') cookie = value;
    },
  };
  const login = (secret) =>
    handleAdmin(
      {
        method: 'POST',
        body: { email, password: secret },
        headers: {
          'content-type': 'application/json',
          'x-forwarded-proto': 'https',
        },
      },
      response,
      '/api/admin/login',
      store,
      password,
    );
  await login(password);
  assert.match(cookie, /; Secure/);
  const request = { method: 'GET', headers: { cookie: cookie.split(';')[0] } };
  const check = (secret) =>
    handleAdmin(request, response, '/api/admin', store, secret);
  assert.equal(await check(password), null);
  await assert.rejects(check(randomUUID()), { status: 401 });
  const sessions = records.get('admin:sessions');
  assert(
    !JSON.stringify(sessions).includes(request.headers.cookie.split('=')[1]),
  );
  sessions[0].expires = Date.now() - 1;
  await assert.rejects(check(password), { status: 401 });
  for (let i = 0; i < 8; i++)
    await assert.rejects(login('wrong'), { status: 401 });
  await assert.rejects(login('wrong'), { status: 429 });
});
