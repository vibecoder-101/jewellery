import { Pool } from 'pg';
import { attachDatabasePool } from '@vercel/functions';
import samples from './samples.json' with { type: 'json' };
import {
  defaults,
  ensure,
  buildSnapshot,
  validateAndBuildOrder,
  validateProductPayload,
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
  const sslMode = parsed.searchParams.get('sslmode');
  const isSupabase =
    parsed.hostname.endsWith('.supabase.com') ||
    parsed.hostname.endsWith('.supabase.co');

  let ssl;
  if (isLocal || sslMode === 'disable') {
    ssl = undefined;
  } else if (process.env.DATABASE_CA_CERT) {
    ssl = { rejectUnauthorized: true, ca: process.env.DATABASE_CA_CERT };
  } else if (sslMode === 'verify-full') {
    ssl = { rejectUnauthorized: true };
  } else if (isSupabase) {
    // Supabase Supavisor pooler presents a Supabase-managed CA not in Node's default bundle
    ssl = { rejectUnauthorized: false };
  } else {
    ssl = { rejectUnauthorized: true };
  }

  const pool = new Pool({
    connectionString,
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

      const existing = await client.query(
        'SELECT count(*)::int AS count FROM shop_settings WHERE id = $1',
        ['shop'],
      );
      if (existing.rows[0].count === 0) {
        await client.query(
          'INSERT INTO shop_settings (id, data) VALUES ($1, $2::jsonb)',
          ['shop', JSON.stringify(defaults)],
        );
        for (let i = 0; i < samples.length; i++) {
          const p = samples[i];
          await client.query(
            `INSERT INTO shop_products (id, sku, position, active, data)
             VALUES ($1, $2, $3, $4, $5::jsonb)
             ON CONFLICT (id) DO NOTHING`,
            [p.id, p.sku, i, Boolean(p.active), JSON.stringify(p)],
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

async function readAll(client) {
  // Run sequentially so a single transaction Client never queues concurrent queries (pg@9 safe)
  const settingsRes = await client.query(
    'SELECT data FROM shop_settings WHERE id = $1',
    ['shop'],
  );
  const productsRes = await client.query(
    'SELECT data FROM shop_products ORDER BY position ASC, created_at ASC',
  );
  const ordersRes = await client.query(
    `SELECT id, demo, status, customer, contact, items, created_at
     FROM shop_orders
     ORDER BY created_at DESC`,
  );
  const settings = settingsRes.rows[0]?.data || defaults;
  const products = productsRes.rows.map((r) => r.data);
  const orders = ordersRes.rows.map((r) => ({
    id: r.id,
    demo: r.demo,
    status: r.status,
    customer: r.customer,
    contact: r.contact,
    items: r.items,
    created:
      r.created_at instanceof Date
        ? r.created_at.toISOString()
        : String(r.created_at),
  }));
  return { settings, products, orders };
}

export async function pgSnapshot(admin = false) {
  await ensureSchemaAndSeed();
  const { settings, products, orders } = await readAll(getPool());
  return buildSnapshot(settings, products, orders, admin);
}

export async function pgCreateOrder(body) {
  await ensureSchemaAndSeed();
  return withTransaction(async (client) => {
    const { settings, products, orders } = await readAll(client);
    const current = buildSnapshot(settings, products, orders, false);
    const order = validateAndBuildOrder(body, current.products, current.settings);
    await client.query(
      `INSERT INTO shop_orders (id, demo, status, customer, contact, items, created_at)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::timestamptz)`,
      [
        order.id,
        order.demo,
        order.status,
        order.customer,
        order.contact,
        JSON.stringify(order.items),
        order.created,
      ],
    );
    return { id: order.id };
  });
}

export async function pgManage(action, body) {
  await ensureSchemaAndSeed();
  return withTransaction(async (client) => {
    const { settings, products, orders } = await readAll(client);
    const current = buildSnapshot(settings, products, orders, true);

    if (action === 'status') {
      const order = current.orders.find((o) => o.id === body.id);
      ensure(
        order &&
          ['pending', 'confirmed'].includes(order.status) &&
          ['confirmed', 'completed', 'cancelled'].includes(body.status),
        'This order cannot be changed.',
        409,
      );
      order.status = body.status;
      await client.query(
        `UPDATE shop_orders
         SET status = $2, updated_at = now()
         WHERE id = $1`,
        [order.id, order.status],
      );
    } else if (action === 'product') {
      const product = validateProductPayload(body, current.products);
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
    } else if (action === 'settings') {
      const next = validateSettingsPayload(body);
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
    return buildSnapshot(updated.settings, updated.products, updated.orders, true);
  });
}
