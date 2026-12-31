import assert from 'node:assert/strict';
import { randomUUID, createHmac } from 'node:crypto';
import { addDays, today, quote } from '../src/data/catalog.js';
import { settlement } from '../src/data/settlement.js';

// Run last, on a disposable store. Publishing USD intentionally changes every price.
export async function checkOperations(api, base, key, browser) {
  const request = async (route, data, status = 200) => {
    const result = await api(route, data, route.startsWith('admin'));
    const json = await result.json();
    assert.equal(result.status, status, route + ' ' + (json.error || ''));
    return json;
  };
  const admin = (action, body, status) =>
    request('admin/' + action, body, status);
  const { products, settings } = await request('admin');
  const start = addDays(today(settings.timeZone), 480);
  const parent = products.find(
    (p) =>
      p.active &&
      p.members.length &&
      quote(products, p.id, true, 'rent', start, 3)?.open,
  );
  const set = quote(products, parent.id, true, 'rent', start, 3);
  const piece = products.find((p) => p.id === parent.members[0]);
  const find = (s) => s.products.find((p) => p.id === piece.id);
  const ids = [piece.id, parent.id];
  await admin(
    'bulk',
    { ids: [piece.id, 'missing'], field: 'active', value: false },
    409,
  );
  assert(find(await request('shop')));
  await admin('bulk', { ids, field: 'active', value: false });
  assert(!find(await request('shop')));
  await admin('bulk', { ids, field: 'active', value: true });
  const hold = {
    id: piece.id,
    demo: true,
    start,
    end: addDays(start, 2),
    reason: 'Private workshop fitting',
  };
  assert.equal((await api('admin/hold', hold)).status, 401);
  await admin('hold', { ...hold, start: '2030-02-30' }, 400);
  const held = find(await admin('hold', hold)).holds[0];
  await admin('hold', hold, 409);
  const publicView = await request('shop');
  assert(!JSON.stringify(publicView).includes(hold.reason));
  assert(!('holds' in find(publicView)));
  assert(!quote(publicView.products, parent.id, true, 'rent', start, 3).open);
  const checkout = (item, preference = 'PayPal', status = 200) =>
    request(
      'orders',
      {
        items: [item],
        demo: true,
        customer: 'Operations test',
        contact: 'operations@example.org',
        paymentPreference: preference,
        termsAccepted: true,
        requestId: randomUUID(),
      },
      status,
    );
  await checkout(set, 'PayPal', 409);
  await admin('product', {
    ...piece,
    holds: [],
    weightGrams: piece.weightGrams || 0,
  });
  assert.equal(find(await request('admin')).holds[0].id, held.id);
  const prefs = {
    ...settings,
    timeZone: 'America/Chicago',
    paymentMethods: ['PayPal'],
  };
  const live = await admin('settings', {
    ...prefs,
    whatsapp: '12025550100',
    demo: false,
  });
  assert.deepEqual(find(live).holds, []);
  await admin('release', { id: piece.id, demo: false, holdId: held.id }, 409);
  await admin('settings', prefs);
  await admin('release', { id: piece.id, demo: true, holdId: held.id });
  await checkout(set, 'PhonePe', 400);
  const receipt = await checkout(set);
  await admin('hold', hold, 409);
  const orderOf = (s) => s.orders.find((o) => o.id === receipt.id);
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  page.setDefaultTimeout(8000);
  try {
    await page.goto(base + '/admin');
    await page.fill('input[type=password]', key);
    await page.click('button:has-text("Sign in")');
    await page.click('.ops-stats button:has-text("Pending orders")');
    await page.fill('[aria-label="Search orders"]', receipt.id);
    await page.click('.ops-delivery summary');
    await page.selectOption('.ops-delivery select', 'shipped');
    await page.fill('input[name=tracking]', 'QA-024');
    await page.fill('input[name=note]', 'Private pickup detail');
    await page.click('button:has-text("Save delivery")');
    await page.waitForSelector('.ops-delivery summary:has-text("QA-024")');
    const navigate = async (name) => {
      await page.click('[aria-label="Open menu"]');
      await page
        .locator('.adm-nav-item')
        .filter({ hasText: name })
        .first()
        .click();
    };
    await navigate('Customers');
    await page.click('.ops-customer:has-text("Operations test")');
    assert.equal(await page.locator('.adm-order').count(), 1);
    const updated = orderOf(await request('admin'));
    assert.equal(updated.fulfillment.note, 'Private pickup detail');
    await navigate('Availability');
    await page.fill('[aria-label="Search stock"]', piece.sku);
    await page.locator('[data-kind="Free"]').first().click();
    await page.fill('[name=reason]', 'Studio cleaning');
    await page.click('button:has-text("Block dates")');
    await page.click('button:has-text("Release hold")');
    await page.waitForSelector('button:has-text("Block dates")');
    await navigate('Pricing');
    await page.fill('[aria-label="Search prices"]', piece.sku);
    const inputs = page
      .locator('.ops-prices tbody tr')
      .first()
      .locator('input');
    for (const [i, v] of [10, 20, 30, 40, 25, 85.95].entries())
      await inputs.nth(i).fill(String(v));
    await page.click('button:has-text("Save USD draft")');
    await page.waitForSelector('.adm-toast.is-ok');
    assert.equal(find(await request('admin')).usdDraft.sale, 85.95);
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
  await admin('publish-usd', { confirm: 'USD' }, 409);
  const before = await request('shop');
  assert.equal(find(before).sale, piece.sale);
  assert(!JSON.stringify(before).includes('usdDraft'));
  const rows = products.map(({ id, sku }) => ({
    id,
    sku,
    rates: { 1: 10, 3: 20, 5: 30, 7: 40 },
    deposit: 25,
    sale: 85.95,
  }));
  await admin('prices', { currency: 'DKK', rows });
  await admin('publish-usd', { confirm: 'USD' });
  const after = await request('shop');
  assert.equal(after.settings.currency, 'USD');
  assert(after.products.every((p) => p.sale === 85.95 && p.currency === 'USD'));
  assert(!JSON.stringify(after).includes('Private pickup detail'));
  await admin('prices', { currency: 'DKK', rows }, 409);
  await admin('product', piece, 409);
  const old = settlement(orderOf(await request('admin')));
  assert.equal(old.currency, 'DKK');
  const paid = await admin('payment', {
    id: receipt.id,
    amount: receipt.total,
    currency: 'DKK',
    channel: 'PayPal',
    type: 'received',
    reference: 'OLD-245',
  });
  assert.equal(orderOf(paid).payments[0].reference, 'OLD-245');
  const line = quote(
    after.products,
    piece.id,
    false,
    'rent',
    addDays(start, 10),
    3,
  );
  await checkout({ ...line, currency: 'DKK' }, 'PayPal', 409);
  const usd = await checkout(line);
  assert.equal(usd.currency, 'USD');
  assert.equal(usd.total, 4500);
  const body = JSON.stringify({
    eventId: randomUUID(),
    paymentId: randomUUID(),
    orderId: usd.id,
    type: 'received',
    amount: usd.total,
    currency: 'USD',
    demo: true,
  });
  const stamp = String(Math.floor(Date.now() / 1000));
  const signature = createHmac('sha256', process.env.CLOSET_WEBHOOK_TEST)
    .update(stamp + '.' + body)
    .digest('hex');
  const response = await fetch(base + '/api/payments/webhook', {
    method: 'POST',
    body,
    headers: {
      'content-type': 'application/json',
      'x-closet-time': stamp,
      'x-closet-signature': signature,
    },
  });
  assert.equal(response.status, 200);
  assert(
    settlement((await request('admin')).orders.find((o) => o.id === usd.id))
      .paid,
  );
  console.log(
    'Bulk editing, holds, customer navigation, delivery, payments and USD publication passed',
  );
}
