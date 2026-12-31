import { adminEmail, checkAdminSession, loginUI } from './admin-session.mjs';
import { checkOperations } from './operations.mjs';
import { checkCustomers } from './customer.mjs';
// A disposable cluster on loopback only. Never use the configured deployment database.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { preview } from 'vite';
import { chromium, webkit, firefox } from 'playwright-core';
import assert from 'node:assert/strict';
import { checkPayments } from './payments.mjs';

const reserve = createServer().listen(0, '127.0.0.1');
await once(reserve, 'listening');
const port = reserve.address().port;
reserve.close();
const bin =
  process.env.PG_BIN ||
  (process.platform === 'win32' ? 'C:/Program Files/PostgreSQL/18/bin' : '');
const root = fs.mkdtempSync(join(tmpdir(), 'closet-pg-test-'));
const data = join(root, 'data');
const password = randomUUID();
const key = randomUUID();
const pg = (name, ...args) =>
  execFileSync(join(bin, name), args, {
    windowsHide: true,
    stdio: name === 'pg_ctl' ? 'ignore' : 'pipe',
  });
let started = false,
  b,
  server;
try {
  fs.writeFileSync(join(root, 'pw'), password, { mode: 0o600 });
  pg(
    'initdb',
    '-D',
    data,
    '-U',
    'closet',
    '--auth=scram-sha-256',
    '--pwfile=' + join(root, 'pw'),
    '-E',
    'UTF8',
    '--no-locale',
  );
  pg(
    'pg_ctl',
    '-D',
    data,
    '-l',
    join(root, 'pg.log'),
    '-o',
    '-h 127.0.0.1 -p ' + port,
    '-w',
    'start',
  );
  started = true;
  process.env.DATABASE_URL_POOLED =
    'postgres://closet:' + password + '@127.0.0.1:' + port + '/postgres';
  process.env.CLOSET_ADMIN_KEY = key;
  process.env.CLOSET_ADMIN_EMAIL = adminEmail;
  delete process.env.BLOB_READ_WRITE_TOKEN;
  const { default: handler } = await import('../api/index.js');
  server = await preview({
    configFile: false,
    preview: { port: 4194, strictPort: true, host: '127.0.0.1' },
    plugins: [
      {
        name: 'test-vercel-routes',
        configurePreviewServer(s) {
          s.middlewares.use((req, res, next) =>
            /^\/(api|product)\//.test(req.url) ? handler(req, res) : next(),
          );
        },
      },
    ],
  });
  const base = 'http://127.0.0.1:4194';
  const cookie = await checkAdminSession(base, key);
  const api = (path, body, auth = false) =>
    fetch(base + '/api/' + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        'content-type': 'application/json',
        ...(auth ? { cookie } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  await checkPayments(api);
  const shared = await (
    await fetch(base + '/product/ac-replica-choker?set=1')
  ).text();
  assert.match(shared, /<title>Emerald Fan Bridal Set /);
  assert(shared.includes('/product/ac-replica-choker?set=1"'));
  const channel = process.env.QA_BROWSER || 'chrome';
  const browser = { webkit, firefox }[channel];
  b = browser ? await browser.launch() : await chromium.launch({ channel });
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  });
  p.setDefaultTimeout(9000);
  await p.goto(base + '/product/ac-kemp');
  await p.locator('.order-options button').last().click();
  await p.click('button:has-text("Add to cart")');
  await p.fill('input[name=customer]', 'Postgres customer');
  await p.fill('input[name=contact]', 'buyer@example.org');
  await p.check('.bag-panel input[type=checkbox]');
  await p.click('button:has-text("Place test order")');
  await p.waitForSelector('h2:has-text("Order received")');
  const order = (await (await api('admin', null, true)).json()).orders.find(
    (o) => o.customer === 'Postgres customer',
  );
  assert.equal(order.items[0].mode, 'buy');
  await p.goto(base + '/admin');
  await loginUI(p, key);
  await p.reload();
  await p.waitForSelector('.adm-topbar');
  await p.click('[aria-label="Open menu"]');
  await p.click('button:has-text("Bookings & sales")');
  await p.fill('input[aria-label="Search orders"]', order.id);
  await p.waitForSelector('.adm-order:has-text("Postgres customer")');
  assert.equal(await p.locator('.adm-order').count(), 1);
  p.on('dialog', (d) => d.accept());
  await p.click('button:has-text("Record payment")');
  await p.waitForSelector('.adm-payment strong:has-text("Paid")');
  await p.click('button:has-text("Cancel order")');
  await p.click('button:has-text("Record full refund")');
  await p.waitForSelector('.adm-payment strong:has-text("Refunded")');
  const result = (await (await api('admin', null, true)).json()).orders.find(
    (o) => o.id === order.id,
  );
  assert.equal(result.status, 'cancelled');
  assert.deepEqual(
    result.payments.map((e) => e.type),
    ['received', 'refund'],
  );
  assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  await checkCustomers(base, key, b, cookie);
  await checkOperations(api, base, key, b);
  console.log('Vercel handler with PostgreSQL and mobile admin passed');
} finally {
  await b?.close();
  if (server) await server.close();
  await (await import('../server/pg-store.js')).closePostgres();
  if (started) pg('pg_ctl', '-D', data, '-m', 'fast', '-w', 'stop');
  fs.rmSync(root, { recursive: true, force: true });
}
