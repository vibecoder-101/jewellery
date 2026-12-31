import assert from 'node:assert/strict';

export const adminEmail = 'owner@example.org';

export async function loginUI(page, password, remember = false) {
  await page.fill('.adm-login input[type=email]', adminEmail);
  await page.fill('.adm-login input[type=password]', password);
  if (remember) await page.check('.adm-remember input');
  await page.click('.adm-login button:has-text("Sign in")');
  await page.waitForSelector('.adm-topbar');
}

export async function checkAdminSession(base, password) {
  const send = (path, body, headers = {}) =>
    fetch(base + '/api/' + path, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: body ? JSON.stringify(body) : undefined,
    });
  const credentials = { email: adminEmail.toUpperCase(), password };
  const login = (body, headers) => send('admin/login', body, headers);
  assert.equal(
    (await send('admin', null, { authorization: 'Bearer ' + password })).status,
    401,
  );
  assert.equal((await send('admin/session')).status, 200);
  assert.equal(
    (await login({ ...credentials, email: 'wrong@example.org' })).status,
    401,
  );
  assert.equal(
    (await login({ ...credentials, password: 'invalid' })).status,
    401,
  );
  assert.equal(
    (await login(credentials, { origin: 'https://other.example.org' })).status,
    403,
  );
  const result = await login(credentials);
  assert.equal(result.status, 200);
  const full = result.headers.get('set-cookie');
  assert.match(full, /HttpOnly/);
  assert.match(full, /Path=\/api\/admin;/);
  assert.match(full, /SameSite=Strict/);
  assert(!full.includes('Max-Age'));
  const first = full.split(';')[0];
  const payload = await result.json();
  assert(payload.store.products.length > 0);
  assert(!JSON.stringify(payload).includes(password));
  assert(
    payload.expires > Date.now() + 11 * 3600000 &&
      payload.expires <= Date.now() + 12 * 3600000,
  );
  const again = await login(
    { ...credentials, remember: true },
    { cookie: first },
  );
  const next = again.headers.get('set-cookie');
  assert.match(next, /Max-Age=604800/);
  assert.equal((await send('admin', null, { cookie: first })).status, 401);
  const cookie = next.split(';')[0];
  const restored = await (await send('admin/session', null, { cookie })).json();
  assert(restored.expires > Date.now() + 6 * 86400000);
  assert.equal(restored.store.products.length, payload.store.products.length);
  assert.equal(
    (
      await send(
        'admin/status',
        {},
        { cookie, origin: 'https://bad.example.org' },
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await send(
        'admin/photo',
        {},
        { cookie, origin: 'https://bad.example.org' },
      )
    ).status,
    403,
  );
  assert.equal(
    (
      await send('admin', null, {
        cookie: cookie.replace('closet_admin', 'closet_session'),
      })
    ).status,
    401,
  );
  const snapshot = await send('admin', null, { cookie });
  assert.equal(snapshot.status, 200);
  assert.match(snapshot.headers.get('cache-control'), /no-store/);
  const etag = snapshot.headers.get('etag');
  assert(etag);
  const unchanged = await send('admin', null, {
    cookie,
    'if-none-match': etag,
  });
  assert.equal(unchanged.status, 304);
  assert.equal(await unchanged.text(), '');
  const publicTag = (await send('shop')).headers.get('etag');
  assert(publicTag && publicTag !== etag);
  assert.equal(
    (await send('shop', null, { 'if-none-match': publicTag })).status,
    304,
  );
  const out = await send('admin/logout', {}, { cookie });
  assert.match(out.headers.get('set-cookie'), /Max-Age=0/);
  assert.equal(
    (await send('admin', null, { cookie, 'if-none-match': etag })).status,
    401,
  );
  assert.deepEqual(
    await (await send('admin/session', null, { cookie })).json(),
    { store: null },
  );
  console.log(
    'Email login, rotation, session restoration, origin checks, cache revalidation and logout passed',
  );
  const valid = await login(credentials);
  return valid.headers.get('set-cookie').split(';')[0];
}

export async function checkBrowserSession(page, base, password) {
  await page.goto(base + '/admin');
  await loginUI(page, password, true);
  const cookie = (await page.context().cookies()).find(
    (c) => c.name === 'closet_admin',
  );
  assert(cookie.httpOnly && cookie.expires > Date.now() / 1000 + 6 * 86400);
  await page.click('.adm-nav-item:has-text("Products")');
  await page.selectOption('[aria-label="Filter by category"]', 'bridal');
  await page.reload();
  await page.waitForSelector('.adm-topbar h1:has-text("Products")');
  assert.equal(
    await page.inputValue('[aria-label="Filter by category"]'),
    'bridal',
  );
  const storage = await page.evaluate(() =>
    JSON.stringify([localStorage, sessionStorage]),
  );
  assert(
    !storage.includes(password) &&
      !storage.includes(cookie.value) &&
      !storage.includes('bookedRanges'),
  );
  const second = await page.context().newPage();
  await second.goto(base + '/admin');
  await second.waitForSelector('.adm-topbar');
  await page.click('.adm-nav-item:has-text("Sign out")');
  await page.waitForSelector('.adm-login');
  await second.waitForSelector('.adm-login');
  await second.close();
  await page.reload();
  await page.waitForSelector('.adm-login');
  assert(
    !(await page.context().cookies()).some((c) => c.name === 'closet_admin'),
  );
  console.log(
    'Refresh keeps the admin page and category, logout clears all open tabs',
  );
}
