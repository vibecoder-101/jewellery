import { randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { ensure, openStore } from './store.js';
import { productPath, available } from '../src/data/catalog.js';
const escape = (s) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const types = { jpg: 'image/jpeg', webp: 'image/webp', png: 'image/png' };
export function installShop(server, preview = false) {
  const folder =
    process.env.CLOSET_DATA || join(homedir(), '.aabharana-closet');
  mkdirSync(folder, { recursive: true, mode: 0o700 });
  const keyPath = join(folder, 'admin-key.txt');
  if (!process.env.CLOSET_ADMIN_KEY && !existsSync(keyPath))
    writeFileSync(keyPath, randomBytes(32).toString('base64url'), {
      mode: 0o600,
      flag: 'wx',
    });
  const key =
    process.env.CLOSET_ADMIN_KEY || readFileSync(keyPath, 'utf8').trim();
  const store = openStore(join(folder, 'shop.sqlite'));
  server.httpServer?.once('close', () => store.close());
  server.middlewares.use(async (req, res, next) => {
    const path = req.url.split('?')[0];
    if (!/^\/(api\/|media\/|product\/|sitemap\.xml$|robots\.txt$)/.test(path))
      return next();
    const send = (data, type = 'application/json') => {
      res.setHeader('Content-Type', type);
      res.end(type === 'application/json' ? JSON.stringify(data) : data);
    };
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    try {
      if (path.startsWith('/media/')) {
        ensure(
          /^\/media\/[a-f0-9-]+\.(jpg|png|webp)$/.test(path),
          'Unknown photo',
          404,
        );
        const file = join(folder, path.slice(7));
        ensure(existsSync(file), 'Missing photo', 404);
        return send(readFileSync(file), types[path.split('.').pop()]);
      }
      if (path.startsWith('/api/')) {
        const admin = path.startsWith('/api/admin');
        if (admin)
          ensure(
            key && req.headers.authorization === 'Bearer ' + key,
            'Invalid admin key.',
            401,
          );
        if (req.method === 'GET' && ['/api/shop', '/api/admin'].includes(path))
          return send(store.snapshot(admin));
        ensure(req.method === 'POST', 'Method not allowed.', 405);
        if (path === '/api/admin/photo') {
          const data = await read(req, 6 * 1024 * 1024);
          const ext =
            data.subarray(0, 3).toString('hex') === 'ffd8ff'
              ? 'jpg'
              : data.subarray(0, 8).toString('hex') === '89504e470d0a1a0a'
                ? 'png'
                : data.toString('ascii', 0, 4) === 'RIFF' &&
                    data.toString('ascii', 8, 12) === 'WEBP'
                  ? 'webp'
                  : null;
          ensure(ext, 'Upload a JPEG, PNG or WebP image.');
          const name = randomUUID() + '.' + ext;
          writeFileSync(join(folder, name), data);
          return send({ url: '/media/' + name });
        }
        ensure(
          req.headers['content-type']?.split(';')[0] === 'application/json',
          'Expected JSON.',
        );
        const body = JSON.parse((await read(req, 100000)).toString());
        ensure(body && typeof body === 'object', 'Invalid request.');
        if (path === '/api/orders') return send(store.create(body));
        if (admin)
          return send(store.manage(path.slice('/api/admin/'.length), body));
        ensure(false, 'Unknown request.', 404);
      }
      const base = process.env.CLOSET_URL
        ? new URL(process.env.CLOSET_URL).origin
        : new URL('http://' + req.headers.host).origin;
      if (path === '/robots.txt')
        return send(
          'User-agent: *\nDisallow: /admin\nDisallow: /api/\nSitemap: ' +
            base +
            '/sitemap.xml',
          'text/plain',
        );
      const { products, settings } = store.snapshot();
      if (path === '/sitemap.xml')
        return send(
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
            ['/', ...products.map(productPath)]
              .map(
                (page) => '<url><loc>' + escape(base + page) + '</loc></url>',
              )
              .join('') +
            '</urlset>',
          'application/xml',
        );
      const piece = products.find((p) => path === productPath(p));
      if (!piece) {
        res.statusCode = 404;
        return send('Product unavailable', 'text/plain');
      }
      const title =
        piece.name + ' | Indian jewellery in Denmark | Aabharana Closet';
      let html = readFileSync(
        preview ? 'dist/index.html' : 'index.html',
        'utf8',
      );
      const schema = {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: piece.name,
        image: piece.photos.map((path) => base + path),
        sku: piece.sku,
        description: piece.story,
        offers: {
          '@type': 'Offer',
          priceCurrency: 'DKK',
          price: piece.sale,
          url: base + path,
          availability:
            'https://schema.org/' +
            (available(piece, 'buy', '', 1) ? 'InStock' : 'OutOfStock'),
        },
      };
      html = html
        .replace(
          /<title>.*?<\/title>/,
          () => '<title>' + escape(title) + '</title>',
        )
        .replace(
          /<meta name="description"[^>]*>/,
          () =>
            '<meta name="description" content="' +
            escape(piece.story.slice(0, 160)) +
            '">',
        )
        .replace(
          '</head>',
          () =>
            '<link rel="canonical" href="' +
            escape(base + path) +
            '">' +
            (settings.demo
              ? '<meta name="robots" content="noindex">'
              : '<script type="application/ld+json">' +
                JSON.stringify(schema).replaceAll('<', '\\u003c') +
                '</script>') +
            '</head>',
        );
      return send(
        preview ? html : await server.transformIndexHtml(path, html),
        'text/html; charset=utf-8',
      );
    } catch (e) {
      res.statusCode = e.status || 400;
      send({
        error: e.status
          ? e.message
          : 'Could not process this request. Check the submitted details.',
      });
    }
  });
}
async function read(req, limit) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    ensure(total <= limit, 'Upload is too large.', 413);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
