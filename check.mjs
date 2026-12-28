import { checkPayments } from './tests/payments.mjs';
import { preview } from 'vite';
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { quote, today, addDays } from './src/data/catalog.js';
const dir = fs.mkdtempSync(join(tmpdir(), 'closet-qa-'));
delete process.env.CLOSET_ADMIN_KEY;
process.env.CLOSET_DATA = dir;
const server = await preview({
  preview: { port: 4192, host: '127.0.0.1', strictPort: true },
});
const base = 'http://127.0.0.1:4192';
const key = fs.readFileSync(join(dir, 'admin-key.txt'), 'utf8');
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
});
let errors = [];
try {
  const api = async (path, body, admin = false) =>
    fetch(base + '/api/' + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        'content-type': 'application/json',
        ...(admin ? { authorization: 'Bearer ' + key } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  const { products } = await (await api('shop')).json();
  assert.equal((await api('admin')).status, 401);
  assert.equal(products.length, 15);
  const media = new Set(products.flatMap((p) => p.photos));
  assert.equal(
    [...media].filter((path) => path.startsWith('/images/detail-')).length,
    34,
  );
  assert.equal(
    [...media].filter((path) => path.startsWith('/images/studio-')).length,
    20,
  );
  for (const url of media) assert(fs.existsSync('dist' + url), url);
  assert.equal(
    [...media].filter((url) => url.startsWith('/images/worn-')).length,
    5,
  );
  assert(!fs.existsSync('dist/Images_from_client'));
  assert.equal(products.filter((p) => p.model).length, 3);
  assert(products.every((p) => p.image.startsWith('/images/studio-')));
  const catalogue = await b.newPage({ viewport: { width: 390, height: 844 } });
  await catalogue.goto(base + '/catalogue?collection=combos');
  await catalogue.waitForSelector('.products article');
  assert.equal(await catalogue.locator('.products article').count(), 6);
  await catalogue
    .locator('.products article')
    .first()
    .getByText('Rent', { exact: false })
    .click();
  await catalogue.waitForSelector('.piece-page');
  assert.equal(
    await catalogue
      .locator('.piece-options button[aria-pressed=true]')
      .innerText(),
    'Complete set',
  );
  assert.equal(await catalogue.locator('.set-items img').count(), 2);
  assert.equal(
    await catalogue.getAttribute('.photo-zoom img', 'src'),
    '/images/studio-24.webp',
  );
  await catalogue.goBack();
  await catalogue
    .locator('.category-nav')
    .getByRole('button', { name: 'Pearl Nakshi', exact: true })
    .click();
  assert.equal(await catalogue.locator('.products article').count(), 2);
  await catalogue.reload();
  await catalogue.waitForSelector('.products article');
  assert.equal(await catalogue.locator('.products article').count(), 2);
  await catalogue.close();
  const date = addDays(today(), 30);
  const item = quote(products, 'ac-pearl-long', true, 'rent', date, 1);
  const order = (items) =>
    api('orders', {
      demo: true,
      customer: 'QA',
      contact: 'test@example.org',
      items,
    });
  const res = await Promise.all([order([item]), order([item])]);
  assert.deepEqual(res.map((r) => r.status).sort(), [200, 409]);
  const ref = await res.find((r) => r.ok).json();
  for (const mode of ['rent', 'buy'])
    assert.equal(
      (await order([quote(products, 'ac-pearl-short', false, mode, date, 1)]))
        .status,
      409,
    );
  assert.equal(
    (
      await order([
        quote(products, 'ac-pearl-short', false, 'rent', addDays(date, 1), 1),
      ])
    ).status,
    409,
  );
  assert.equal(
    (await api('admin/status', { id: ref.id, status: 'cancelled' }, true))
      .status,
    200,
  );
  assert.equal((await order([item, item])).status, 409);
  assert.equal((await order([{ ...item, fee: 1 }])).status, 409);
  assert.equal((await order([item])).status, 200);
  assert.equal(
    (await (await api('shop')).text()).includes('test@example.org'),
    false,
  );
  assert(
    (await (await fetch(base + '/sitemap.xml')).text()).includes(
      '/product/ac-mint',
    ),
  );
  const { settings } = await (await api('shop')).json();
  const switchMode = async (demo) =>
    assert.equal(
      (
        await api(
          'admin/settings',
          { ...settings, whatsapp: '4512345678', demo },
          true,
        )
      ).status,
      200,
    );
  await switchMode(false);
  assert.equal(
    (await (await api('admin', null, true)).json()).orders.length,
    0,
  );
  assert.equal((await order([item])).status, 409);
  assert(
    (await (await fetch(base + '/product/ac-pearl-long')).text()).includes(
      'application/ld+json',
    ),
  );
  assert.equal(
    (
      await api('orders', {
        customer: 'QA',
        contact: 'test@example.org',
        demo: false,
        items: [item],
      })
    ).status,
    200,
  );
  await switchMode(true);
  await checkPayments(api);
  console.log('API passed');
  async function page(width, height) {
    const p = await b.newPage({
      viewport: { width, height },
      deviceScaleFactor: width > 600 ? 0.65 : 1,
    });
    p.on('pageerror', (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.on('console', (m) => {
      if (m.type() === 'error') console.log(m.text().slice(0, 160));
    });
    p.setDefaultTimeout(20000);
    return p;
  }
  const a = await page(1280, 800);
  await a.goto(base + '/admin');
  await a.fill('input[type=password]', key);
  await a.click('button:has-text("Sign in")');
  await a.waitForSelector('.suggest');
  await a.click('button:has-text("Add product")');
  await a.locator('dialog').getByLabel('Product name').fill('Test jewels');
  await a.locator('dialog').getByLabel('SKU').fill('QA-1');
  await a.setInputFiles('input[type=file]', [
    'public/images/studio-1.webp',
    'public/images/studio-6.webp',
    'public/images/studio-16.webp',
  ]);
  await a.waitForSelector('.photo-list img >> nth=2');
  await a.click('button[aria-label="Remove photo 3"]');
  await a.click('button:has-text("Make cover")');
  const cover = await a.getAttribute('.photo-list img', 'src');
  for (const [name, value] of Object.entries({
    Subcategory: 'QA',
    Craft: 'Polki',
    Description: 'Jewellery',
    '1 Day Rental': '110',
    '3 days': '150',
    '5 days': '180',
    '7 days': '210',
    'Selling price': '620',
    'Refundable deposit': '100',
  }))
    await a.locator('dialog').getByLabel(name, { exact: true }).fill(value);
  await a.click('button:has-text("Save changes")');
  await a.waitForSelector('button:has-text("Test jewels")');
  await a.reload();
  await a.fill('input[type=password]', key);
  await a.click('button:has-text("Sign in")');
  await a.waitForSelector('button:has-text("Test jewels")');
  console.log('Admin upload and save passed');
  await a.click('button:has-text("Shop details")');
  await a.locator('dialog input[type=tel]').fill('+45 12345678');
  await a.click('button:has-text("Save changes")');
  await a.waitForSelector('dialog', { state: 'hidden' });
  await a.close();
  for (const [w, h] of [
    [390, 844],
    [1440, 900],
    [768, 1024],
    [320, 700],
  ]) {
    const p = await page(w, h);
    const shot = async () => {
      await p.waitForTimeout(540);
      assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
    };
    await p.goto(base);
    await p.waitForSelector('.campaign');
    await p.waitForSelector('.house-intro.ready');
    assert.equal(
      await p.getAttribute('.intro-logo', 'src'),
      '/brand/aabharana-seal.png',
    );
    if (w === 390) await p.waitForSelector('.house-intro.depart');
    else await p.keyboard.press('Escape');
    await p.waitForSelector('.house-intro', { state: 'hidden' });
    assert.equal(await p.locator('.mast .brand-home img').isVisible(), true);
    await p.waitForTimeout(950);
    await shot('home');
    assert(!/DKK/.test(await p.locator('main').innerText()));
    assert(
      await p
        .locator('.edit-rail img')
        .evaluateAll(
          (images) =>
            images.length > 0 &&
            images.every(
              (img) => getComputedStyle(img).objectFit === 'contain',
            ),
        ),
    );
    assert.equal(await p.locator('.arrival-rail a').count(), 3);
    assert.equal(
      await p.getAttribute('.feature-detail', 'href'),
      '/product/ac-nakshi',
    );
    assert.equal(
      await p.getAttribute('.feature-portrait img', 'src'),
      '/images/worn-36.webp',
    );
    if (w === 390) {
      await p.click('[aria-label="Next arrival"]');
      await p.waitForFunction(
        () => document.querySelector('.arrival-rail').scrollLeft > 100,
      );
      await p.click('[aria-label="Next featured piece"]');
      assert.equal(
        await p.getAttribute('.feature-portrait', 'href'),
        '/product/ac-antique',
      );
      await p.click('.feature-detail');
      await p.waitForSelector('.photo-strip');
      await p.click('[aria-label="Show photo 2"]');
      assert.equal(
        await p.getAttribute('.photo-zoom img', 'src'),
        '/images/worn-10.webp',
      );
      await p.goBack();
      await p.waitForSelector('.campaign');
    }
    await p.click('.gold-button');
    await p.waitForTimeout(1400);
    await shot('catalog');
    await p.selectOption('select[aria-label="All subcategories"]', 'QA');
    assert.equal(await p.locator('.products article').count(), 1);
    await p.click('.products button:has-text("Buy")');
    await p.waitForSelector('.wa');
    assert(new URL(p.url()).pathname.startsWith('/product/'));
    assert.equal(await p.locator('main h1').innerText(), 'Test jewels');
    assert.equal(await p.locator('.campaign,dialog[open]').count(), 0);
    assert.equal(await p.getAttribute('.photo-zoom img', 'src'), cover);
    assert.equal(await p.locator('.photo-strip button').count(), 2);
    await p.click('[aria-label="Show photo 2"]');
    assert.notEqual(await p.getAttribute('.photo-zoom img', 'src'), cover);
    await p.click('.photo-zoom');
    await p.waitForSelector('.photo-preview');
    assert(
      (await p.locator('.photo-preview .photo-frame').boundingBox()).height >
        h * 0.7,
    );
    await p.keyboard.press('ArrowLeft');
    assert.equal(
      await p.getAttribute('.photo-preview .photo-zoom img', 'src'),
      cover,
    );
    await p.keyboard.press('Escape');
    await p.waitForSelector('.photo-preview', { state: 'hidden' });
    const frame = p.locator('.photo-zoom');
    for (const [event, x] of [
      ['pointerdown', 200],
      ['pointerup', 80],
    ])
      await frame.dispatchEvent(event, {
        clientX: x,
        clientY: 100,
        pointerType: 'touch',
      });
    assert.notEqual(await p.getAttribute('.photo-zoom img', 'src'), cover);
    await p.click('[aria-label="Previous photo"]');
    assert.equal(await p.getAttribute('.photo-zoom img', 'src'), cover);
    assert((await p.getAttribute('.wa', 'href')).includes('4512345678'));
    assert((await p.getAttribute('.wa', 'href')).includes('QA-1'));
    await p.goBack();
    await p.click('.under:has-text("Reset")');
    await p.locator('.products button:has-text("Rent")').first().click();
    await p.click('button:has-text("Complete set")');
    await p.fill(
      '#inspector-event-date',
      addDays(today(), [390, 1440, 768, 320].indexOf(w) * 4 + 1),
    );
    await p.waitForSelector('.photo-zoom img');
    assert.equal(await p.locator('.piece-page canvas').count(), 0);
    await shot('detail');
    if (w === 1440) {
      const photo = p.locator('.piece-page .photo-zoom img');
      const before = await photo.boundingBox();
      await p.hover('.piece-page .photo-zoom');
      await p.mouse.wheel(0, 220);
      await p.waitForFunction(() => window.scrollY > 0);
      await p.waitForTimeout(550);
      assert.equal(
        await photo.evaluate((img) => getComputedStyle(img).transform),
        'none',
      );
      assert.equal((await photo.boundingBox()).height, before.height);
      assert.equal(await p.locator('.photo-preview').count(), 0);
    }
    await p.click('button:has-text("Add rental to bag")');
    await shot('bag');
    if (w === 390) {
      await p.fill('input[name=customer]', 'Sample customer');
      await p.fill('input[name=contact]', 'shop@example.org');
      await p.check('input[type=checkbox]:visible >> nth=-1');
      await p.click('button:has-text("Place test order")');
      await p.waitForSelector('h2:has-text("Order received")');
    }
    await p.keyboard.press('Escape');
    await p.goBack();
    if (w === 390) {
      await p.selectOption('select[aria-label="All subcategories"]', 'QA');
      await p.click('.products button:has-text("Buy")');
      await p.click('button:has-text("Add purchase to bag")');
      assert.equal(
        await p.locator('.bag-item').getByText('Direct purchase').count(),
        1,
      );
      await p.fill('input[name=customer]', 'Sale test');
      await p.fill('input[name=contact]', 'shop@example.org');
      await p.check('.bag-panel input[type=checkbox]');
      await p.click('button:has-text("Place test order")');
      await p.waitForSelector('h2:has-text("Order received")');
      await p.keyboard.press('Escape');
    }
    if (w === 1440) {
      await p.goto(base);
      await p.click('.experience');
      await p.waitForSelector('.suite canvas');
      await p.locator('.suite-rail button').nth(2).click();
      await p.waitForSelector('.suite-2');
      await p.click('.pair-links button');
      await p.waitForURL('**/product/ac-matt');
      assert.equal(await p.locator('.piece-page canvas').count(), 0);
    }
    await p.goto(base + '/product/ac-pearl-long');
    await p.waitForSelector('.piece-page');
    assert((await p.title()).includes('Pearl Nakshi'));
    if (w === 1440) {
      await p.click('[aria-label="Next piece"]');
      await p.waitForURL('**/product/ac-pearl-short');
      await p.click('.piece-matches a');
      await p.waitForURL('**/product/ac-pearl-long');
      await p.click('.piece-nav a[href="/catalogue"]');
      await p.waitForSelector('#catalog');
      assert.equal(await p.locator('.house-intro').count(), 0);
      await p.reload();
      await p.waitForSelector('#catalog');
      assert.equal(await p.locator('.house-intro').count(), 0);
    }
    console.log('Customer flows passed', w);
    await p.close();
  }
  const admin = await page(1280, 800);
  await admin.goto(base + '/admin');
  await admin.fill('input[type=password]', key);
  await admin.click('button:has-text("Sign in")');
  await admin.click('button:has-text("Bookings & sales")');
  await admin.fill('input[aria-label="Search orders"]', 'Sample customer');
  await admin.waitForSelector('.adm-order:has-text("Sample customer")');
  assert.equal(await admin.locator('.adm-order').count(), 1);
  admin.on('dialog', (dialog) => dialog.accept());
  await admin.getByRole('button', { name: 'Confirm', exact: true }).click();
  await admin.waitForSelector('.adm-order .is-confirmed');
  await admin.click('button:has-text("Record payment")');
  await admin.waitForSelector('.adm-payment strong:has-text("Paid")');
  await admin.getByRole('button', { name: 'Complete', exact: true }).click();
  await admin.waitForSelector('button:has-text("Record deposit return")');
  await admin.selectOption('[aria-label="Payment filter"]', 'refund');
  await admin.click('button:has-text("Record deposit return")');
  await admin.waitForSelector('.adm-empty');
  await admin.selectOption('[aria-label="Payment filter"]', 'all');
  await admin.waitForSelector(
    '.adm-payment strong:has-text("Deposit returned")',
  );
  await admin.click('.adm-payment summary');
  assert.equal(await admin.locator('.adm-payment time').count(), 2);
  await admin.close();
  console.log(
    'Admin rental, confirmation, receipt, return and deposit history passed',
  );
  assert.deepEqual(errors, []);
} finally {
  await b.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
  fs.rmSync(dir, { recursive: true, force: true });
}
