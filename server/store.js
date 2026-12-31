import { stockActions, changeStock } from './management.js';
import { DatabaseSync } from 'node:sqlite';
import { catalogueMigration, catalogueVersion } from './inventory.js';
import { cartKey, checkoutCart } from './accounts.js';
import { acceptNotification } from './webhook.js';
import {
  changeCategories,
  defaults,
  ensure,
  buildSnapshot,
  prepareCheckout,
  receipt,
  updateOrder,
  saveProduct,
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
    if (!list(catalogueVersion).length) {
      const version =
        [4, 3, 2, 1].find((v) => list('client-catalogue-v' + v).length) ?? 0;
      const { updated, retired, added, changed } = catalogueMigration(
        list('settings')[0] || defaults,
        list('product'),
        version,
      );
      put('settings', 'shop', updated);
      for (const product of retired)
        put('product', product.id, {
          ...product,
          active: false,
          retired: true,
        });
      for (const product of [...added, ...changed])
        put('product', product.id, product);
      put(catalogueVersion, 'applied', true);
    }
  });
  function snapshot(admin = false) {
    const settings = list('settings')[0];
    const orders = list('order').reverse();
    const products = list('product').filter((p) => !p.retired);
    return buildSnapshot(settings, products, orders, admin);
  }
  const lookup = db.prepare('SELECT data FROM records WHERE kind=? AND id=?');
  const readPrivate = (id) =>
    JSON.parse(lookup.get('private', id)?.data ?? 'null');
  function changePrivate(id, fn) {
    return atomic(() => {
      const next = fn(readPrivate(id));
      if (next === null)
        db.prepare("DELETE FROM records WHERE kind='private' AND id=?").run(id);
      else put('private', id, next);
      return next;
    });
  }
  function notify(event) {
    return atomic(() => {
      const order = JSON.parse(
        lookup.get('order', event.orderId)?.data ?? 'null',
      );
      const key = 'event:' + event.demo + ':' + event.eventId;
      const binding = 'payment:' + event.demo + ':' + event.paymentId;
      const result = acceptNotification(
        order,
        event,
        readPrivate(key),
        readPrivate(binding),
      );
      put('private', key, event);
      put('private', binding, event.orderId);
      put('order', order.id, order);
      return result;
    });
  }
  function create(body, owner = null) {
    return atomic(() => {
      const { order, replay } = prepareCheckout(body, snapshot(true), owner);
      if (owner && !replay) {
        const key = cartKey(owner, body.demo);
        put('private', key, checkoutCart(readPrivate(key), body));
      }
      if (!replay) put('order', order.id, order);
      return receipt(order);
    });
  }
  function manage(action, b) {
    return atomic(() => {
      const current = snapshot(true);
      const { products, orders, settings } = current;
      if (['status', 'payment', 'fulfillment'].includes(action)) {
        const order = updateOrder(orders, action, b);
        put('order', order.id, order);
      } else if (stockActions.includes(action)) {
        const result = changeStock(action, b, list('product'), current);
        for (const p of result.changes) put('product', p.id, p);
        if (result.settings) put('settings', 'shop', result.settings);
      } else if (action === 'product') {
        const product = saveProduct(b, list('product'), current);
        put('product', product.id, product);
      } else if (action === 'category') {
        put('settings', 'shop', changeCategories(settings, products, b));
      } else if (action === 'settings') {
        put('settings', 'shop', validateSettingsPayload(b, settings));
      } else {
        ensure(false, 'Unknown action.', 404);
      }
      return snapshot(true);
    });
  }
  return {
    history: (owner, demo) =>
      list('order')
        .reverse()
        .filter((o) => o.owner === owner && o.demo === demo),
    snapshot,
    create,
    manage,
    notify,
    readPrivate,
    changePrivate,
    close: () => db.close(),
  };
}
