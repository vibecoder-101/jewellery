import { DatabaseSync } from 'node:sqlite';
import {
  catalogueUpdate,
  catalogueVersion,
  studioUpdates,
} from './inventory.js';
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
    if (!list(catalogueVersion).length) {
      const hasStudioCovers = list('client-catalogue-v3').length > 0;
      if (hasStudioCovers || list('client-catalogue-v2').length) {
        for (const p of studioUpdates(list('product'), hasStudioCovers))
          put('product', p.id, p);
      } else {
        const { updated, retired, added } = catalogueUpdate(
          list('settings')[0] || defaults,
          list('product'),
          list('client-catalogue-v1').length > 0,
        );
        put('settings', 'shop', updated);
        for (const product of retired)
          put('product', product.id, {
            ...product,
            active: false,
            retired: true,
          });
        for (const product of added) put('product', product.id, product);
      }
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
      const { products, orders, settings } = snapshot(true);
      if (action === 'status' || action === 'payment') {
        const order = updateOrder(orders, action, b);
        put('order', order.id, order);
      } else if (action === 'product') {
        const product = validateProductPayload(
          b,
          products,
          settings.categories,
        );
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
