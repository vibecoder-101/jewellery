import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { put } from '@vercel/blob';
import { account, checkoutOwner } from '../server/accounts.js';
import { verifyNotification } from '../server/webhook.js';
import {
  ensure,
  detectImageExt,
  imageTypes,
  isValidAdminKey,
  escapeHtml,
} from '../server/logic.js';
import {
  isPostgresConfigured,
  pgSnapshot,
  pgCreateOrder,
  pgManage,
  accountStore,
  pgNotify,
} from '../server/pg-store.js';
import { productPath, available, productDetails } from '../src/data/catalog.js';

// Disable Vercel auto-body parsing so raw binary photo uploads & exact JSON byte limits work reliably
export const config = {
  api: {
    bodyParser: false,
  },
};

// Vercel Functions max request body is 4.5 MB; leave small headroom for headers
const MAX_UPLOAD_BYTES = 4.2 * 1024 * 1024;
const MAX_JSON_BYTES = 100_000;

async function readBody(req, limit) {
  if (Buffer.isBuffer(req.body)) {
    ensure(req.body.length <= limit, 'Upload is too large.', 413);
    return req.body;
  }
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    ensure(total <= limit, 'Upload is too large.', 413);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function getBaseUrl(req) {
  if (process.env.CLOSET_URL) {
    return new URL(process.env.CLOSET_URL).origin;
  }
  const proto = (req.headers['x-forwarded-proto'] || 'https')
    .split(',')[0]
    .trim();
  const host =
    req.headers['x-forwarded-host'] || req.headers.host || 'localhost';
  return new URL(`${proto}://${host}`).origin;
}

function getRoutePath(req) {
  const url = new URL(req.url || '/', 'http://localhost');
  const rewritten = url.searchParams.get('__route');
  return rewritten || url.pathname;
}

async function readIndexTemplate(base) {
  const candidates = [
    join(process.cwd(), 'dist', 'index.html'),
    join(process.cwd(), 'index.html'),
  ];
  for (const file of candidates) {
    if (existsSync(file)) return readFileSync(file, 'utf8');
  }
  const response = await fetch(`${base}/index.html`);
  if (response.ok) return response.text();
  return '<!doctype html><html lang="en"><head><meta charset="UTF-8"><title>Aabharana Closet</title></head><body><div id="root"></div></body></html>';
}

export default async function handler(req, res) {
  const send = (data, type = 'application/json') => {
    res.setHeader('Content-Type', type);
    res.end(type === 'application/json' ? JSON.stringify(data) : data);
  };

  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  try {
    const path = getRoutePath(req);

    if (!isPostgresConfigured()) {
      console.error(
        'Missing DATABASE_URL / DATABASE_URL_POOLED / POSTGRES_URL environment variable.',
      );
      ensure(false, 'Store database is not configured.', 503);
    }

    if (path.startsWith('/api/')) {
      const admin = path.startsWith('/api/admin');
      if (admin) {
        const expectedKey = process.env.CLOSET_ADMIN_KEY || '';
        ensure(expectedKey, 'Admin access is not configured.', 503);
        ensure(
          isValidAdminKey(req.headers.authorization, expectedKey),
          'Invalid admin key.',
          401,
        );
      }

      if (
        req.method === 'GET' &&
        (path === '/api/shop' || path === '/api/admin')
      ) {
        const data = await pgSnapshot(admin);
        return send(data);
      }

      if (path === '/api/account' && req.method === 'GET')
        return send(await account(req, res, 'me', null, accountStore));
      ensure(req.method === 'POST', 'Method not allowed.', 405);

      if (path === '/api/admin/photo') {
        ensure(
          process.env.BLOB_READ_WRITE_TOKEN,
          'Photo storage is not configured. Connect Vercel Blob (BLOB_READ_WRITE_TOKEN).',
          503,
        );
        const data = await readBody(req, MAX_UPLOAD_BYTES);
        const ext = detectImageExt(data);
        ensure(ext, 'Upload a JPEG, PNG or WebP image.');
        const filename = `closet/${randomUUID()}.${ext}`;
        const blob = await put(filename, data, {
          access: 'public',
          contentType: imageTypes[ext],
          addRandomSuffix: false,
        });
        return send({ url: blob.url });
      }

      ensure(
        req.headers['content-type']?.split(';')[0].trim() ===
          'application/json',
        'Expected JSON.',
      );
      if (path === '/api/payments/webhook') {
        const raw = await readBody(req, MAX_JSON_BYTES);
        return send(await pgNotify(verifyNotification(raw, req.headers)));
      }
      const body =
        req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)
          ? req.body
          : JSON.parse((await readBody(req, MAX_JSON_BYTES)).toString('utf8'));
      ensure(
        body && typeof body === 'object' && !Array.isArray(body),
        'Invalid request.',
      );
      if (path.startsWith('/api/account/'))
        return send(
          await account(req, res, path.slice(13), body, accountStore),
        );

      if (path === '/api/orders') {
        return send(
          await pgCreateOrder(
            body,
            await checkoutOwner(req, body, accountStore),
          ),
        );
      }

      if (admin) {
        const action = path.slice('/api/admin/'.length);
        return send(await pgManage(action, body));
      }

      ensure(false, 'Unknown request.', 404);
    }

    const base = getBaseUrl(req);

    if (path === '/robots.txt') {
      return send(
        `User-agent: *\nDisallow: /admin\nDisallow: /api/\nSitemap: ${base}/sitemap.xml`,
        'text/plain',
      );
    }

    const { products, settings } = await pgSnapshot(false);

    if (path === '/sitemap.xml') {
      const urls = ['/', '/catalogue', ...products.map(productPath)]
        .map((page) => `<url><loc>${escapeHtml(base + page)}</loc></url>`)
        .join('');
      return send(
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
        'application/xml',
      );
    }

    if (path.startsWith('/product/')) {
      const product = products.find((p) => path === productPath(p));
      if (!product) {
        res.statusCode = 404;
        return send('Product unavailable', 'text/plain');
      }
      const piece = productDetails(
        products,
        product,
        new URL(req.url, base).searchParams.get('set') === '1',
      );
      const pageUrl = base + productPath(piece);
      const title = `${piece.name} | Indian jewellery in the USA | Aabharana Closet`;
      const schema = {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: piece.name,
        image: piece.photos.map((p) => (p.startsWith('http') ? p : base + p)),
        sku: piece.sku,
        description: piece.story,
        offers: {
          '@type': 'Offer',
          priceCurrency: settings.currency,
          price: piece.sale,
          url: pageUrl,
          availability:
            'https://schema.org/' +
            (available(piece, 'buy', '', 1) ? 'InStock' : 'OutOfStock'),
        },
      };
      let html = await readIndexTemplate(base);
      html = html
        .replace(
          /<title>.*?<\/title>/,
          () => `<title>${escapeHtml(title)}</title>`,
        )
        .replace(
          /<meta name="description"[^>]*>/,
          () =>
            `<meta name="description" content="${escapeHtml(piece.story.slice(0, 160))}">`,
        )
        .replace(
          '</head>',
          () =>
            `<link rel="canonical" href="${escapeHtml(pageUrl)}">` +
            (settings.demo
              ? '<meta name="robots" content="noindex">'
              : `<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script>`) +
            '</head>',
        );
      return send(html, 'text/html; charset=utf-8');
    }

    res.statusCode = 404;
    return send({ error: 'Not found.' });
  } catch (e) {
    res.statusCode = e.status || (e instanceof SyntaxError ? 400 : 500);
    if (res.statusCode >= 500) console.error('[api/index]', e);
    return send({
      error: e.status
        ? e.message
        : 'Could not process this request. Check the submitted details.',
    });
  }
}
