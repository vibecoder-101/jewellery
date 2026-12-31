import { loginUI } from './admin-session.mjs';
import assert from 'node:assert/strict';
import { randomBytes, createHmac, randomUUID } from 'node:crypto';
import { join } from 'node:path';

export async function checkCustomers(base, key, browser, cookie) {
  const secret = randomBytes(32).toString('hex');
  process.env.CLOSET_WEBHOOK_TEST = secret;
  process.env.CLOSET_WEBHOOK_LIVE = randomBytes(32).toString('hex');
  const api = async (path, data, status = 200) => {
    const response = await fetch(base + '/api/' + path, {
      method: data ? 'POST' : 'GET',
      headers: {
        ...(path.startsWith('admin') ? { cookie } : {}),
        'content-type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    const result = await response.json();
    assert.equal(response.status, status, path + ' ' + (result.error || ''));
    return result;
  };
  await api('account/save', {}, 401);
  await api(
    'account/register',
    { email: 'bad email', password: randomUUID() },
    400,
  );
  await api(
    'account/register',
    { email: 'guest@example.org', password: 'short' },
    400,
  );
  const crossSite = await fetch(base + '/api/account/logout', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: 'https://other.example.org',
    },
    body: '{}',
  });
  assert.equal(crossSite.status, 403);
  const errors = [];
  const page = await browser.newPage({
    viewport: { width: 1440, height: 950 },
    reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(9000);
  page.on('pageerror', (e) => errors.push(e.message));
  async function screen(name) {
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      'Overflow on ' + name,
    );
    if (process.env.CLOSET_QA_SHOTS)
      await page.screenshot({
        path: join(process.env.CLOSET_QA_SHOTS, name + '.png'),
      });
  }
  await page.goto(base + '/admin');
  await loginUI(page, key);
  await page.click('button:has-text("Add product")');
  const editor = page.locator('dialog');
  await editor
    .getByRole('combobox', { name: 'Category', exact: true })
    .selectOption('black-beads');
  assert.equal(await editor.getByText('1 Day Rental').count(), 0);
  assert.equal(await editor.getByLabel('Refundable deposit').count(), 0);
  assert.equal(await editor.getByLabel('Selling price').count(), 1);
  page.once('dialog', (dialog) => dialog.dismiss());
  await page.keyboard.press('Escape');
  assert(await editor.isVisible());
  page.once('dialog', (dialog) => dialog.accept());
  await page.keyboard.press('Escape');
  await page.click('.adm-categories summary');
  await page.fill('.adm-categories input', 'Waist belts');
  const created = page.waitForResponse((r) =>
    r.url().endsWith('/admin/category'),
  );
  await page.click('button:has-text("Add category")');
  const { settings, products } = await (await created).json();
  const category = settings.categories.find(
    (c) => c.label === 'Waist belts',
  ).id;
  await page.selectOption('.adm-categories select', category);
  await page.fill('.adm-categories input', 'Bridal waist belts');
  await page.click('button:has-text("Rename category")');
  await page.waitForSelector(
    '.adm-categories option:has-text("Bridal waist belts")',
    { state: 'attached' },
  );
  await api('admin/category', { label: 'Bridal waist BELTS' }, 409);
  const draft = {
    ...products.find((p) => p.id === 'ac-kemp'),
    id: undefined,
    sku: 'TEST-BELT',
    name: 'Temple waist belt',
    category,
    subcategory: 'Waist belt',
    members: [],
    active: true,
    bestseller: false,
  };
  const product = (await api('admin/product', draft)).products.find(
    (p) => p.sku === draft.sku,
  );
  await api('admin/category', { id: category, remove: true }, 409);
  await api('admin/product', { ...product, category: 'not-a-category' }, 400);
  await api('admin/product', { ...product, sale: -1 }, 400);
  await page.goto(base + '/catalogue?collection=black-beads');
  await page.waitForSelector('.products article');
  assert.equal(await page.locator('.products .modes button').count(), 13);
  assert.equal(
    await page
      .locator('.products button:has-text("Rent"),.period-choice,.mast .date')
      .count(),
    0,
  );
  await page.click('.products .product');
  await page.waitForSelector('.purchase-price');
  assert.equal(await page.locator('.order-options,.rental-fields').count(), 0);
  await page.click('button:has-text("Add to cart")');
  await page.waitForSelector('.bag-item:has-text("Direct purchase")');
  await page.click('button[aria-label="Remove item"]');
  await page.keyboard.press('Escape');
  await page.click('.mast-home');
  await page.waitForSelector('.campaign');
  const logo = await page.locator('.mast .brand-home').boundingBox();
  assert(logo.x < 144);
  await page.goto(base + '/#terms');
  await page.click('#terms summary >> nth=0');
  await page.waitForSelector('#terms details[open] p');
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await screen('terms-footer');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await screen('footer-mobile');
  await page.setViewportSize({ width: 1440, height: 950 });
  await page.click('footer a[href="/account"]');
  await page.waitForSelector('.account-entry');
  await screen('sign-in');
  const person = {
    name: 'Meera Rao',
    email: 'meera@example.org',
    password: randomUUID(),
  };
  await page.click('button:has-text("New here")');
  for (const [k, v] of Object.entries(person))
    await page.fill('.client-form [name=' + k + ']', v);
  await page.click('.client-form .action');
  await page.waitForSelector('.client-welcome');
  const session = async () =>
    (await page.request.get(base + '/api/account')).json();
  const first = await session();
  await api('account/register', person, 409);
  assert.equal(
    (
      await page.request.post(base + '/api/account/profile', {
        data: { accountId: first.user.id, name: person.name, phone: 'n/a' },
      })
    ).status(),
    400,
  );
  assert(first.user.id);
  assert(!first.user.hash && !first.user.salt);
  assert(
    (await page.context().cookies()).some(
      (c) => c.name === 'closet_session' && c.httpOnly,
    ),
  );
  await page.click('button:has-text("My details")');
  await page.fill('[name=phone]', '+45 12345678');
  await page.click('button:has-text("Save details")');
  await page.waitForSelector('.client-body [role=status]');
  await page.click('button:has-text("My pieces")');
  await page.click('.client-body a[href="/catalogue"]');
  await page.selectOption('[aria-label="Browse jewellery"]', {
    label: 'Bridal waist belts',
  });
  await page.waitForSelector('.products article:has-text("Temple waist belt")');
  assert.equal(await page.locator('.products article').count(), 1);
  await page.click('.products button:has-text("Buy")');
  await page.click('.piece-page .wishlist-toggle');
  await page.click('button:has-text("Add to cart")');
  await page.click('.bag-panel a[href="/cart"]');
  await page.waitForSelector('.cart-page .action:enabled');
  await page.reload();
  await page.waitForSelector('.cart-page .bag-item');
  assert.equal(await page.inputValue('input[name=contact]'), '+45 12345678');
  await screen('full-cart');
  const saved = await session();
  assert.deepEqual(saved.wishlist, [product.id]);
  assert.equal(saved.cart.length, 1);
  const payload = {
    demo: true,
    termsAccepted: true,
    accountId: first.user.id,
    version: 0,
    items: saved.cart,
    wishlist: [],
  };
  const post = async (path, data) =>
    page.request.post(base + '/api/' + path, { data });
  assert.equal((await post('account/save', payload)).status(), 409);
  assert.equal(
    (
      await post('account/profile', {
        ...payload,
        accountId: randomUUID(),
        name: 'Another',
      })
    ).status(),
    409,
  );
  await api(
    'orders',
    { ...payload, customer: person.name, contact: person.email },
    409,
  );
  const changed = { ...product, sale: product.sale + 10 };
  await api('admin/product', changed);
  const checkout = {
    ...payload,
    version: saved.version,
    customer: person.name,
    contact: person.email,
    requestId: randomUUID(),
  };
  assert.equal((await post('orders', checkout)).status(), 409);
  await page.reload();
  await page.waitForSelector('.bag-item [role=alert]');
  assert(await page.isDisabled('.cart-page .action'));
  await api('admin/product', product);
  await page.goto(base + '/account');
  await page.waitForSelector('.client-saved a');
  await screen('profile');
  await page.setViewportSize({ width: 320, height: 720 });
  await screen('profile-mobile');
  await page.click('button:has-text("Sign out")');
  await page.waitForSelector('.account-entry');
  assert.equal((await session()).user, null);
  const other = await post('account/register', {
    ...person,
    email: 'other@example.org',
  });
  const second = await other.json();
  assert.equal(
    second.cart.length + second.orders.length + second.wishlist.length,
    0,
  );
  assert.equal((await post('orders', checkout)).status(), 409);
  await post('account/logout', {});
  assert.equal(
    (
      await post('account/login', { ...person, password: randomUUID() })
    ).status(),
    401,
  );
  await page.fill('input[name=email]', person.email);
  await page.fill('input[name=password]', person.password);
  await page.click('.client-form .action');
  await page.click('.client-welcome a');
  await page.waitForSelector('.cart-page .bag-item');
  await screen('mobile-cart');
  await page.selectOption('select[name=paymentPreference]', 'PhonePe');
  await page.check('.cart-page input[type=checkbox]');
  const sent = page.waitForRequest((r) => r.url().endsWith('/api/orders'));
  await page.click('button:has-text("Place test order")');
  await page.waitForSelector('h2:has-text("Order received")');
  const after = await session();
  assert.equal(after.cart.length, 0);
  assert.equal(after.orders.length, 1);
  const order = after.orders[0];
  assert.equal(
    (await api('admin')).orders.find((o) => o.id === order.id)
      .paymentPreference,
    'PhonePe',
  );
  assert.equal(
    (await (await post('orders', (await sent).postDataJSON())).json()).id,
    order.id,
  );
  assert.equal(order.total, Math.round(product.sale * 100));
  await api('admin/fulfillment', {
    id: order.id,
    stage: 'shipped',
    tracking: 'AC-456',
    note: 'Staff eyes only',
  });
  const shipped = await session();
  assert.deepEqual(shipped.orders[0].fulfillment, {
    stage: 'shipped',
    tracking: 'AC-456',
  });
  assert(!JSON.stringify(shipped).includes('Staff eyes only'));
  await api('admin/product', { ...changed, active: false });
  const payment = {
    eventId: 'evt-received',
    paymentId: 'p-1',
    orderId: order.id,
    type: 'received',
    amount: order.total,
    currency: 'DKK',
    demo: true,
  };
  const webhook = async (
    overrides = {},
    status = 200,
    sign = secret,
    offset = 0,
  ) => {
    const body = JSON.stringify({ ...payment, ...overrides });
    const time = String(Math.floor(Date.now() / 1000) + offset);
    const signature = createHmac('sha256', sign)
      .update(time + '.' + body)
      .digest('hex');
    const response = await fetch(base + '/api/payments/webhook', {
      method: 'POST',
      body,
      headers: {
        'content-type': 'application/json',
        'x-closet-time': time,
        'x-closet-signature': signature,
      },
    });
    const result = await response.json();
    assert.equal(response.status, status, result.error);
    return result;
  };
  await webhook({}, 401, 'invalid');
  await webhook({ amount: 0 }, 400);
  await webhook({ type: 'partial' }, 400);
  await webhook({ type: 'deposit' }, 409);
  await webhook({}, 401, secret, -400);
  await webhook({ demo: false }, 401);
  await webhook({ amount: payment.amount + 1 }, 409);
  await webhook({ currency: 'USD' }, 400);
  await webhook({ orderId: randomUUID() }, 409);
  assert((await webhook({ type: 'refund', eventId: 'evt-refund' })).queued);
  const replies = await Promise.all([webhook(), webhook(), webhook()]);
  assert.equal(replies.filter((x) => x.duplicate).length, 2);
  await webhook({ paymentId: 'conflict' }, 409);
  await webhook({ paymentId: 'conflict', eventId: 'evt-other' }, 409);
  await api(
    'admin/payment',
    { id: order.id, type: 'received', amount: order.total, currency: 'DKK' },
    409,
  );
  await api('admin/status', { id: order.id, status: 'completed' }, 409);
  const final = (
    await api('admin/status', { id: order.id, status: 'cancelled' })
  ).orders.find((o) => o.id === order.id);
  assert.deepEqual(
    final.payments.map((e) => e.type),
    ['received', 'refund'],
  );
  assert.equal(final.pendingEvents.length, 0);
  assert((await webhook()).duplicate);
  await page.goto(base + '/account');
  await page.click('button:has-text("Orders & rentals")');
  await page.click('.order-history summary');
  await page.waitForSelector('.order-history p:has-text("Refunded")');
  await screen('history');
  await post('account/logout', {});
  const isolated = await post('account/login', {
    ...person,
    email: 'other@example.org',
  });
  assert.deepEqual((await isolated.json()).orders, []);
  assert(!JSON.stringify(await api('shop')).includes(person.email));
  await post('account/logout', {});
  await page.goto(base + '/product/ac-mint');
  await page.waitForSelector('.piece-page .action:enabled');
  await page.click('.piece-page .wishlist-toggle');
  await page.click('button:has-text("Add to cart")');
  await page.keyboard.press('Escape');
  await page.click('header a[href="/account"]');
  await page.check('[name=importGuest]');
  await page.fill('input[name=email]', 'other@example.org');
  await page.fill('input[name=password]', person.password);
  await page.click('.client-form .action');
  await page.waitForSelector('.client-saved a');
  const merged = await session();
  assert.equal(merged.cart[0].id, 'ac-mint');
  assert.deepEqual(merged.wishlist, ['ac-mint']);
  await page.click('.client-welcome a');
  await page.click('button[aria-label="Remove item"]');
  await page.waitForSelector('.cart-empty');
  await page.waitForFunction(
    async () => (await (await fetch('/api/account')).json()).cart.length === 0,
  );
  await page.reload();
  await page.waitForSelector('.cart-empty');
  assert.deepEqual(errors, []);
  await page.close();
  console.log(
    'Dynamic categories, account isolation, checkout, price changes and signed payment events passed',
  );
}
