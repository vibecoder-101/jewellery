import { DatabaseSync } from 'node:sqlite';
import samples from './samples.json' with { type: 'json' };
import {
  defaults,
  ensure,
  buildSnapshot,
  validateAndBuildOrder,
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
    if (!list('settings').length) {
      put('settings', 'shop', defaults);
      samples.forEach((p) => put('product', p.id, p));
    }
  });
  function snapshot(admin = false) {
    const settings = list('settings')[0];
    const orders = list('order').reverse();
    const products = list('product');
    return buildSnapshot(settings, products, orders, admin);
  }
  function create(body) {
    return atomic(() => {
      const { products, settings } = snapshot(false);
      const order = validateAndBuildOrder(body, products, settings);
      put('order', order.id, order);
      return { id: order.id };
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
