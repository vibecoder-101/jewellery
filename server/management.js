import { randomUUID } from 'node:crypto';
import { ensure, money, text } from './logic.js';
import { buyOnly, today, RENTAL_TIERS } from '../src/data/catalog.js';

export const stockActions = [
  'bulk',
  'hold',
  'release',
  'prices',
  'publish-usd',
];

function prices(product, input) {
  return {
    sale: money(input.sale, 0.01),
    deposit: buyOnly(product) ? 0 : money(input.deposit),
    rates: buyOnly(product)
      ? {}
      : Object.fromEntries(
          RENTAL_TIERS.map(({ id }) => [id, money(input.rates?.[id], 0.01)]),
        ),
  };
}

function validDate(d) {
  return (
    typeof d === 'string' &&
    /^\d{4}-\d\d-\d\d$/.test(d) &&
    Number.isFinite(Date.parse(d)) &&
    new Date(d).toISOString().startsWith(d)
  );
}

// Run under the same write lock as checkout. Never persist snapshot-only
// values (such as customer reservations) back into catalogue records.
export function changeStock(action, body, raw, snapshot) {
  const { settings, products } = snapshot;
  const rows = raw.filter((p) => !p.retired);
  const byId = new Map(rows.map((p) => [p.id, p]));
  const find = (id) => {
    ensure(byId.has(id), 'Product missing. Refresh the catalogue.', 409);
    return byId.get(id);
  };
  if (action === 'bulk') {
    ensure(
      Array.isArray(body.ids) &&
        body.ids.length &&
        body.ids.length <= rows.length &&
        new Set(body.ids).size === body.ids.length &&
        ['active', 'bestseller'].includes(body.field) &&
        typeof body.value === 'boolean',
      'Check the selected products.',
    );
    return {
      changes: body.ids.map((id) => ({
        ...find(id),
        [body.field]: body.value,
      })),
    };
  }
  if (action === 'prices') {
    ensure(
      body.currency === settings.currency &&
        Array.isArray(body.rows) &&
        body.rows.length &&
        new Set(body.rows.map((r) => r?.id)).size === body.rows.length,
      'Refresh and check the price list.',
      409,
    );
    const changes = body.rows.map((row) => {
      const product = find(row.id);
      ensure(
        row.sku === product.sku,
        'The product changed. Refresh pricing.',
        409,
      );
      const values = prices(product, row);
      return settings.currency === 'USD'
        ? { ...product, ...values }
        : { ...product, usdDraft: values };
    });
    return { changes };
  }
  if (action === 'publish-usd') {
    ensure(
      settings.currency === 'DKK' &&
        body.confirm === 'USD' &&
        rows.length &&
        rows.every((p) => p.usdDraft),
      'Save USD prices for every product first.',
      409,
    );
    const changes = rows.map(({ usdDraft, ...p }) => ({
      ...p,
      ...prices(p, usdDraft),
    }));
    return { changes, settings: { ...settings, currency: 'USD' } };
  }
  ensure(
    ['hold', 'release'].includes(action) && body.demo === settings.demo,
    'Refresh the current shop mode.',
    409,
  );
  const product = find(body.id);
  let holds = product.holds || [];
  if (action === 'release') {
    const remaining = holds.filter(
      (h) => h.demo !== body.demo || h.id !== body.holdId,
    );
    ensure(
      remaining.length < holds.length,
      'This hold has already been released.',
      409,
    );
    holds = remaining;
  } else {
    const { start, end, demo } = body;
    ensure(
      validDate(start) &&
        validDate(end) &&
        start >= today(settings.timeZone) &&
        end >= start,
      'Choose a valid hold period starting today or later.',
    );
    const current = products.find((p) => p.id === product.id);
    ensure(
      !current.bookedRanges.some(
        (r) => r.sale || (r.start <= end && r.end >= start),
      ),
      'This item is already reserved during those dates.',
      409,
    );
    holds = [
      ...holds,
      { id: randomUUID(), demo, start, end, reason: text(body.reason, 100) },
    ];
  }
  return { changes: [{ ...product, holds }] };
}
