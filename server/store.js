import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import samples from './samples.json' with { type: 'json' };
import {
  today,
  quote,
  RENTAL_TIERS,
  CATEGORIES,
  getRentalWindow,
} from '../src/data/catalog.js';

const rangeOf = (line) =>
  line.mode === 'buy'
    ? { sale: true }
    : {
        start: line.date,
        end: getRentalWindow(line.date, line.days).returnDate,
      };
const defaults = {
  whatsapp: '',
  email: '',
  demo: true,
  about:
    'Aabharana Closet brings Indian jewellery to celebrations in Denmark. Choose a single piece or a coordinated set to rent or keep.',
  reviews: '',
  rental:
    'Select the first day you will wear your jewellery. Rentals run for the selected number of calendar days. We arrange handover with you before confirmation.',
  refund:
    'A refundable deposit applies to rentals only. We inspect returned jewellery and contact you about the refund and any missing or damaged pieces. Confirm the refund timeframe before payment.',
  cancellation:
    'Contact us with your order reference as soon as plans change. We will confirm cancellation and any applicable refund in writing.',
  returns:
    'Return rented pieces with their accessories on the date shown in your booking. For a purchase return, contact us with your order reference for return instructions.',
  hero: '/images/campaign-wine.png',
  heritage: '/images/hero-editorial.jpg',
};
export function ensure(ok, message, status = 400) {
  if (!ok) throw Object.assign(Error(message), { status });
}
function text(value, max = 200, required = true) {
  ensure(
    typeof value === 'string' &&
      value.length <= max &&
      (!required || value.trim()),
    'Check the required text fields.',
  );
  return value.trim();
}
function money(n, min = 0) {
  ensure(
    Number.isFinite(n) &&
      n >= min &&
      n <= 10000000 &&
      Math.round(n * 100) / 100 === n,
    'Enter valid DKK prices with at most two decimals.',
  );
  return n;
}
const photo = (path) => {
  ensure(
    typeof path === 'string' &&
      /^\/(images|media)\/[\w-]+\.(png|webp|jpg|jpeg)$/.test(path),
    'Choose a product photo.',
  );
  return path;
};
export function openStore(file) {
  const db = new DatabaseSync(file);
  db.exec(
    'PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS records (kind TEXT, id TEXT, data TEXT, PRIMARY KEY(kind,id))',
  );
  const save = db.prepare(
    'INSERT INTO records VALUES (?,?,?) ON CONFLICT(kind,id) DO UPDATE SET data=excluded.data',
  );
  const put = (type, id, obj) => save.run(type, id, JSON.stringify(obj));
  const read = db.prepare(
    'SELECT data FROM records WHERE kind=? ORDER BY rowid',
  );
  const list = (type) => read.all(type).map((row) => JSON.parse(row.data));
  function atomic(fn) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
  atomic(() => {
    if (!list('settings').length) {
      put('settings', 'shop', defaults);
      samples.forEach((p) => put('product', p.id, p));
    }
  });
  function snapshot(admin = false) {
    const settings = list('settings')[0];
    const orders = list('order')
      .filter((order) => (order.demo ?? true) === settings.demo)
      .reverse();
    const products = list('product').map((p) => ({
      ...p,
      photos: p.photos ?? [p.image, p.model && p.backImage].filter(Boolean),
      bookedRanges: [],
    }));
    for (const order of orders) {
      if (order.status === 'cancelled') continue;
      for (const line of order.items) {
        if (order.status === 'completed' && line.mode === 'rent') continue;
        const range = rangeOf(line);
        for (const id of line.ids)
          products.find((p) => p.id === id).bookedRanges.push(range);
      }
    }
    return {
      products: admin ? products : products.filter((p) => p.active),
      settings,
      ...(admin ? { orders } : {}),
    };
  }
  function create(body) {
    return atomic(() => {
      const customer = text(body.customer, 100);
      const contact = text(body.contact, 150);
      ensure(
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) ||
          /^\+?[0-9 ()-]{7,25}$/.test(contact),
        'Enter a phone number or email.',
      );
      ensure(
        Array.isArray(body.items) &&
          body.items.length > 0 &&
          body.items.length <= 30,
        'Check the bag contents.',
      );
      const items = [];
      const ref = randomUUID();
      const { products, settings } = snapshot();
      ensure(
        body.demo === settings.demo,
        'Shop mode changed. Refresh and check your order.',
        409,
      );
      for (const entry of body.items) {
        const { id, set, mode, date, days } = entry;
        ensure(
          ['buy', 'rent'].includes(mode) &&
            typeof set === 'boolean' &&
            RENTAL_TIERS.some((t) => t.id === days),
          'Unknown order option.',
        );
        if (mode === 'rent') {
          ensure(
            typeof date === 'string' &&
              /^\d{4}-\d\d-\d\d$/.test(date) &&
              date >= today() &&
              date < '9999-01-01' &&
              !isNaN(Date.parse(date)) &&
              new Date(date).toISOString().startsWith(date),
            'Choose a valid rental date.',
          );
        }
        const line = quote(products, id, set, mode, date, days);
        ensure(
          line?.open,
          'This selection is no longer available. Check your dates or overlapping items.',
          409,
        );
        ensure(
          entry.fee === line.fee &&
            entry.deposit === line.deposit &&
            JSON.stringify(entry.ids) === JSON.stringify(line.ids),
          'The selection or price changed. Please remove it and add it again.',
          409,
        );
        items.push(line);
        // Check additional bag lines against this line before saving the order.
        for (const key of line.ids)
          products.find((p) => p.id === key).bookedRanges.push(rangeOf(line));
      }
      put('order', ref, {
        id: ref,
        demo: settings.demo,
        customer,
        contact,
        items,
        status: 'pending',
        created: new Date().toISOString(),
      });
      return { id: ref };
    });
  }
  function manage(action, b) {
    return atomic(() => {
      const { products, orders } = snapshot(true);
      if (action === 'status') {
        const order = orders.find((o) => o.id === b.id);
        ensure(
          order &&
            ['pending', 'confirmed'].includes(order.status) &&
            ['confirmed', 'completed', 'cancelled'].includes(b.status),
          'This order cannot be changed.',
          409,
        );
        order.status = b.status;
        put('order', order.id, order);
      } else if (action === 'product') {
        const old = products.find((p) => p.id === b.id);
        ensure(!b.id || old, 'Product missing.');
        const id = old?.id || randomUUID();
        const sku = text(b.sku, 40);
        ensure(
          !products.some(
            (p) => p.id !== id && p.sku.toLowerCase() === sku.toLowerCase(),
          ),
          'SKU already exists.',
        );
        ensure(
          CATEGORIES.some((c) => c.id === b.category && c.id !== 'all'),
          'Select a category.',
        );
        ensure(
          Array.isArray(b.members) &&
            b.members.every(
              (m) => m !== id && products.some((p) => p.id === m),
            ),
          'Check the set contents.',
        );
        ensure(Array.isArray(b.occasion), 'Check occasions.');
        const rates = Object.fromEntries(
          RENTAL_TIERS.map((t) => [t.id, money(b.rates?.[t.id], 0.01)]),
        );
        const images = b.photos ?? [b.image];
        ensure(
          Array.isArray(images) && images.length > 0,
          'Add at least one product photo.',
        );
        const photos = [...new Set(images.map(photo))];
        put('product', id, {
          id,
          sku,
          name: text(b.name),
          story: text(b.story, 2000),
          origin: text(b.origin, 120, false),
          region: text(b.region),
          category: b.category,
          subcategory: text(b.subcategory),
          craft: text(b.craft),
          occasion: b.occasion.map((o) => text(o, 60)),
          weightGrams: money(b.weightGrams),
          image: photos[0],
          photos,
          model: !!old?.model && old.image === photos[0],
          rates,
          sale: money(b.sale, 0.01),
          deposit: money(b.deposit),
          members: [...new Set(b.members)],
          active: !!b.active,
          bestseller: !!b.bestseller,
        });
      } else if (action === 'settings') {
        const s = {};
        for (const k of Object.keys(defaults))
          s[k] =
            k === 'demo'
              ? !!b[k]
              : ['hero', 'heritage'].includes(k)
                ? photo(b[k])
                : text(
                    b[k],
                    5000,
                    !['email', 'whatsapp', 'reviews'].includes(k),
                  );
        s.whatsapp = s.whatsapp.replace(/[ +()-]/g, '');
        ensure(
          !s.whatsapp || /^[1-9]\d{6,14}$/.test(s.whatsapp),
          'Use an international WhatsApp number with country code.',
        );
        ensure(
          !s.email || /^[^\s@?]+@[^\s@?]+\.[^\s@?]+$/.test(s.email),
          'Invalid contact email.',
        );
        ensure(
          s.demo || s.whatsapp,
          'Set a business WhatsApp number before leaving sample mode.',
        );
        put('settings', 'shop', s);
      } else ensure(false, 'Unknown action.', 404);
      return snapshot(true);
    });
  }
  return { snapshot, create, manage, close: () => db.close() };
}
