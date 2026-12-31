import {
  adminEmail,
  checkAdminSession,
  loginUI,
  checkBrowserSession,
} from './tests/admin-session.mjs';
import { checkOperations } from './tests/operations.mjs';
import { checkCustomers } from './tests/customer.mjs';
import { checkPayments } from './tests/payments.mjs';
import { preview } from 'vite';
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { quote, today, addDays, formatMoney } from './src/data/catalog.js';
const dir = fs.mkdtempSync(join(tmpdir(), 'closet-qa-'));
delete process.env.CLOSET_ADMIN_KEY;
process.env.CLOSET_ADMIN_EMAIL = adminEmail;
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
  const cookie = await checkAdminSession(base, key);
  const api = async (path, body, admin = false) =>
    fetch(base + '/api/' + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        'content-type': 'application/json',
        ...(admin ? { cookie } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  const { products } = await (await api('shop')).json();
  assert.equal((await api('admin')).status, 401);
  assert.equal(products.length, 50);
  const media = new Set(
    products.flatMap((p) => [...p.photos, ...(p.setPhotos ?? [])]),
  );
  assert.equal(
    [...media].filter((path) => path.startsWith('/images/detail-')).length,
    34,
  );
  assert.equal(
    [...media].filter((path) => path.startsWith('/images/studio-')).length,
    56,
  );
  for (const url of media) assert(fs.existsSync('dist' + url), url);
  assert.equal(
    [...media].filter((url) => url.startsWith('/images/worn-')).length,
    40,
  );
  assert(!fs.existsSync('dist/Images_from_client'));
  assert.equal(products.filter((p) => p.model).length, 3);
  for (const product of products) {
    assert(product.image.startsWith('/images/studio-'), product.name);
    assert.equal(product.photos[0], product.image);
    if (product.photos.some((url) => url.startsWith('/images/closet-')))
      assert.equal(
        product.photos[1],
        product.image.replace('/studio-', '/worn-'),
      );
    assert(
      product.photos.some((url) => /^\/images\/(detail|closet)-/.test(url)),
    );
  }
  for (const url of media) {
    if (url.startsWith('/images/worn-'))
      assert(fs.existsSync('dist' + url.replace('/worn-', '/look-')), url);
    if (url.startsWith('/images/studio-'))
      assert(fs.existsSync('dist' + url.replace('/studio-', '/card-')), url);
  }
  const clientShots = [...media].filter((u) => u.includes('/closet-'));
  assert.equal(clientShots.length, 73);
  for (const u of clientShots)
    assert(fs.existsSync('dist' + u.replace('/closet-', '/preview-')));
  const catalogue = await b.newPage({ viewport: { width: 390, height: 844 } });
  await catalogue.goto(base + '/product/ac-pearl-drape');
  await catalogue.locator('button[title="View on model"]').click();
  const photo = catalogue.locator('.piece-portrait .photo-zoom img');
  const loadedPhoto = (locator) =>
    locator.evaluate(async (img) => {
      await img.decode();
      return new URL(img.currentSrc).pathname;
    });
  assert.equal(await loadedPhoto(photo), '/images/look-004140043.webp');
  assert.match(
    await catalogue.innerText('.photo-source'),
    /Neck chain not included/,
  );
  await catalogue.click('.photo-zoom');
  assert.equal(
    await loadedPhoto(catalogue.locator('.photo-preview .photo-zoom img')),
    '/images/worn-004140043.webp',
  );
  await catalogue.keyboard.press('Escape');
  await catalogue.click('.piece-portrait .photo-prev');
  assert.doesNotMatch(await catalogue.innerText('.photo-source'), /Neck chain/);
  await catalogue.goto(base + '/catalogue?collection=bridal');
  await catalogue.click('.product:has-text("Emerald Fan Bridal Set")');
  await catalogue.waitForURL('**/product/ac-replica-choker?set=1');
  assert.match(await catalogue.title(), /^Emerald Fan Bridal Set /);
  const shared = await (await fetch(catalogue.url())).text();
  assert.match(shared, /<title>Emerald Fan Bridal Set /);
  assert(shared.includes('/product/ac-replica-choker?set=1"'));
  assert.equal(await catalogue.locator('.set-items img').count(), 3);
  assert.equal(
    await catalogue.textContent('.piece-heading .label'),
    'Bridal Jewellery',
  );
  await catalogue.click('[aria-label="Show photo 2"]');
  assert.equal(await loadedPhoto(photo), '/images/look-230249527.webp');
  await catalogue.click('.photo-zoom');
  assert.equal(
    await loadedPhoto(catalogue.locator('.photo-preview .photo-zoom img')),
    '/images/worn-230249527.webp',
  );
  await catalogue.keyboard.press('Escape');
  await catalogue.click('button:has-text("Individual piece")');
  assert.equal(catalogue.url(), base + '/product/ac-replica-choker');
  assert.match(await catalogue.title(), /^Emerald Fan Choker /);
  await catalogue.click('[aria-label="Show photo 2"]');
  assert.equal(await loadedPhoto(photo), '/images/look-232235182.webp');
  await catalogue.goto(base + '/catalogue?collection=combos');
  await catalogue.waitForSelector('.products article');
  assert.equal(await catalogue.locator('.products article').count(), 11);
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
  assert.equal(await catalogue.locator('.set-items .velvet-photo').count(), 2);
  assert.equal(await catalogue.locator('.piece-notes summary svg').count(), 2);
  assert.equal(
    await catalogue.getAttribute('.photo-zoom img', 'src'),
    '/images/studio-24.webp',
  );
  await catalogue.goBack();
  await catalogue.selectOption('[aria-label="Browse jewellery"]', 'pearl');
  assert.equal(await catalogue.locator('.products article').count(), 2);
  await catalogue.reload();
  await catalogue.waitForSelector('.products article');
  assert.equal(await catalogue.locator('.products article').count(), 2);
  await catalogue.goto(base);
  await catalogue.waitForSelector('.edit-rail');
  for (const [i, [key, count]] of [
    ['short', 4],
    ['long', 8],
    ['sets', 7],
    ['combos', 11],
    ['chokers', 2],
    ['bridal', 6],
    ['kante', 3],
    ['belts', 2],
    ['champa', 3],
    ['hair', 1],
    ['black-beads', 13],
  ].entries()) {
    await catalogue.locator('#edits button').nth(i).click();
    await catalogue.waitForURL('**/catalogue?collection=' + key);
    assert.equal(await catalogue.locator('.products article').count(), count);
    await catalogue.goBack();
    await catalogue.waitForSelector('.edit-rail');
  }
  await catalogue.goto(base + '/catalogue');
  await catalogue.waitForSelector('.products article');
  const first = catalogue.locator('.products article').first();
  const save = first.locator('.save');
  await catalogue.emulateMedia({ reducedMotion: 'no-preference' });
  await save.evaluate((button) => {
    button.addEventListener('animationstart', (event) => {
      if (event.target.tagName === 'svg')
        button.dataset.lastAnimation = event.animationName;
    });
  });
  await save.click();
  assert.equal(await save.getAttribute('aria-pressed'), 'true');
  assert.match(await save.getAttribute('aria-label'), /^Remove /);
  await catalogue.waitForSelector('.save[data-last-animation="heart-save"]');
  await save.press('Space');
  assert.equal(await save.getAttribute('aria-pressed'), 'false');
  await catalogue.waitForSelector('.save[data-last-animation="heart-remove"]');
  const week = catalogue.locator('.period-choice button').last();
  await week.focus();
  await catalogue.keyboard.down('Space');
  await catalogue.waitForFunction(
    () => Number(getComputedStyle(document.activeElement).scale) < 1,
  );
  await catalogue.keyboard.up('Space');
  assert.equal(await week.getAttribute('aria-pressed'), 'true');
  await catalogue.emulateMedia({ reducedMotion: 'reduce' });
  await save.click();
  assert.deepEqual(
    await save
      .locator('svg')
      .evaluate((icon) => [
        getComputedStyle(icon).fillOpacity,
        getComputedStyle(icon).animationName,
      ]),
    ['1', 'none'],
  );
  await save.click();
  await catalogue.emulateMedia({ reducedMotion: 'no-preference' });
  const path = await first.locator('.product').getAttribute('href');
  const itemForPrices = products.find((p) => '/product/' + p.id === path);
  for (const days of [1, 3, 5, 7]) {
    const period = catalogue
      .locator('.period-choice button')
      .nth([1, 3, 5, 7].indexOf(days));
    await period.click();
    assert.equal(await period.getAttribute('aria-pressed'), 'true');
    assert.equal(
      await first.locator('.modes strong').first().textContent(),
      formatMoney(itemForPrices.rates[days]),
    );
    assert.equal(
      await first.locator('.modes strong').last().textContent(),
      formatMoney(itemForPrices.sale),
    );
  }
  await catalogue.click('.event-choice button');
  assert.equal(
    await catalogue
      .locator('dialog fieldset button[aria-pressed=true]')
      .innerText(),
    '7 days',
  );
  const chosenDate = addDays(today(), 31);
  await catalogue.fill('dialog input[type=date]', chosenDate);
  await catalogue.click('dialog .action');
  await first.locator('.save').click();
  assert.equal(
    await first.locator('.save').getAttribute('aria-pressed'),
    'true',
  );
  await first.locator('.modes button').first().click();
  await catalogue.waitForSelector('.piece-page');
  assert.equal(await catalogue.inputValue('#inspector-event-date'), chosenDate);
  assert.equal(
    await catalogue
      .locator('.rental-fields button[aria-pressed=true]')
      .innerText(),
    '7 days',
  );
  await catalogue.close();
  for (const [width, height] of [
    [1366, 625],
    [1280, 570],
  ]) {
    const laptop = await b.newPage({
      viewport: { width, height },
      reducedMotion: 'reduce',
    });
    await laptop.goto(base);
    const control = laptop.locator('.campaign .gold-button');
    await control.waitFor();
    const box = await control.boundingBox();
    assert(
      box.y >= 0 && box.y + box.height <= height,
      'Catalogue button should be visible without scrolling at ' +
        width +
        'x' +
        height +
        ' ' +
        JSON.stringify(box),
    );
    await laptop.close();
  }
  const date = addDays(today(), 30);
  const item = quote(products, 'ac-pearl-long', true, 'rent', date, 1);
  const order = (items) =>
    api('orders', {
      termsAccepted: true,
      requestId: crypto.randomUUID(),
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
        termsAccepted: true,
        requestId: crypto.randomUUID(),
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
  const sessionContext = await b.newContext({
    viewport: { width: 1280, height: 800 },
  });
  const sessionPage = await sessionContext.newPage();
  sessionPage.setDefaultTimeout(10000);
  await checkBrowserSession(sessionPage, base, key);
  await sessionContext.close();
  const a = await page(1280, 800);
  await a.goto(base + '/admin');
  await loginUI(a, key);
  await a.click('.adm-nav-item:has-text("Products")');
  await a.waitForSelector('.suggest');
  await a.selectOption('[aria-label="Filter by category"]', 'bridal');
  const emeraldRow = a.locator('.suggest:has-text("Emerald Fan Bridal Set")');
  assert.match(await emeraldRow.innerText(), /815/);
  await emeraldRow.click();
  const setImage = a
    .locator('dialog .adm-gallery')
    .first()
    .locator('.photo-list img')
    .nth(1);
  assert.equal(
    await setImage.getAttribute('src'),
    '/images/look-230249527.webp',
  );
  await a.setInputFiles(
    '[aria-label="Replace set photo 2"]',
    'public/images/closet-230249527.webp',
  );
  await a.waitForSelector('dialog .photo-list img[src^="/media/"]');
  const replacement = await setImage.getAttribute('src');
  await a.click('button:has-text("Save changes")');
  await a.waitForSelector('dialog', { state: 'hidden' });
  const savedChoker = (await (await api('shop')).json()).products.find(
    (p) => p.id === 'ac-replica-choker',
  );
  assert.equal(savedChoker.setPhotos[1], replacement);
  assert.equal(savedChoker.photos[1], '/images/worn-232235182.webp');
  await a.click('button:has-text("Add to Bridal Jewellery")');
  const productForm = a.locator('dialog');
  assert.equal(
    await productForm
      .getByRole('combobox', { name: 'Category', exact: true })
      .inputValue(),
    'bridal',
  );
  assert.equal(
    await productForm.getByLabel('Subcategory', { exact: true }).inputValue(),
    'Combo set',
  );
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
  await a.click('button:has-text("Save & add another")');
  await a.waitForSelector('dialog input[type=file][required]');
  assert.equal(
    await productForm
      .getByRole('combobox', { name: 'Category', exact: true })
      .inputValue(),
    'bridal',
  );
  assert.equal(await productForm.getByLabel('Product name').inputValue(), '');
  await a.keyboard.press('Escape');
  await a.waitForSelector('button:has-text("Test jewels")');
  await a.reload();
  await a.waitForSelector('.adm-topbar h1:has-text("Products")');
  await a.waitForSelector('button:has-text("Test jewels")');
  console.log('Admin upload and save passed');
  await a.click('.adm-nav-item:has-text("Shop details")');
  await a.click('button:has-text("Edit shop details")');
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
    assert.equal(await p.locator('.campaign canvas').count(), 0);
    assert.equal(await p.locator('#bestsellers + #jewellery-3d').count(), 1);
    assert.equal(await p.locator('.showcase-choices button').count(), 3);
    assert.equal(
      await p.locator('.showcase-stage .collection-canvas').count(),
      0,
    );
    if (w === 1440) {
      await p.evaluate(() => {
        window.scrollSteps = 0;
        window.addEventListener('scroll', () => window.scrollSteps++);
      });
      await p.click('.scroll-cue');
      await p.waitForFunction(
        () =>
          Math.abs(
            document.getElementById('edits').getBoundingClientRect().top - 80,
          ) < 1,
      );
      assert(await p.evaluate(() => window.scrollSteps > 1));
      await p.emulateMedia({ reducedMotion: 'reduce' });
      assert.equal(
        await p.evaluate(
          () => getComputedStyle(document.documentElement).scrollBehavior,
        ),
        'auto',
      );
      assert.equal(
        await p
          .locator('.campaign-art')
          .evaluate((el) => getComputedStyle(el).animationName),
        'none',
      );
      await p.emulateMedia({ reducedMotion: 'no-preference' });
    }
    assert.equal(await p.locator('.showcase-preview img').count(), 3);
    await p
      .locator('#jewellery-3d')
      .evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
    await p.waitForSelector('.showcase-stage .collection-canvas');
    await p.waitForSelector('.showcase-preview', { state: 'detached' });
    assert.equal(
      await p.getAttribute('.showcase-product a', 'href'),
      '/product/ac-nakshi',
    );
    await shot('showcase');
    const pinned = await p.locator('#jewellery-3d').evaluate(async (track) => {
      const panel = track.querySelector('.showcase');
      const distance = track.offsetHeight - panel.offsetHeight;
      const start = window.scrollY;
      const positions = [];
      for (const fraction of [0, 0.5, 1, 0]) {
        scrollTo({ top: start + fraction * distance, behavior: 'instant' });
        await new Promise(requestAnimationFrame);
        positions.push(panel.getBoundingClientRect().top);
      }
      return { distance, positions };
    });
    assert(pinned.distance > 0);
    assert(Math.max(...pinned.positions) - Math.min(...pinned.positions) < 2);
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
      assert.equal(
        await p.getAttribute('.showcase-product a', 'href'),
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
    assert.equal(await p.locator('.catalogue-heading .demo-note').count(), 1);
    const alignment = await p
      .locator('.products article')
      .evaluateAll((cards) => {
        const rows = new Map();
        for (const card of cards) {
          const bounds = (selector) =>
            card.querySelector(selector).getBoundingClientRect();
          const frame = bounds('.editorial-photo');
          const heart = bounds('.save');
          const actions = bounds('.modes');
          const img = card.querySelector('.product img');
          const image = img.getBoundingClientRect();
          if (
            image.left < frame.left - 0.5 ||
            image.top < frame.top - 0.5 ||
            image.right > frame.right + 0.5 ||
            image.bottom > frame.bottom + 0.5 ||
            image.width < frame.width * 0.85 ||
            image.height < frame.height * 0.85
          )
            return 'Product image is cropped or undersized';
          if (
            !card.querySelector('.save svg') ||
            heart.width < 44 ||
            heart.height < 44
          )
            return 'Wishlist control is missing or too small';
          if (
            Math.abs(frame.width / frame.height - 0.8) > 0.001 ||
            getComputedStyle(img).objectFit !== 'contain' ||
            heart.top < frame.bottom - 1
          )
            return 'Photo or heart overlaps';
          const line = [
            frame.height,
            heart.top,
            bounds('h3').top,
            actions.top,
            actions.height,
          ];
          const prev = rows.get(frame.top);
          if (prev && line.some((x, i) => Math.abs(prev[i] - x) > 1))
            return 'Misaligned card row';
          rows.set(frame.top, line);
        }
        return 'ok';
      });
    assert.equal(alignment, 'ok');
    if (w <= 760) await p.click('.filter-toggle');
    await p.selectOption('select[aria-label="All subcategories"]', 'QA');
    assert.equal(await p.locator('.products article').count(), 1);
    await p.click('.products button:has-text("Buy")');
    await p.waitForSelector('.wa');
    assert(new URL(p.url()).pathname.startsWith('/product/'));
    assert.equal(await p.locator('main h1').innerText(), 'Test jewels');
    assert.equal(await p.locator('.campaign,dialog[open]').count(), 0);
    assert.equal(await p.getAttribute('.photo-zoom img', 'src'), cover);
    assert.equal(await p.locator('.photo-strip button').count(), 2);
    assert(
      await p
        .locator('.photo-strip img')
        .evaluateAll((images) =>
          images.every((img) => getComputedStyle(img).objectFit === 'contain'),
        ),
    );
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
    const durations = p.locator('.piece-page .rental-fields button');
    assert.deepEqual(await durations.allTextContents(), [
      '1 day',
      '3 days',
      '5 days',
      '7 days',
    ]);
    assert(
      await durations.evaluateAll((buttons) =>
        buttons.every(
          (button) =>
            button.scrollWidth <= button.clientWidth + 1 &&
            button.scrollHeight <= button.clientHeight + 1,
        ),
      ),
    );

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
    await p.click('button:has-text("Add to cart")');
    await shot('bag');
    assert.equal(
      await p
        .locator('.bag-item .editorial-photo img')
        .first()
        .evaluate((img) => getComputedStyle(img).objectFit),
      'contain',
    );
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
      await p.click('.filter-toggle[aria-expanded=false]');
      await p.selectOption('select[aria-label="All subcategories"]', 'QA');
      await p.click('.products button:has-text("Buy")');
      await p.click('button:has-text("Add to cart")');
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
      await p.click('[aria-label="Jewellery menu"]');
      await p.click('.house-menu a[href="#jewellery-3d"]');
      await p.waitForSelector('.showcase-stage .collection-canvas');
      const viewer = p.locator('.showcase-stage .collection-canvas');
      await viewer.press('ArrowRight');
      await viewer.press('Home');
      await p.waitForFunction(
        () =>
          document.querySelector('.collection-canvas').style.opacity === '1',
      );
      await p.evaluate(() => {
        const outgoing = document.querySelector('.outgoing-view');
        new MutationObserver(() => {
          if (outgoing.width > 1) outgoing.dataset.captured = 'true';
        }).observe(outgoing, { attributes: true, attributeFilter: ['width'] });
      });
      await p.click('.showcase-choices button:has-text("Antique")');
      assert.equal(
        await p.getAttribute('.showcase-product a', 'href'),
        '/product/ac-antique',
      );
      await p.waitForSelector(
        '.outgoing-view[data-captured="true"][width="1"]',
        { state: 'attached' },
      );
      assert.equal(
        await p.getAttribute('.showcase', 'data-piece'),
        'ac-antique',
      );
      await p.emulateMedia({ reducedMotion: 'reduce' });
      assert(
        await p
          .locator('#jewellery-3d')
          .evaluate(
            (track) =>
              track.offsetHeight === track.firstElementChild.offsetHeight,
          ),
      );
      await p.click('.showcase-choices button:has-text("Matt Gold")');
      await p.waitForFunction(
        () =>
          document.querySelector('.collection-canvas').style.opacity === '1',
      );
      assert.equal(await p.getAttribute('.outgoing-view', 'width'), '1');
      assert.equal(
        await p
          .locator('.showcase')
          .evaluate((el) => getComputedStyle(el, '::after').transitionDuration),
        '0s',
      );
      await p.emulateMedia({ reducedMotion: 'no-preference' });
      await p.click('.showcase-product a');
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
  await loginUI(admin, key);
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
  await checkCustomers(base, key, b, cookie);
  await checkOperations(api, base, key, b);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
  fs.rmSync(dir, { recursive: true, force: true });
}
