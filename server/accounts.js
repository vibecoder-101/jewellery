import {
  createHash,
  randomBytes,
  randomUUID,
  scrypt,
  timingSafeEqual,
} from 'node:crypto';
import { promisify } from 'node:util';
import { ensure, text, validateAndBuildOrder } from './logic.js';
import { settlement } from '../src/data/settlement.js';

const derive = promisify(scrypt);
const digest = (token) => createHash('sha256').update(token).digest('hex');
const life = 7 * 86400;
const tokenKey = (req) => {
  const match = /(?:^|;\s*)closet_session=([a-f0-9]{64})(?:;|$)/.exec(
    req.headers.cookie || '',
  );
  return match && 'session:' + digest(match[1]);
};
function cookie(req, res, value) {
  const secure =
    req.socket?.encrypted ||
    req.headers['x-forwarded-proto'] === 'https' ||
    process.env.VERCEL;
  res.setHeader(
    'Set-Cookie',
    'closet_session=' +
      value +
      '; HttpOnly; SameSite=Lax; Path=/; Max-Age=' +
      (value ? life : 0) +
      (secure ? '; Secure' : ''),
  );
}
export function sameOrigin(req) {
  const origin = req.headers.origin;
  ensure(
    !origin ||
      (URL.canParse(origin) &&
        /^https?:/.test(origin) &&
        new URL(origin).host === req.headers.host),
    'Invalid origin.',
    403,
  );
  ensure(
    req.headers['sec-fetch-site'] !== 'cross-site',
    'Invalid origin.',
    403,
  );
}
async function identify(req, store) {
  const key = tokenKey(req);
  const session = key && (await store.readPrivate(key));
  if (!session || session.expires <= Date.now()) return null;
  return store.readPrivate(session.account);
}
export async function checkoutOwner(req, body, store) {
  sameOrigin(req);
  const user = await identify(req, store);
  ensure(
    (body.accountId ?? null) === (user?.id ?? null),
    'Account changed. Refresh your cart.',
    409,
  );
  return user?.id ?? null;
}
export const cartKey = (owner, demo) =>
  'cart:' + owner + ':' + (demo ? 'test' : 'live');
export function checkoutCart(data, body) {
  ensure(
    data &&
      data.version === body.version &&
      body.items.length === data.cart.length &&
      data.cart.every((line, i) => sameLine(body.items[i], line)),
    'Your cart has changed. Refresh and review it.',
    409,
  );
  return { ...data, version: data.version + 1, cart: [] };
}
function phone(value) {
  const n = text(value ?? '', 25, false);
  ensure(
    !n ||
      (/^\+?[0-9 ()-]+$/.test(n) && /^\d{7,15}$/.test(n.replace(/\D/g, ''))),
    'Check your phone number.',
  );
  return n;
}
const empty = () => ({ version: 0, cart: [], wishlist: [] });
export async function account(req, res, action, body, store) {
  sameOrigin(req);
  const existing = tokenKey(req);
  if (action === 'logout') {
    if (existing) await store.changePrivate(existing, () => null);
    cookie(req, res, '');
    return { user: null };
  }
  let user;
  if (action === 'register' || action === 'login') {
    const email = text(body.email, 150).toLowerCase();
    ensure(
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
      'Enter a valid email address.',
    );
    ensure(
      typeof body.password === 'string' &&
        body.password.trim().length >= 12 &&
        body.password.length <= 128,
      'Use a password with 12 to 128 characters.',
    );
    const key = 'user:' + digest(email);
    const limit = 'attempt:' + digest(email);
    const now = Date.now();
    await store.changePrivate(limit, (v) => {
      if (!v || now >= v.expires) return { expires: now + 600000, count: 1 };
      ensure(v.count < 8, 'Please wait before signing in again.', 429);
      return { ...v, count: v.count + 1 };
    });
    user = await store.readPrivate(key);
    const salt = user?.salt || randomBytes(16).toString('hex');
    const hash = await derive(body.password, salt, 64, {
      N: 32768,
      r: 8,
      p: 3,
      maxmem: 64 * 1024 * 1024,
    });
    if (action === 'register') {
      user = await store.changePrivate(key, (prior) => {
        ensure(
          !prior,
          'This email is already registered. Please sign in.',
          409,
        );
        return {
          id: randomUUID(),
          email,
          name: text(body.name, 100),
          phone: phone(body.phone),
          salt,
          hash: hash.toString('hex'),
        };
      });
    } else
      ensure(
        user && timingSafeEqual(hash, Buffer.from(user.hash, 'hex')),
        'Incorrect email or password.',
        401,
      );
    await store.changePrivate(limit, () => null);
    if (existing) await store.changePrivate(existing, () => null);
    const token = randomBytes(32).toString('hex');
    await store.changePrivate('session:' + digest(token), () => ({
      account: key,
      expires: Date.now() + life * 1000,
    }));
    cookie(req, res, token);
  } else {
    user = await identify(req, store);
    if (!user && action === 'me') return { user: null };
    ensure(user, 'Please sign in again.', 401);
    if (action !== 'me')
      ensure(
        body.accountId === user.id,
        'Account changed. Refresh the page.',
        409,
      );
  }
  if (action === 'profile') {
    user = await store.changePrivate('user:' + digest(user.email), (prior) => ({
      ...prior,
      name: text(body.name, 100),
      phone: phone(body.phone),
    }));
  }
  const { id, name, email, phone: number } = user;
  const { products, settings } = await store.snapshot(false);
  const key = cartKey(id, settings.demo);
  const active = products.filter((p) => p.active);
  let data;
  if (action === 'save') {
    ensure(
      body.demo === settings.demo,
      'Shop mode changed. Refresh the page.',
      409,
    );
    data = await store.changePrivate(key, (prev) => {
      const current = prev || empty();
      ensure(
        body.version === current.version,
        'Your cart changed in another tab. Refresh the page.',
        409,
      );
      ensure(
        Array.isArray(body.wishlist) &&
          body.wishlist.length <= 500 &&
          body.wishlist.every((x) => typeof x === 'string'),
        'Invalid wishlist.',
      );
      ensure(
        Array.isArray(body.items) && body.items.length <= 30,
        'Check your cart.',
      );
      let cart;
      if (
        body.items.every((item) =>
          current.cart.some((line) => sameLine(item, line)),
        ) &&
        body.items.length <= current.cart.length
      ) {
        const remaining = [...current.cart];
        cart = body.items.map((item) => {
          const index = remaining.findIndex((line) => sameLine(item, line));
          ensure(index !== -1, 'Duplicate item.');
          return remaining.splice(index, 1)[0];
        });
      } else {
        cart = validateAndBuildOrder(
          {
            items: body.items,
            demo: settings.demo,
            customer: name,
            contact: email,
          },
          active,
          settings,
        ).items;
      }
      return {
        version: current.version + 1,
        cart,
        wishlist: [...new Set(body.wishlist)].filter((x) =>
          active.some((p) => p.id === x),
        ),
      };
    });
    return { version: data.version };
  }
  ensure(
    ['register', 'login', 'profile', 'me'].includes(action),
    'Unknown request.',
    404,
  );
  data = (await store.readPrivate(key)) || empty();
  return {
    user: { id, name, email, phone: number },
    demo: settings.demo,
    ...data,
    wishlist: data.wishlist.filter((x) => active.some((p) => p.id === x)),
    orders: (await store.history(id, settings.demo)).map((o) => ({
      id: o.id,
      created: o.created,
      status: o.status,
      items: o.items,
      currency: settlement(o).currency,
      ...(o.fulfillment && {
        fulfillment: {
          stage: o.fulfillment.stage,
          tracking: o.fulfillment.tracking,
        },
      }),
      payment: settlement(o).label,
      total: settlement(o).total,
    })),
  };
}
function sameLine(item, line) {
  return (
    item &&
    (item.currency ?? 'DKK') === (line.currency ?? 'DKK') &&
    ['id', 'mode', 'set', 'date', 'days', 'fee', 'deposit'].every(
      (k) => line[k] === item[k],
    ) &&
    JSON.stringify(line.ids) === JSON.stringify(item.ids)
  );
}
