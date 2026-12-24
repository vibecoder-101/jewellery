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

The site needs its Node API and persistent storage. The static dist folder alone cannot run the shop. Vite development and preview servers are for local checks. For deployment, host the API and product routes in server/api.js alongside the build over HTTPS, set CLOSET_URL to the public origin, set a private CLOSET_ADMIN_KEY and back up CLOSET_DATA (database and uploaded photos). The default data directory is the same folder as the local sign-in key.
