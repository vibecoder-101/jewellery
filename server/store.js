import { DatabaseSync } from 'node:sqlite';
import { catalogueUpdate } from './inventory.js';
import {
  defaults,
  ensure,
  buildSnapshot,
  prepareCheckout,
  receipt,
  updateOrder,
  validateProductPayload,
  validateSettingsPayload,
} from './logic.js';

export { ensure };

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
    if (!list('client-catalogue-v1').length) {
      const { updated, retired, added } = catalogueUpdate(
        list('settings')[0] || defaults,
        list('product'),
      );
      put('settings', 'shop', updated);
      for (const product of retired)
        put('product', product.id, {
          ...product,
          active: false,
          retired: true,
        });
      for (const product of added) put('product', product.id, product);
      put('client-catalogue-v1', 'applied', true);
    }
  });
  function snapshot(admin = false) {
    const settings = list('settings')[0];
    const orders = list('order').reverse();
    const products = list('product').filter((p) => !p.retired);
    return buildSnapshot(settings, products, orders, admin);
  }
  function create(body) {
    return atomic(() => {
      const { order, replay } = prepareCheckout(body, snapshot(true));
      if (!replay) put('order', order.id, order);
      return receipt(order);
    });
  }
  function manage(action, b) {
    return atomic(() => {
      const { products, orders } = snapshot(true);
      if (action === 'status' || action === 'payment') {
        const order = updateOrder(orders, action, b);
        put('order', order.id, order);
      } else if (action === 'product') {
        const product = validateProductPayload(b, products);
        put('product', product.id, product);
      } else if (action === 'settings') {
        put('settings', 'shop', validateSettingsPayload(b));
      } else {
        ensure(false, 'Unknown action.', 404);
      }
      return snapshot(true);
    });
  }
  return { snapshot, create, manage, close: () => db.close() };
}
