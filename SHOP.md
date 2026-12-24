# Aabharana Closet

Open [the shop](http://localhost:5180/) or [the dashboard](http://localhost:5180/admin). The local sign-in key is in `%USERPROFILE%\.aabharana-closet\admin-key.txt`. Keep it private.

## Preparing the shop

1. Leave sample mode on while testing. Under Products, update each listing with the actual SKU, photograph, description, category, subcategory, DKK rental rates, sale price and deposit. Hide unused listings. Select one or more JPEG, PNG or WebP images up to 6 MB each. Use Make cover to choose the main photo and Remove to discard individual photos. Save changes to publish the gallery. The homepage features 3D illustrations in the hero slides and the pairing showcase. Product pages always use the uploaded photographs.
2. Choose the additional pieces included in each complete set. The set price and deposit are the sums of the selected pieces and the main piece. Mark bestsellers manually. New Arrivals shows the last three visible products added.
3. In Shop details, replace the campaign images, contact information, About Us text, genuine reviews and all draft policies. Include the country code in the WhatsApp number. Check the prefilled message before sending. WhatsApp enquiries alone do not reserve stock.
4. Try a rental and a purchase. Under bookings, check the order reference and contact details. Arrange payment and handover directly. Confirm accepted orders and cancel declined orders to release stock. Pending orders hold stock until acted on. Complete rentals after return and purchases after fulfilment. Completed sales stay sold.
5. Switch off sample mode only after preparing the shop for launch. Live and test bookings are separate. Catalogue and shop settings are shared.

Each SKU represents one physical piece. The selected date is the first day of wear. A one-day rental reserves that day and the following return day. The calendar uses Copenhagen dates.

## Local development

Use a recent Node.js with built-in node:sqlite (tested with Node 26), then run `npm ci` and `npm run dev -- --port 5180`. Run `npm run lint` and `npm test` with Chrome installed. Tests use an isolated temporary database and port 4192.

The site supports two deployment modes:

- **Vercel (recommended for serverless production):** `vercel.json` routes `/api/*`, `/product/*`, `/sitemap.xml`, and `/robots.txt` to the Node.js Function in `api/index.js`, backed by **Postgres** (`server/pg-store.js`) with transaction-scoped advisory locks and **Vercel Blob** for uploaded photos. Required Vercel Environment Variables:
  - `DATABASE_URL` (auto-set when connecting Neon / Supabase / Prisma Postgres from the Vercel Marketplace; `DATABASE_URL_POOLED` is preferred automatically when present)
  - `BLOB_READ_WRITE_TOKEN` (auto-set when connecting a public Vercel Blob store for `/admin` photo uploads)
  - `CLOSET_ADMIN_KEY` (private random secret used to sign in at `/admin`)
  - `CLOSET_URL` (optional public origin, e.g. `https://jewellery-nu-three.vercel.app`, for canonical URLs and sitemap)
  Schema tables (`shop_settings`, `shop_products`, `shop_orders`) and initial sample catalogue auto-seed on the first request. Serverless photo uploads are capped at 4.2 MB (Vercel's 4.5 MB request body limit).
- **Persistent Node host (self-hosted):** Host the API and product routes in `server/api.js` alongside the build over HTTPS, set `CLOSET_URL`, set a private `CLOSET_ADMIN_KEY`, and back up `CLOSET_DATA` (SQLite database and uploaded photos). The default data directory is the same folder as the local sign-in key.
