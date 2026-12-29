# Aabharana Closet

Open [the shop](http://localhost:5180/) or [the dashboard](http://localhost:5180/admin). The local sign-in key is in `%USERPROFILE%\.aabharana-closet\admin-key.txt`. Keep it private.

## Preparing the shop

1. Leave sample mode on while testing. Under Products, update each listing with the actual SKU, photograph, description, category, subcategory, DKK rental rates, sale price and deposit. Hide unused listings. Select one or more JPEG, PNG or WebP images up to 6 MB each. Use Make cover to choose the main photo and Remove to discard individual photos. Save changes to publish the gallery. The homepage features the three existing 3D sets below Spotlight. Product pages always use the uploaded photographs.
2. Choose the additional pieces included in each complete set. The set price and deposit are the sums of the selected pieces and the main piece. Mark bestsellers manually. New Arrivals shows the last three visible products added.
3. In Shop details, replace the campaign images, contact information, About Us text, genuine reviews and all draft policies. Include the country code in the WhatsApp number. Check the prefilled message before sending. WhatsApp enquiries alone do not reserve stock.
4. Try a rental and a purchase. Under bookings, check the order reference and contact details. Arrange payment and handover directly. Confirm accepted orders and cancel declined orders to release stock. Pending orders hold stock until acted on. Complete rentals after return and purchases after fulfilment. Completed sales stay sold.
5. Switch off sample mode only after preparing the shop for launch. Live and test bookings are separate. Catalogue and shop settings are shared.

Each SKU represents one physical piece. The selected date is the first day of wear. A one-day rental reserves that day and the following return day. The calendar uses Copenhagen dates.

## Categories and customer accounts

In **Products ? Manage categories**, add a category, then assign a product to it. Published products make the category available to customers. Renaming it keeps the same ID and existing links. To remove a custom category, move all its products, including hidden ones, to another category. Built-in categories stay available. Each product has its own SKU. Use the subcategory and occasion fields for additional filters.

Choose **Black Beads** in the product editor for purchase-only single chains. Enter the selling price. Rental fields, deposits and set membership are unavailable in this category. Other categories still support rental and purchase. The December catalogue update runs once per database, preserves existing listings and adds new pieces hidden if the shop is already live. Check the sample prices before switching out of demo mode. See [the catalogue notes](CATALOGUE.md) for the photo assignments.

Customers can sign up at /account, edit their name and phone, save favourite pieces and see their own orders. The account page shows the current shop mode. Guests keep selections in session storage for this tab and can opt into merging them at sign-in. The /cart page rechecks availability, set contents, deposits and prices. A conflicting edit from another tab prompts a refresh. Signed-in checkout empties the cart in the same transaction as the order. Each POST to /api/orders needs the current mode, termsAccepted set to true and a UUID requestId. Reuse the same ID and body when retrying a request with an unknown outcome.

## Recording payments and returns

In **Bookings & sales**, search by reference, customer, contact or piece. The totals cover all orders in the current shop mode. The list refreshes every 15 seconds while the tab is visible. Older orders without a payment history appear unpaid until reconciled.

- Use **Record payment** after receiving the full amount, including any rental deposit. Confirming a booking changes its fulfilment status independently.
- After the rental comes back, mark it complete. Once you have returned the deposit, choose **Record deposit return**.
- If a paid booking is cancelled, refund the customer externally, then choose **Record full refund**. Use **Refund or deposit due** to find outstanding returns. Payment history uses Copenhagen time.

These entries track money exchanged outside the site. The shop has no payment provider connected and does not collect card details or move funds. Partial payments and deductions are unsupported. The server calculates DKK totals in øre and returns the same receipt for an identical retry with the same checkout request ID.

## Payment adapter contract

Online charging is still disabled. The following server endpoint accepts notifications from a trusted adapter after it verifies the provider's original event and identifies the corresponding order. Do not configure a provider to send its native payload here. Never expose signing keys to the storefront.

- Send JSON via POST to /api/payments/webhook. Set separate random secrets of at least 32 characters in CLOSET_WEBHOOK_TEST and CLOSET_WEBHOOK_LIVE for the modes you use. A missing key for the requested mode or identical keys disables acceptance.
- Use fields eventId, paymentId, orderId, type, amount, currency and demo. IDs use 1?150 ASCII letters, digits, hyphens or underscores. Use the original payment reference for subsequent events. Use a boolean demo and currency DKK. Send a positive integer amount in ?re. For received or refund send the full recorded order total. For deposit send the full rental deposit.
- Send Unix seconds as x-closet-time and lowercase hexadecimal HMAC-SHA256 as x-closet-signature. Sign the timestamp followed by a dot and the exact UTF-8 request bytes. Tolerance is five minutes. When redelivering, retain the IDs and payload and sign with a fresh timestamp.
- HTTP 200 acknowledges a durable event, including duplicates and queued events. Refunds wait for a receipt and cancellation. Deposit returns wait for a receipt and completion. A receipt after cancellation leaves a refund due. Review queued events in Bookings & sales. Manual entries and adapter entries cannot be mixed on an order.
- Retry timeouts and temporary server failures with backoff. Investigate 400, 401, 409 and configuration failures. Reconcile the order with the provider before any manual intervention. Monitor unresolved notifications and compare provider totals against recorded orders. The receiver cannot recover an event the provider never sends.

## Before taking live payments

1. Rotate exposed credentials. Use a dedicated database role, verified TLS and HTTPS. Set DATABASE_CA_CERT to the trusted PEM chain if the remote database requires a private CA. Test a backup and restore in staging. First startup adds shop_private, owner_id and pending_events with indexes. Existing orders stay unassigned. Never assign them based on an unverified email address.
2. Confirm the business contact, live catalogue, rental and refund policies. Set up customer email verification and password recovery before onboarding real customers. Sessions expire after seven days. Provide edge throttling and a retention policy for old sessions and failed sign-in records.
3. Connect the chosen provider in its sandbox, test signed event delivery and retries through the deployed endpoint, exercise checkout, cancellation, refund and rental deposit return, and verify the totals against the provider dashboard. Test Vercel Blob uploads on staging separately.

## Local development

Use a recent Node.js with built-in node:sqlite (tested with Node 26), then run `npm ci` and `npm run dev -- --port 5180`. Run `npm run lint` and `npm test` with Chrome installed. Tests use an isolated temporary database and port 4192.

For a second backend check, run `npm run test:postgres` with Chrome and local PostgreSQL tools installed. Set `PG_BIN` to the folder containing `initdb` and `pg_ctl` if needed. Windows defaults to `C:/Program Files/PostgreSQL/18/bin`. The test runs the Vercel handler locally on port 4194 with a disposable database and an isolated admin key. It covers mobile checkout, payment, cancellation and refund. It skips hosted file uploads.

Run npm run test:unit for validation tests. Both integration suites include account ownership, guest imports, price changes, new categories, signed event retries and refund ordering. The PostgreSQL suite defaults to Chrome. Set QA_BROWSER to firefox or webkit to run it on other Playwright engines after installing those browsers. Set CLOSET_QA_SHOTS to an existing temporary folder to inspect the test screenshots.

The site supports two deployment modes:

- **Vercel (recommended for serverless production):** `vercel.json` routes `/api/*`, `/product/*`, `/sitemap.xml`, and `/robots.txt` to the Node.js Function in `api/index.js`, backed by **Postgres** (`server/pg-store.js`) with transaction-scoped advisory locks and **Vercel Blob** for uploaded photos. Required Vercel Environment Variables:
  - `DATABASE_URL` (auto-set when connecting Neon / Supabase / Prisma Postgres from the Vercel Marketplace; `DATABASE_URL_POOLED` is preferred automatically when present)
  - `BLOB_READ_WRITE_TOKEN` (auto-set when connecting a public Vercel Blob store for `/admin` photo uploads)
  - `CLOSET_ADMIN_KEY` (private random secret used to sign in at `/admin`)
  - `CLOSET_URL` (optional public origin, e.g. `https://jewellery-nu-three.vercel.app`, for canonical URLs and sitemap)
  Schema tables (`shop_settings`, `shop_products`, `shop_orders`) and initial sample catalogue auto-seed on the first request. Serverless photo uploads are capped at 4.2 MB (Vercel's 4.5 MB request body limit).
- **Persistent Node host (self-hosted):** Host the API and product routes in `server/api.js` alongside the build over HTTPS, set `CLOSET_URL`, set a private `CLOSET_ADMIN_KEY`, and back up `CLOSET_DATA` (SQLite database and uploaded photos). The default data directory is the same folder as the local sign-in key.
