import { stockActions, changeStock } from './management.js';
import { Pool } from 'pg';
import { attachDatabasePool } from '@vercel/functions';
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

// Stable 64-bit key for transaction-scoped advisory locks preventing double-bookings
const SHOP_LOCK_KEY = 7391042851;

let poolInstance = null;
let schemaReady = null;

function getDatabaseUrl() {
  return (
    process.env.DATABASE_URL_POOLED ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL ||
    ''
  );
}

export function isPostgresConfigured() {
  return Boolean(getDatabaseUrl());
}

function getPool() {
  if (poolInstance) return poolInstance;
  const connectionString = getDatabaseUrl();
  ensure(
    connectionString,
    'Database is not configured. Set DATABASE_URL in Vercel environment variables.',
    503,
  );
  const parsed = new URL(connectionString);
  const isLocal =
    parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  // Keep TLS verification mandatory for remote stores. pg's URL options
  // otherwise replace the explicit ssl configuration below.
  for (const param of ['sslmode', 'ssl', 'sslrootcert', 'sslkey', 'sslcert'])
    parsed.searchParams.delete(param);
  const ssl = isLocal
    ? undefined
    : {
        rejectUnauthorized: true,
        ...(process.env.DATABASE_CA_CERT
          ? { ca: process.env.DATABASE_CA_CERT.replaceAll('\\n', '\n') }
          : {}),
      };

  const pool = new Pool({
    connectionString: parsed.toString(),
    max: 5,
    idleTimeoutMillis: 15000,
    connectionTimeoutMillis: 10000,
    ...(ssl ? { ssl } : {}),
  });
  attachDatabasePool(pool);
  poolInstance = pool;
  return pool;
}

async function withTransaction(fn) {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock($1)', [SHOP_LOCK_KEY]);
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

async function ensureSchemaAndSeed() {
  if (!schemaReady) {
    schemaReady = withTransaction(async (client) => {
      await client.query(`
        CREATE TABLE IF NOT EXISTS shop_settings (
          id TEXT PRIMARY KEY CHECK (id = 'shop'),
          data JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );

        CREATE TABLE IF NOT EXISTS shop_products (
          id TEXT PRIMARY KEY,
          sku TEXT NOT NULL,
          position INTEGER NOT NULL DEFAULT 0,
          active BOOLEAN NOT NULL DEFAULT true,
          data JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );

        CREATE UNIQUE INDEX IF NOT EXISTS shop_products_sku_lower_idx
          ON shop_products (lower(sku));

        CREATE INDEX IF NOT EXISTS shop_products_active_pos_idx
          ON shop_products (active, position);

        CREATE TABLE IF NOT EXISTS shop_orders (
          id TEXT PRIMARY KEY,
          demo BOOLEAN NOT NULL DEFAULT true,
          status TEXT NOT NULL CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
          customer TEXT NOT NULL,
          contact TEXT NOT NULL,
          items JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );

        ALTER TABLE shop_orders ADD COLUMN IF NOT EXISTS payments JSONB NOT NULL DEFAULT '[]'::jsonb,
          ADD COLUMN IF NOT EXISTS request_id TEXT,
          ADD COLUMN IF NOT EXISTS fingerprint TEXT,
          ADD COLUMN IF NOT EXISTS payment_preference TEXT, ADD COLUMN IF NOT EXISTS fulfillment JSONB;
        CREATE UNIQUE INDEX IF NOT EXISTS shop_checkout_idx ON shop_orders (demo,request_id) WHERE request_id IS NOT NULL;
        ALTER TABLE shop_orders ADD COLUMN IF NOT EXISTS owner_id TEXT,
          ADD COLUMN IF NOT EXISTS pending_events JSONB NOT NULL DEFAULT '[]'::jsonb;
        CREATE INDEX IF NOT EXISTS shop_owner_idx ON shop_orders(owner_id,demo);
        CREATE TABLE IF NOT EXISTS shop_private(id TEXT PRIMARY KEY,data JSONB NOT NULL);
        ALTER TABLE shop_private ENABLE ROW LEVEL SECURITY;

        CREATE INDEX IF NOT EXISTS shop_orders_demo_created_idx
          ON shop_orders (demo, created_at DESC);

        CREATE INDEX IF NOT EXISTS shop_orders_active_status_idx
          ON shop_orders (demo, status)
          WHERE status <> 'cancelled';

        -- Block public PostgREST access on Supabase; server connects as table owner.
        ALTER TABLE shop_settings ENABLE ROW LEVEL SECURITY;
        ALTER TABLE shop_products ENABLE ROW LEVEL SECURITY;
        ALTER TABLE shop_orders ENABLE ROW LEVEL SECURITY;
      `);

      await client.query(
        'CREATE TABLE IF NOT EXISTS closet_migrations (id TEXT PRIMARY KEY)',
      );
      await client.query(
        'ALTER TABLE closet_migrations ENABLE ROW LEVEL SECURITY',
      );
      const applied = await client.query(
        'INSERT INTO closet_migrations (id) VALUES ($1) ON CONFLICT DO NOTHING RETURNING id',
        [catalogueVersion],
      );
      if (applied.rowCount) {
        const settings =
          (await client.query("SELECT data FROM shop_settings WHERE id='shop'"))
            .rows[0]?.data || defaults;
        const products = (
          await client.query('SELECT data FROM shop_products')
        ).rows.map((r) => r.data);
        const previous = await client.query(
          "SELECT id FROM closet_migrations WHERE id IN ('client-catalogue-v1','client-catalogue-v2','client-catalogue-v3','client-catalogue-v4') ORDER BY id DESC LIMIT 1",
        );
        const version = Number(previous.rows[0]?.id.slice(-1) ?? 0);
        const { updated, retired, added, changed } = catalogueMigration(
          settings,
          products,
          version,
        );
        for (const p of changed)
          await client.query(
            'UPDATE shop_products SET data=$1::jsonb WHERE id=$2',
            [JSON.stringify(p), p.id],
          );
        await client.query(
          "INSERT INTO shop_settings(id,data) VALUES ('shop',$1::jsonb) ON CONFLICT(id) DO UPDATE SET data=excluded.data",
          [JSON.stringify(updated)],
        );
        for (const p of retired)
          await client.query(
            'UPDATE shop_products SET active=false,data=$1::jsonb WHERE id=$2',
            [JSON.stringify({ ...p, active: false, retired: true }), p.id],
          );
        const {
          rows: [{ position }],
        } = await client.query(
          'SELECT COALESCE(MAX(position), -1) + 1 AS position FROM shop_products',
        );
        for (let i = 0; i < added.length; i++) {
          const p = added[i];
          await client.query(
            `INSERT INTO shop_products (id, sku, position, active, data)
             VALUES ($1, $2, $3, $4, $5::jsonb)
             ON CONFLICT (id) DO NOTHING`,
            [p.id, p.sku, position + i, Boolean(p.active), JSON.stringify(p)],
          );
        }
      }
    }).catch((err) => {
      schemaReady = null;
      throw err;
    });
  }
  await schemaReady;
}

async function readAll(client, admin = true) {
  // Run sequentially so a single transaction Client never queues concurrent queries (pg@9 safe)
  const settingsRes = await client.query(
    'SELECT data FROM shop_settings WHERE id = $1',
    ['shop'],
  );
  const productsRes = await client.query(
    "SELECT data FROM shop_products WHERE NOT (data ? 'retired') ORDER BY position ASC, created_at ASC",
  );
  const ordersRes = await client.query(
    `SELECT demo,status,items${admin ? ', id, customer, contact, fulfillment, payment_preference, created_at, request_id, fingerprint, payments, owner_id, pending_events' : ''}
     FROM shop_orders WHERE demo = $1 ${admin ? '' : "AND status <> 'cancelled'"}
     ORDER BY created_at DESC`,
    [settingsRes.rows[0]?.data.demo ?? true],
  );
  const settings = settingsRes.rows[0]?.data || defaults;
  const products = productsRes.rows.map((r) => r.data);
  const orders = ordersRes.rows.map((r) => ({
    id: r.id,
    demo: r.demo,
    status: r.status,
    customer: r.customer,
    contact: r.contact,
    fulfillment: r.fulfillment,
    paymentPreference: r.payment_preference,
    items: r.items,
    requestId: r.request_id,
    fingerprint: r.fingerprint,
    payments: r.payments,
    owner: r.owner_id,
    pendingEvents: r.pending_events,
    created:
      r.created_at instanceof Date
        ? r.created_at.toISOString()
        : String(r.created_at),
  }));
  return { settings, products, orders };
}

export async function pgSnapshot(admin = false) {
  await ensureSchemaAndSeed();
  const { settings, products, orders } = await readAll(getPool(), admin);
  return buildSnapshot(settings, products, orders, admin);
}

async function getPrivate(client, id) {
  return (
    (await client.query('SELECT data FROM shop_private WHERE id=$1', [id]))
      .rows[0]?.data ?? null
  );
}
async function setPrivate(client, id, data) {
  if (data === null)
    await client.query('DELETE FROM shop_private WHERE id=$1', [id]);
  else
    await client.query(
      'INSERT INTO shop_private VALUES ($1,$2::jsonb) ON CONFLICT(id) DO UPDATE SET data=excluded.data',
      [id, JSON.stringify(data)],
    );
}
export const accountStore = {
  snapshot: pgSnapshot,
  async history(id, demo) {
    const result = await getPool().query(
      'SELECT id,created_at AS created,status,items,payments,fulfillment FROM shop_orders WHERE owner_id=$1 AND demo=$2 ORDER BY created_at DESC',
      [id, demo],
    );
    return result.rows;
  },
  async readPrivate(id) {
    await ensureSchemaAndSeed();
    return getPrivate(getPool(), id);
  },
  async changePrivate(id, fn) {
    await ensureSchemaAndSeed();
    return withTransaction(async (client) => {
      const next = fn(await getPrivate(client, id));
      await setPrivate(client, id, next);
      return next;
    });
  },
};
export async function pgNotify(event) {
  await ensureSchemaAndSeed();
  return withTransaction(async (client) => {
    const order = (
      await client.query(
        'SELECT id,items,demo,status,payments,pending_events AS "pendingEvents" FROM shop_orders WHERE id=$1 FOR UPDATE',
        [event.orderId],
      )
    ).rows[0];
    const key = 'event:' + event.demo + ':' + event.eventId;
    const binding = 'payment:' + event.demo + ':' + event.paymentId;
    const result = acceptNotification(
      order,
      event,
      await getPrivate(client, key),
      await getPrivate(client, binding),
    );
    await setPrivate(client, key, event);
    await setPrivate(client, binding, event.orderId);
    await client.query(
      'UPDATE shop_orders SET payments=$2::jsonb,pending_events=$3::jsonb,updated_at=now() WHERE id=$1',
      [
        order.id,
        JSON.stringify(order.payments),
        JSON.stringify(order.pendingEvents),
      ],
    );
    return result;
  });
}
export async function pgCreateOrder(body, owner = null) {
  await ensureSchemaAndSeed();
  return withTransaction(async (client) => {
    const { settings, products, orders } = await readAll(client);
    const { order, replay } = prepareCheckout(
      body,
      buildSnapshot(settings, products, orders, true),
      owner,
    );
    if (replay) return receipt(order);
    if (owner) {
      const key = cartKey(owner, body.demo);
      await setPrivate(
        client,
        key,
        checkoutCart(await getPrivate(client, key), body),
      );
    }
    await client.query(
      `INSERT INTO shop_orders (id, demo, status, customer, contact, items, created_at, request_id, fingerprint,owner_id,payment_preference)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::timestamptz,$8,$9,$10,$11)`,
      [
        order.id,
        order.demo,
        order.status,
        order.customer,
        order.contact,
        JSON.stringify(order.items),
        order.created,
        order.requestId,
        order.fingerprint,
        owner,
        order.paymentPreference,
      ],
    );
    return receipt(order);
  });
}

export async function pgManage(action, body) {
  await ensureSchemaAndSeed();
  return withTransaction(async (client) => {
    const { settings, products, orders } = await readAll(client);
    const current = buildSnapshot(settings, products, orders, true);

    if (['status', 'payment', 'fulfillment'].includes(action)) {
      const order = updateOrder(current.orders, action, body);
      await client.query(
        `UPDATE shop_orders
         SET status = $2, payments=$3::jsonb, pending_events=$4::jsonb,fulfillment=$5::jsonb,updated_at = now()
         WHERE id = $1`,
        [
          order.id,
          order.status,
          JSON.stringify(order.payments || []),
          JSON.stringify(order.pendingEvents || []),
          JSON.stringify(order.fulfillment ?? null),
        ],
      );
    } else if (stockActions.includes(action)) {
      const result = changeStock(action, body, products, current);
      await client.query(
        "UPDATE shop_products p SET data = changes.item, active=(changes.item->>'active')::boolean, updated_at=now() FROM jsonb_array_elements($1::jsonb) AS changes(item) WHERE p.id=changes.item->>'id'",
        [JSON.stringify(result.changes)],
      );
      if (result.settings)
        await client.query(
          "UPDATE shop_settings SET data=$1::jsonb,updated_at=now() WHERE id='shop'",
          [JSON.stringify(result.settings)],
        );
    } else if (action === 'product') {
      const product = saveProduct(body, products, current);
      const exists = current.products.some((p) => p.id === product.id);
      if (exists) {
        await client.query(
          `UPDATE shop_products
           SET sku = $2, active = $3, data = $4::jsonb, updated_at = now()
           WHERE id = $1`,
          [product.id, product.sku, product.active, JSON.stringify(product)],
        );
      } else {
        const posRes = await client.query(
          'SELECT COALESCE(MAX(position), -1) + 1 AS next_pos FROM shop_products',
        );
        await client.query(
          `INSERT INTO shop_products (id, sku, position, active, data)
           VALUES ($1, $2, $3, $4, $5::jsonb)`,
          [
            product.id,
            product.sku,
            posRes.rows[0].next_pos,
            product.active,
            JSON.stringify(product),
          ],
        );
      }
    } else if (action === 'settings' || action === 'category') {
      const next =
        action === 'category'
          ? changeCategories(current.settings, current.products, body)
          : validateSettingsPayload(body, current.settings);
      await client.query(
        `INSERT INTO shop_settings (id, data, updated_at)
         VALUES ('shop', $1::jsonb, now())
         ON CONFLICT (id) DO UPDATE SET data = excluded.data, updated_at = now()`,
        [JSON.stringify(next)],
      );
    } else {
      ensure(false, 'Unknown action.', 404);
    }

    const updated = await readAll(client);
    return buildSnapshot(
      updated.settings,
      updated.products,
      updated.orders,
      true,
    );
  });
}

export async function closePostgres() {
  await poolInstance?.end();
  poolInstance = null;
  schemaReady = null;
}
