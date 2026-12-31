import {
  getRentalWindow,
  formatMoney,
  setName,
  setPhoto,
} from '../data/catalog';
import { settlement } from '../data/settlement';

export const dayLabel = (iso, opts = { month: 'short', day: 'numeric' }) =>
  new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', {
    ...opts,
    timeZone: 'UTC',
  });
export const placed = (order, zone) =>
  new Date(order.created).toLocaleDateString('sv-SE', { timeZone: zone });
export const contactKey = (order) =>
  order.owner || order.contact.trim().toLowerCase();
export const matches = (query, ...values) =>
  values.join(' ').toLowerCase().includes(query.trim().toLowerCase());

// Keep past orders in their original currency even after the USD launch.
export function totals(orders, field, currency) {
  const sums = new Map();
  for (const order of orders) {
    const s = settlement(order);
    const amount = field(s, order);
    if (amount) sums.set(s.currency, (sums.get(s.currency) || 0) + amount);
  }
  return (
    [...sums]
      .map(([unit, value]) => formatMoney(value / 100, unit))
      .join(' + ') || formatMoney(0, currency)
  );
}

export function schedule(orders) {
  return orders
    .filter((o) => ['pending', 'confirmed'].includes(o.status))
    .flatMap((order) =>
      order.items
        .filter((line) => line.mode === 'rent')
        .map((line) => ({
          order,
          line,
          start: line.date,
          end: getRentalWindow(line.date, line.days).returnDate,
        })),
    )
    .sort((a, b) => a.start.localeCompare(b.start));
}

export function inCategory(p, id) {
  return (
    id === 'all' ||
    p.category === id ||
    p.setCategory === id ||
    (id === 'bridal' && p.alsoBridal)
  );
}
// The calendar and price sheet operate on physical pieces, including set components.
export function stockInCategory(products, category) {
  if (category === 'all') return products;
  const members = new Set(
    products
      .filter((p) => p.setCategory === category)
      .flatMap((p) => p.members),
  );
  return products.filter((p) => inCategory(p, category) || members.has(p.id));
}
export function listings(products, id) {
  const byId = new Map(products.map((p) => [p.id, p]));
  return products
    .filter((p) => inCategory(p, id))
    .map((product) => {
      if (!product.setCategory || product.setCategory !== id) return product;
      const pieces = [product, ...product.members.map((key) => byId.get(key))];
      return {
        ...product,
        product,
        name: setName(product),
        image: setPhoto(product),
        category: id,
        active: pieces.every((p) => p?.active),
        bookedRanges: pieces.flatMap((p) => p?.bookedRanges || []),
        rates: { 1: pieces.reduce((sum, p) => sum + (p?.rates[1] || 0), 0) },
        sale: pieces.reduce((sum, p) => sum + (p?.sale || 0), 0),
      };
    });
}

export function exportCsv(name, rows) {
  const escape = (value) => {
    const cell = String(value ?? '');
    return (
      '"' +
      (/^\s*[=+@-]/.test(cell) ? "'" : '') +
      cell.replaceAll('"', '""') +
      '"'
    );
  };
  const csv = rows.map((row) => row.map(escape).join(',')).join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(
    new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }),
  );
  link.download = name + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
