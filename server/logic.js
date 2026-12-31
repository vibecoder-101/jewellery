import { suites } from '../src/components/pairings.js';
import { reconcile } from './reconcile.js';
import { settlement, orderAmounts } from '../src/data/settlement.js';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import {
  today,
  zones,
  quote,
  RENTAL_TIERS,
  buyOnly,
  CATEGORIES,
  getRentalWindow,
} from '../src/data/catalog.js';

export const defaults = {
  whatsapp: '',
  email: '',
  demo: true,
  about:
    'Aabharana Closet brings Indian jewellery to celebrations across the US. Choose a single piece or a coordinated set to rent or keep.',
  reviews: '',
  rental:
    'Select the first day you will wear your jewellery. Rentals run for the selected number of calendar days. We arrange handover with you before confirmation.',
  refund:
    'A refundable deposit applies to rentals only. We inspect returned jewellery and contact you about the refund and any missing or damaged pieces. Confirm the refund timeframe before payment.',
  cancellation:
    'Contact us with your order reference as soon as plans change. We will confirm cancellation and any applicable refund in writing.',
  returns:
    'Return rented pieces with their accessories on the date shown in your booking. For a purchase return, contact us with your order reference for return instructions.',
  hero: '/images/kempu-banner.webp',
  heritage: '/images/studio-36.webp',
};

export const imageTypes = {
  jpg: 'image/jpeg',
  webp: 'image/webp',
  png: 'image/png',
};

export function rangeOf(line) {
  return line.mode === 'buy'
    ? { sale: true }
    : {
        start: line.date,
        end: getRentalWindow(line.date, line.days).returnDate,
      };
}

export function ensure(ok, message, status = 400) {
  if (!ok) throw Object.assign(Error(message), { status });
}

export function text(value, max = 200, required = true) {
  ensure(
    typeof value === 'string' &&
      value.length <= max &&
      (!required || value.trim()),
    'Check the required text fields.',
  );
  return value.trim();
}

export function money(n, min = 0) {
  ensure(
    Number.isFinite(n) &&
      n >= min &&
      n <= 10000000 &&
      Math.round(n * 100) / 100 === n,
    'Enter valid prices with at most two decimals.',
  );
  return n;
}

export function photo(path) {
  if (
    typeof path === 'string' &&
    /^\/(images|media)\/[\w-]+\.(png|webp|jpg|jpeg)$/.test(path)
  ) {
    return path;
  }
  if (
    typeof path === 'string' &&
    path.startsWith('https://') &&
    path.length <= 500
  ) {
    try {
      const url = new URL(path);
      if (
        url.protocol === 'https:' &&
        url.hostname.endsWith('.public.blob.vercel-storage.com') &&
        /\.(png|webp|jpg|jpeg)$/i.test(url.pathname)
      ) {
        return path;
      }
    } catch {
      // fall through to validation error
    }
  }
  ensure(false, 'Choose a product photo.');
}

export function detectImageExt(data) {
  if (!data || data.length < 12) return null;
  if (data.subarray(0, 3).toString('hex') === 'ffd8ff') return 'jpg';
  if (data.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'png';
  if (
    data.toString('ascii', 0, 4) === 'RIFF' &&
    data.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

export function isValidAdminKey(authHeader, expectedKey) {
  if (
    !expectedKey ||
    typeof authHeader !== 'string' ||
    !authHeader.startsWith('Bearer ')
  ) {
    return false;
  }
  const provided = Buffer.from(authHeader.slice(7));
  const expected = Buffer.from(expectedKey);
  if (provided.length !== expected.length) return false;
  return timingSafeEqual(provided, expected);
}

export function escapeHtml(s) {
  return String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

// Existing databases may have older model flags. Match the actual catalogue
// reference, and offer the new portrait once unless a gallery was edited.
const portraits = {
  'ac-nakshi': 36,
  'ac-antique': 10,
  'ac-matt': 35,
  'ac-kasu-flower': 11,
  'ac-peacock-long': 30,
};
function gallery(p) {
  const photos = p.photos ?? [p.image, p.model && p.backImage].filter(Boolean);
  const n = portraits[p.id];
  if (p.editorialReviewed || !n || p.image !== '/images/studio-' + n + '.webp')
    return photos;
  const portrait = '/images/worn-' + n + '.webp';
  return photos.includes(portrait)
    ? photos
    : [photos[0], portrait, ...photos.slice(1)];
}
export function buildSnapshot(settings, rawProducts, rawOrders, admin = false) {
  settings = {
    ...settings,
    categories: settings.categories ?? CATEGORIES.slice(1),
    timeZone:
      settings.timeZone ??
      (settings.demo ? 'America/New_York' : 'Europe/Copenhagen'),
    currency: settings.currency ?? 'DKK',
    paymentMethods: settings.paymentMethods ?? ['PayPal', 'PhonePe'],
    about:
      settings.about === defaults.about.replace('across the US', 'in Denmark')
        ? defaults.about
        : settings.about,
  };
  const orders = rawOrders
    .filter((order) => (order.demo ?? true) === settings.demo)
    .slice();
  const products = rawProducts.map(({ holds = [], usdDraft, ...p }) => {
    const visibleHolds = holds.filter((h) => h.demo === settings.demo);
    return {
      ...p,
      currency: settings.currency,
      timeZone: settings.timeZone,
      ...(admin && { holds: visibleHolds, usdDraft }),
      model: suites.some(
        (s) =>
          s.main === p.id && p.image === '/images/studio-' + s.photo + '.webp',
      ),
      photos: gallery(p),
      bookedRanges: visibleHolds.map(({ start, end }) => ({ start, end })),
    };
  });

  const byId = new Map(products.map((p) => [p.id, p]));
  for (const order of orders) {
    if (order.status === 'cancelled') continue;
    for (const line of order.items) {
      if (order.status === 'completed' && line.mode === 'rent') continue;
      const range = rangeOf(line);
      for (const id of line.ids) {
        const target = byId.get(id);
        if (target) target.bookedRanges.push(range);
      }
    }
  }
  return {
    products: admin ? products : products.filter((p) => p.active),
    settings,
    ...(admin ? { orders } : {}),
  };
}

// Check retries inside the inventory transaction, before checking availability.
export function prepareCheckout(body, snapshot, owner = null) {
  const { requestId } = body;
  ensure(
    body.termsAccepted === true,
    'Please agree to the terms and conditions.',
  );
  ensure(
    typeof requestId === 'string' &&
      /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(requestId),
    'Invalid checkout reference.',
  );
  ensure(
    body.demo === snapshot.settings.demo,
    'Shop mode changed. Refresh and check your order.',
    409,
  );
  const fingerprint = createHash('sha256')
    .update(JSON.stringify(body))
    .digest('hex');
  const previous = snapshot.orders.find((o) => o.requestId === requestId);
  if (previous) {
    ensure(
      (previous.owner ?? null) === owner &&
        previous.fingerprint === fingerprint &&
        previous.status !== 'cancelled',
      'Checkout reference already used. Review the order before retrying.',
      409,
    );
    return { order: previous, replay: true };
  }
  const order = validateAndBuildOrder(
    body,
    snapshot.products.filter((p) => p.active),
    snapshot.settings,
  );
  return {
    order: { ...order, owner, requestId, fingerprint, payments: [] },
    replay: false,
  };
}
export function receipt(order) {
  return {
    id: order.id,
    ...(order.paymentPreference && {
      paymentPreference: order.paymentPreference,
    }),
    ...orderAmounts(order.items),
  };
}
export function updateOrder(orders, action, body) {
  const order = orders.find((o) => o.id === body.id);
  ensure(order, 'Order not found in this shop mode.', 409);
  if (action === 'fulfillment') {
    ensure(order.status !== 'cancelled', 'This order was cancelled.', 409);
    ensure(
      ['arranging', 'pickup', 'shipped', 'delivered'].includes(body.stage),
      'Choose a delivery status.',
    );
    order.fulfillment = {
      stage: body.stage,
      tracking:
        body.stage === 'shipped' || body.stage === 'delivered'
          ? text(body.tracking ?? '', 120, false)
          : '',
      note: text(body.note ?? '', 800, false),
    };
    return order;
  }
  if (action === 'status') {
    ensure(
      ['pending', 'confirmed'].includes(order.status) &&
        ['confirmed', 'completed', 'cancelled'].includes(body.status) &&
        order.status !== body.status,
      'This order cannot be changed.',
      409,
    );
    ensure(
      !order.pendingEvents?.some(
        (e) =>
          (e.type === 'refund' && body.status === 'completed') ||
          (e.type === 'deposit' && body.status === 'cancelled'),
      ),
      'Pending payment event conflicts with this change.',
      409,
    );
    order.status = body.status;
    reconcile(order);
  } else {
    ensure(
      !order.pendingEvents?.length &&
        !order.payments?.some((p) => p.method === 'adapter'),
      'This payment is managed by the payment adapter.',
      409,
    );
    const summary = settlement(order);
    ensure(
      action === 'payment' &&
        summary.action &&
        body.type === summary.action &&
        body.amount === summary.amount &&
        body.currency === summary.currency,
      'Payment details changed. Refresh the order.',
      409,
    );
    ensure(
      ['', 'PayPal', 'PhonePe', 'Cash', 'Bank transfer', 'Other'].includes(
        body.channel ?? '',
      ),
      'Unknown payment method.',
    );
    const entry = {
      channel: body.channel || '',
      reference: text(body.reference ?? '', 120, false),
      type: summary.action,
      amount: summary.amount,
      currency: summary.currency,
      method: 'manual',
      recordedAt: new Date().toISOString(),
    };
    order.payments = [...(order.payments || []), entry];
  }
  return order;
}

export function validateAndBuildOrder(body, products, settings) {
  const customer = text(body.customer, 100);
  const contact = text(body.contact, 150);
  const paymentPreference = body.paymentPreference ?? '';
  ensure(
    ['', ...(settings.paymentMethods ?? ['PayPal', 'PhonePe'])].includes(
      paymentPreference,
    ),
    'Check the payment preference.',
  );
  ensure(
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) ||
      (/^\+?[0-9 ()-]{7,25}$/.test(contact) &&
        /^\d{7,15}$/.test(contact.replace(/\D/g, ''))),
    'Enter a phone number or email.',
  );
  ensure(
    Array.isArray(body.items) &&
      body.items.length > 0 &&
      body.items.length <= 30,
    'Check the bag contents.',
  );
  ensure(
    body.demo === settings.demo,
    'Shop mode changed. Refresh and check your order.',
    409,
  );
  const items = [];
  const working = products.map((p) => ({
    ...p,
    bookedRanges: [...(p.bookedRanges || [])],
  }));
  const byId = new Map(working.map((p) => [p.id, p]));

  for (const entry of body.items) {
    ensure(
      entry &&
        typeof entry.id === 'string' &&
        (entry.mode !== 'buy' || (entry.days === 1 && entry.date === '')),
      'Invalid order line.',
    );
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
          date >= today(settings.timeZone) &&
          date < '9999-01-01' &&
          !isNaN(Date.parse(date)) &&
          new Date(date).toISOString().startsWith(date),
        'Choose a valid rental date.',
      );
    }
    ensure(
      !(mode === 'rent' && buyOnly(byId.get(id))),
      'Black Beads are available for purchase only.',
    );
    const line = quote(working, id, set, mode, date, days);
    ensure(
      line?.open,
      'This selection is no longer available. Check your dates or overlapping items.',
      409,
    );
    ensure(
      (entry.currency ?? 'DKK') === line.currency &&
        entry.fee === line.fee &&
        entry.deposit === line.deposit &&
        JSON.stringify(entry.ids) === JSON.stringify(line.ids),
      'The selection or price changed. Please remove it and add it again.',
      409,
    );
    items.push(line);
    // Check additional bag lines against this line before saving the order.
    for (const key of line.ids) {
      const target = byId.get(key);
      if (target) target.bookedRanges.push(rangeOf(line));
    }
  }

  const ref = randomUUID();
  return {
    id: ref,
    demo: settings.demo,
    customer,
    contact,
    paymentPreference,
    items,
    status: 'pending',
    created: new Date().toISOString(),
  };
}

export function changeCategories(settings, products, body) {
  const categories = settings.categories ?? CATEGORIES.slice(1);
  const existing = categories.find((c) => c.id === body.id);
  ensure(!body.id || existing, 'Category missing.', 409);
  ensure(
    body.remove === undefined || typeof body.remove === 'boolean',
    'Invalid category action.',
  );
  if (body.remove) {
    ensure(
      existing &&
        existing.id.startsWith('cat-') &&
        !products.some(
          (p) => p.category === existing.id || p.setCategory === existing.id,
        ),
      'Only empty custom categories can be removed.',
      409,
    );
    return {
      ...settings,
      categories: categories.filter((c) => c !== existing),
    };
  }
  const label = text(body.label, 48).replace(/\s+/g, ' ');
  ensure(
    !categories.some(
      (c) => c !== existing && c.label.toLowerCase() === label.toLowerCase(),
    ) &&
      ![
        'all',
        'view all',
        'all jewellery',
        'wishlist',
        'short harams',
        'long harams',
        'necklace sets',
        'combo sets',
      ].includes(label.toLowerCase()),
    'Category name already in use.',
    409,
  );
  return {
    ...settings,
    categories: existing
      ? categories.map((c) => (c === existing ? { ...c, label } : c))
      : [...categories, { id: 'cat-' + randomUUID(), label }],
  };
}

export function validateProductPayload(b, products, categories = CATEGORIES) {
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
    categories.some((c) => c.id === b.category && c.id !== 'all'),
    'Select a category.',
  );
  ensure(
    Array.isArray(b.members) &&
      b.members.length <= 30 &&
      new Set(b.members).size === b.members.length &&
      b.members.every((m) => m !== id && products.some((p) => p.id === m)),
    'Check the set contents.',
  );
  ensure(
    typeof b.active === 'boolean' && typeof b.bestseller === 'boolean',
    'Check product visibility.',
  );
  ensure(
    Array.isArray(b.occasion) && b.occasion.length <= 40,
    'Check occasions.',
  );
  const purchaseOnly = buyOnly(b);
  ensure(
    !purchaseOnly ||
      (!b.members.length && !products.some((p) => p.members?.includes(id))),
    'Black Beads are sold individually. Remove the piece from sets first.',
  );
  ensure(
    !b.members.some((key) => buyOnly(products.find((p) => p.id === key))),
    'Black Beads cannot be added to rental sets.',
  );
  const rates = purchaseOnly
    ? {}
    : Object.fromEntries(
        RENTAL_TIERS.map((t) => [t.id, money(b.rates?.[t.id], 0.01)]),
      );
  const images = b.photos ?? [b.image];
  ensure(
    Array.isArray(images) && images.length > 0 && images.length <= 30,
    'Add at least one product photo.',
  );
  const photos = [...new Set(images.map(photo))];
  const setCategory = b.members.length
    ? (b.setCategory ?? old?.setCategory ?? '')
    : '';
  ensure(
    setCategory === '' ||
      categories.some(
        (c) => c.id === setCategory && c.id !== 'all' && c.id !== 'black-beads',
      ),
    'Select a valid category for the complete set.',
  );
  const setPhotos = b.members.length
    ? (b.setPhotos ?? old?.setPhotos ?? [])
    : [];
  ensure(
    Array.isArray(setPhotos) && setPhotos.length <= 30,
    'Use up to 30 set photos.',
  );
  return {
    id,
    sku,
    name: text(b.name),
    story: text(b.story, 2000),
    origin: text(b.origin ?? '', 120, false),
    region: text(b.region),
    category: b.category,
    subcategory: text(b.subcategory),
    craft: text(b.craft),
    occasion: b.occasion.map((o) => text(o, 60)),
    weightGrams: money(b.weightGrams),
    image: photos[0],
    editorialReviewed: true,
    photos,
    alsoBridal:
      b.alsoBridal === true &&
      b.category !== 'bridal' &&
      !b.members.length &&
      !purchaseOnly,
    setCategory,
    setPhotos: [...new Set(setPhotos.map(photo))],
    model: !!old?.model && old.image === photos[0],
    rates,
    sale: money(b.sale, 0.01),
    deposit: purchaseOnly ? 0 : money(b.deposit),
    members: [...new Set(b.members)],
    active: !!b.active,
    bestseller: !!b.bestseller,
  };
}

export function validateSettingsPayload(b, settings = {}) {
  ensure(typeof b.demo === 'boolean', 'Choose a valid shop mode.');
  const s = {
    categories: settings.categories ?? CATEGORIES.slice(1),
    currency: settings.currency ?? 'DKK',
    timeZone: b.timeZone ?? settings.timeZone ?? 'America/New_York',
    paymentMethods: b.paymentMethods ??
      settings.paymentMethods ?? ['PayPal', 'PhonePe'],
  };
  ensure(
    typeof s.timeZone === 'string' && Object.hasOwn(zones, s.timeZone),
    'Choose a store time zone.',
  );
  ensure(
    Array.isArray(s.paymentMethods) &&
      new Set(s.paymentMethods).size === s.paymentMethods.length &&
      s.paymentMethods.every((method) =>
        ['PayPal', 'PhonePe'].includes(method),
      ),
    'Check the payment preferences.',
  );
  for (const k of Object.keys(defaults)) {
    s[k] =
      k === 'demo'
        ? !!b[k]
        : ['hero', 'heritage'].includes(k)
          ? photo(b[k])
          : text(b[k], 5000, !['email', 'whatsapp', 'reviews'].includes(k));
  }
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
  return s;
}

export function saveProduct(body, raw, snapshot) {
  ensure(
    (body.currency ?? 'DKK') === snapshot.settings.currency,
    'Store currency changed. Reload before editing.',
    409,
  );
  const next = validateProductPayload(
    body,
    snapshot.products,
    snapshot.settings.categories,
  );
  const previous = raw.find((p) => p.id === next.id);
  if (previous?.holds) next.holds = previous.holds;
  if (previous?.usdDraft && buyOnly(previous) === buyOnly(next))
    next.usdDraft = previous.usdDraft;
  return next;
}
