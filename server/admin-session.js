import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from 'node:crypto';
import { sameOrigin } from './accounts.js';
import { ensure } from './logic.js';

const sessions = 'admin:sessions';
const failures = 'admin:failed-logins';
const cookieName = 'closet_admin';
const digest = (value) => createHash('sha256').update(value).digest();

function setCookie(req, res, token, remember = false) {
  const secure =
    process.env.VERCEL ||
    req.socket?.encrypted ||
    req.headers['x-forwarded-proto'] === 'https';
  res.setHeader(
    'Set-Cookie',
    cookieName +
      '=' +
      token +
      '; Path=/api/admin; HttpOnly; SameSite=Strict' +
      (secure ? '; Secure' : '') +
      (!token ? '; Max-Age=0' : remember ? '; Max-Age=604800' : ''),
  );
}

// Only session fingerprints are stored. A credential change invalidates prior sessions.
function fingerprint(token, email, password) {
  return createHmac('sha256', password)
    .update(email + '\0' + token)
    .digest('hex');
}

async function checkLogin(req, store, body, email, password) {
  const source =
    (process.env.VERCEL && req.headers['x-vercel-forwarded-for']) ||
    req.socket?.remoteAddress ||
    'local';
  const bucket = digest(source).toString('hex');
  const supplied =
    typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const candidate = typeof body.password === 'string' ? body.password : '';
  const matches =
    timingSafeEqual(digest(candidate), digest(password)) && supplied === email;
  // Keep a bounded window of failures across serverless instances.
  await store.changePrivate(failures, (previous) => {
    const recent = (previous || []).filter((a) => a.until > Date.now());
    ensure(
      recent.filter((a) => a.bucket === bucket).length < 8 &&
        recent.length < 100,
      'Too many attempts. Try again in 10 minutes.',
      429,
    );
    if (!matches) return [...recent, { bucket, until: Date.now() + 600000 }];
    return recent.filter((a) => a.bucket !== bucket);
  });
  ensure(matches, 'Incorrect email or password.', 401);
}

// Login, restoration and logout are shared by local SQLite and production Postgres.
// All other admin routes, including file uploads, must pass the same check first.
export async function handleAdmin(req, res, path, store, password, readBody) {
  sameOrigin(req);
  const email = (process.env.CLOSET_ADMIN_EMAIL || 'admin@aabharanacloset.com')
    .trim()
    .toLowerCase();
  ensure(password && email, 'Admin access is not configured.', 503);
  const token = /(?:^|;\s*)closet_admin=([a-f0-9]{64})(?:;|$)/.exec(
    req.headers.cookie || '',
  )?.[1];
  const id = token && fingerprint(token, email, password);
  const active = (entries) =>
    (entries || []).filter((s) => s.expires > Date.now());
  const otherSessions = (entries) => active(entries).filter((s) => s.id !== id);
  if (path === '/api/admin/logout') {
    ensure(req.method === 'POST', 'Method not allowed.', 405);
    if (id) await store.changePrivate(sessions, otherSessions);
    setCookie(req, res, '');
    return { signedOut: true };
  }
  if (path === '/api/admin/login') {
    ensure(req.method === 'POST', 'Method not allowed.', 405);
    ensure(
      req.headers['content-type']?.split(';')[0].trim() === 'application/json',
      'Expected JSON.',
    );
    const body =
      req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)
        ? req.body
        : JSON.parse((await readBody(req, 4096)).toString('utf8'));
    ensure(
      body && typeof body === 'object' && !Array.isArray(body),
      'Invalid request.',
    );
    await checkLogin(req, store, body, email, password);
    const remember = body.remember === true;
    const sessionToken = randomBytes(32).toString('hex');
    const expires = Date.now() + (remember ? 7 * 24 : 12) * 3600000;
    const snapshot = await store.snapshot(true);
    await store.changePrivate(sessions, (entries) => [
      ...otherSessions(entries).slice(-19),
      { id: fingerprint(sessionToken, email, password), expires },
    ]);
    setCookie(req, res, sessionToken, remember);
    return { store: snapshot, expires };
  }
  const session =
    id && active(await store.readPrivate(sessions)).find((s) => s.id === id);
  if (path === '/api/admin/session' && req.method === 'GET') {
    if (!session) return { store: null };
    return { store: await store.snapshot(true), expires: session.expires };
  }
  ensure(session, 'Your session ended. Sign in again.', 401);
  return null;
}

// Clients can revalidate snapshots without downloading unchanged catalogues.
// Admin responses are never stored by the HTTP cache, even on a shared device.
export function sendSnapshot(req, res, data, admin) {
  const body = JSON.stringify(data);
  const tag = 'W/"' + digest(body).toString('hex') + '"';
  res.setHeader('ETag', tag);
  if (!admin) res.setHeader('Cache-Control', 'private, no-cache');
  if (req.headers['if-none-match'] === tag) {
    res.statusCode = 304;
    return res.end();
  }
  res.setHeader('Content-Type', 'application/json');
  return res.end(body);
}
