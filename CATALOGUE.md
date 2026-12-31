# Aabharana Closet catalogue

The [catalogue](http://localhost:5180/catalogue) contains 50 sample listings, including 13 purchase-only [Black Beads designs](http://localhost:5180/catalogue?collection=black-beads). The [combo view](http://localhost:5180/catalogue?collection=combos) shows eleven choices. Pearl Nakshi, Jadavu Kempu and Peacock Replica each have two individual lengths that can also be booked together. A complete set reserves every included stock ID. The three interchangeable Kemp styles are one product.

## Client review before launch

- The client supplied photos and folder names. The display names, styles, occasions, SKUs and prices are working entries. Confirm the DKK rates, sale prices, deposits, exact contents and availability in [admin](http://localhost:5180/admin). Weights and specific origins were left unspecified.
- Photos 25 and 26 show a silver-tone mint teardrop necklace in the folder called Kasu short haram. It appears under Diamond replica as Mint Teardrop Short Haram. Photo 11 shows one gold-tone necklace and small earrings in a folder naming both a long kasu and short diamond replica. It appears under Kasu & replicas as Floral Kasu Replica Haram. Confirm those names and whether the two folder labels should be swapped.
- Confirm that the Pearl Nakshi, Peacock Replica and Jadavu Kempu pairs can be supplied separately, including how the shared earrings and headpieces should be allocated. The booking system tracks necklaces by length. It does not track the accessories as separate stock.
- AI studio visualisations can change small settings and proportions. The product gallery labels each image and includes the original views. Compare them before approval. Use Make cover in admin to select an original if needed.
- The 3D illustrations use the photos as design references. The backs, depth and fine reliefs are approximate. The three models correspond to AC-NAKSHI, AC-ANTIQUE and AC-MATT. The full homepage showcase needs all three active with their matching covers. The photo galleries do not require 3D files.

## Catalogue maintenance

The SQLite and PostgreSQL stores apply a one-time migration. It retires the matching legacy samples, keeps order records and adds missing AC listings. Existing live shops receive the new listings hidden for pricing review. Sample shops show them immediately. Later changes belong in admin. Changing the seed in `server/inventory.js` will not overwrite admin edits.

The WebGL models live in `src/components/pieces.js`. With the local development server running on port 5180, `node tests/render-turns.mjs` rebuilds the non-WebGL views in `public/turns` and their dimensions in `src/components/bounds.json`. The 24 angles for each necklace and earring are rendered from the same geometry.

The same command also renders the front views shown while customers scroll past the 3D section. To refresh only those previews after a lighting change, run `node tests/render-turns.mjs --previews-only`. Rebuild all views when the model dimensions change.

## Client media index

Numbers correspond to the WebP filenames in `public/images`. The full source folder stays local. Each original still was oriented, resized and encoded as WebP for the gallery. Studio images have smaller `card-N.webp` versions. The five videos were inspected as visual references. They are excluded from the storefront.

| No. | Source folder | Original | Catalogue files |
|---|---|---|---|
| 1 | 3 in 1 combo kemp jewellery collection,Jadavu jewellery collection | PXL_20261227_230803242.jpg.jpeg | [Photo](public/images/detail-1.webp) · [Studio](public/images/studio-1.webp) |
| 2 | 3 in 1 combo kemp jewellery collection,Jadavu jewellery collection | PXL_20261227_230843235.jpg.jpeg | [Photo](public/images/detail-2.webp) · [Studio](public/images/studio-2.webp) |
| 3 | 3 in 1 combo kemp jewellery collection,Jadavu jewellery collection | PXL_20261227_230902404.jpg.jpeg | [Photo](public/images/detail-3.webp) · [Studio](public/images/studio-3.webp) |
| 4 | Above picture for Victorian nakshi combo sets jewellery collection | PXL_20261227_220948425.jpg.jpeg | [Photo](public/images/detail-4.webp) |
| 5 | Above picture for Victorian nakshi combo sets jewellery collection | PXL_20261227_221059412.jpg.jpeg | [Photo](public/images/detail-5.webp) |
| 6 | Above picture for Victorian nakshi combo sets jewellery collection | PXL_20261227_221108199.jpg.jpeg | [Photo](public/images/detail-6.webp) · [Studio](public/images/studio-6.webp) |
| 7 | Antique Matt gold jewellery combo | PXL_20261227_234044514.jpg.jpeg | [Photo](public/images/detail-7.webp) |
| 8 | Antique Matt gold jewellery combo | PXL_20261227_234059168.jpg.jpeg | [Photo](public/images/detail-8.webp) · [Studio](public/images/studio-8.webp) |
| 9 | Antique Matt gold jewellery combo | PXL_20261227_234113883.mp4 | Video reference for Antique Matt Kasu |
| 10 | Antique Matt gold jewellery combo | PXL_20261227_234505893.jpg.jpeg | [Photo](public/images/detail-10.webp) · [Studio](public/images/studio-10.webp) |
| 11 | Gold kasu replica long haram,Diamond replica short haram | PXL_20261227_233506293.jpg.jpeg | [Photo](public/images/detail-11.webp) · [Studio](public/images/studio-11.webp) |
| 12 | Gold nakshi with perals jewellery collection combo and separate catagery | PXL_20261227_223034609.mp4 | Video reference for Matt necklace close-up |
| 13 | Gold nakshi with perals jewellery collection combo and separate catagery | PXL_20261227_224046441.NIGHT.jpg.jpeg | [Photo](public/images/detail-13.webp) |
| 14 | Gold nakshi with perals jewellery collection combo and separate catagery | PXL_20261227_224053554.NIGHT.jpg.jpeg | [Photo](public/images/detail-14.webp) · [Studio](public/images/studio-14.webp) |
| 15 | Gold nakshi with perals jewellery collection combo and separate catagery | PXL_20261227_224529076.jpg.jpeg | [Photo](public/images/detail-15.webp) |
| 16 | Gold nakshi with perals jewellery collection combo and separate catagery | PXL_20261227_224602386.NIGHT.jpg.jpeg | [Photo](public/images/detail-16.webp) · [Studio](public/images/studio-16.webp) |
| 17 | Gold nakshi with perals jewellery collection combo and separate catagery | PXL_20261227_230154515.jpg.jpeg | [Photo](public/images/detail-17.webp) · [Studio](public/images/studio-17.webp) |
| 18 | Jadavu kempu combo haram | PXL_20261227_234516603.mp4 | Video reference for Antique Matt Temple Combo |
| 19 | Jadavu kempu combo haram | PXL_20261227_235404817.jpg.jpeg | [Photo](public/images/detail-19.webp) |
| 20 | Jadavu kempu combo haram | PXL_20261227_235413061.jpg.jpeg | [Photo](public/images/detail-20.webp) · [Studio](public/images/studio-20.webp) |
| 21 | Jadavu kempu combo haram | PXL_20261227_235520864.jpg.jpeg | [Photo](public/images/detail-21.webp) |
| 22 | Jadavu kempu combo haram | PXL_20261227_235525246.jpg.jpeg | [Photo](public/images/detail-22.webp) · [Studio](public/images/studio-22.webp) |
| 23 | Jadavu kempu combo haram | PXL_20261227_235632525.jpg.jpeg | [Photo](public/images/detail-23.webp) |
| 24 | Jadavu kempu combo haram | PXL_20261227_235636831.jpg.jpeg | [Photo](public/images/detail-24.webp) · [Studio](public/images/studio-24.webp) |
| 25 | Kasu short haram | PXL_20261227_233830710.jpg.jpeg | [Photo](public/images/detail-25.webp) |
| 26 | Kasu short haram | PXL_20261227_233832519.jpg.jpeg | [Photo](public/images/detail-26.webp) · [Studio](public/images/studio-26.webp) |
| 27 | Kasu with diamond replica long haram | PXL_20261227_231148025.jpg.jpeg | [Photo](public/images/detail-27.webp) |
| 28 | Kasu with diamond replica long haram | PXL_20261227_231154179.NIGHT.jpg.jpeg | [Photo](public/images/detail-28.webp) · [Studio](public/images/studio-28.webp) |
| 29 | Kasu with diamond replica long haram | PXL_20261227_231803126.jpg.jpeg | [Photo](public/images/detail-29.webp) · [Studio](public/images/studio-29.webp) |
| 30 | Kasu with diamond replica long haram | PXL_20261227_231917672.jpg.jpeg | [Photo](public/images/detail-30.webp) · [Studio](public/images/studio-30.webp) |
| 31 | Kasu with diamond replica long haram | PXL_20261227_232740075.jpg.jpeg | [Photo](public/images/detail-31.webp) · [Studio](public/images/studio-31.webp) |
| 32 | Kasu with diamond replica long haram | PXL_20261227_232805117.NIGHT.jpg.jpeg | [Photo](public/images/detail-32.webp) |
| 33 | Matt finish gold jewellery collection | PXL_20261227_222322474.mp4 | Video reference for Green Drop Nakshi |
| 34 | Matt finish gold jewellery collection | PXL_20261227_222935631.jpg.jpeg | [Photo](public/images/detail-34.webp) |
| 35 | Matt finish gold jewellery collection | PXL_20261227_223032200.jpg.jpeg | [Photo](public/images/detail-35.webp) · [Studio](public/images/studio-35.webp) |
| 36 | Nakshi gold jewellery collection | PXL_20261227_222308130.jpg.jpeg | [Photo](public/images/detail-36.webp) · [Studio](public/images/studio-36.webp) |
| 37 | Nakshi gold jewellery collection | PXL_20261227_222317548.jpg.jpeg | [Photo](public/images/detail-37.webp) |
| 38 | Nakshi gold jewellery collection | PXL_20261227_222320914.jpg.jpeg | [Photo](public/images/detail-38.webp) |
| 39 | Other | PXL_20261227_235725217.mp4 | Video reference for Jadavu Kempu combo |

## Studio prompts

The built-in image generation tool edited the client photos. Each numbered instruction below was appended to the common prompt. Photo 14 used the second prompt.

Use the supplied image as the edit target. Retouch the SPECIFIC jewellery in this image for a luxury Indian replica jewellery store, no redesign. Faithfully preserve the exact shape, stones, colours, motif details, number and scale of the pieces, no additions or omissions. Professional portrait 4:5 product photograph on seamless very dark warm espresso-black velvet, clean gentle folds at edges. Centered, crisp in focus, diffused studio softbox light with restrained glints and rich colours, believable soft contact shadows. Remove room, curtains, pink cloth, display stand edges and distracting clutter. Leave 10% margin around the jewellery. No text, no other jewellery or props. 

Edit this specific Indian replica jewellery product photograph for the Aabharana Closet luxury ecommerce catalogue. Highest priority: preserve every detail of the EXACT merchandise, same component count, settings, shape, orientation, metal and stone colours, textures, matching accessories and relative sizes. No invention or simplification. Retouch the background into seamless deep warm espresso-black velvet with subtle soft directional gradients. Keep the jewellery perfectly crisp in focus with controlled softbox reflections, true-to-life colours, diffused side light and a delicate contact shadow. Remove room, table, pink cloth, distracting stand edges and dust. Center everything with breathing room in a 4:5 portrait studio composition. No text, no props, no additional pieces. 

- **1** Kemp necklace with round green centre pendant, matching jhumka earrings above.
- **2** Kemp necklace with gold deity pendant and matching earrings above.
- **3** Kemp necklace without detachable pendant. Preserve matching jhumkas.
- **6** Victorian Nakshi set with short necklace, long necklace, headpiece and two earrings. Preserve green drop beads.
- **8** Single antique matte gold kasu long chain of tiny coin drops, no earrings.
- **10** Antique matte bridal combo, two necklaces and jhumkas.
- **11** Preserve the exact gold kasu necklace and the two small earrings.
- **14** The matching short and long necklaces, two earrings and centre headpiece must all remain.
- **16** Gold pearl Nakshi short necklace and earrings. Straight front view, do not crop.
- **17** Gold pearl Nakshi long necklace, headpiece and jhumkas. Keep all.
- **20** Jadavu kempu short necklace, matching earrings. Preserve the precise red gemstone flower medallions and pearl details.
- **22** Jadavu kempu long haram with matching earrings, red medallions.
- **24** Two red medallion Jadavu kempu necklaces with earrings, one long and one short. Show them both clearly.
- **26** Mint green pear-shaped stone short necklace in silver-tone setting with two teardrop earrings. Exact colour and motif.
- **28** A pair of peacock necklaces, long and short, and their earrings and headpiece.
- **29** Short peacock necklace with matching earrings.
- **30** Long peacock necklace with matching earrings.
- **31** One long kasu diamond replica necklace with gold coin border, white stone bands and green centre pendant, two earrings.
- **35** One matte gold tone temple necklace with pearl fringe and matching jhumkas.
- **36** Gold Nakshi double row necklace with goddess centre and green bead fringe, two matching jhumkas to side.

### [Homepage campaign](public/images/kempu-banner.webp)

The reference was studio view 24.

Create a wide, sumptuous luxury Indian jewellery editorial campaign still life in landscape 2.4:1 aspect ratio, edge-to-edge professional photograph. Keep the exact two red and gold medallion necklaces and two matching earrings from the supplied image intact, no changes to their shapes or design. Arrange them carefully in the RIGHT HALF of the composition on deep rich oxblood burgundy silk, flowing soft folds with a narrow antique gold woven Kanchipuram sari border sweeping along far right edge. High-end moody directional light, sharp details, gold glints, natural shadows. The left 50% must be dark burgundy negative space with only soft shadowed folds of silk for later white text. Keep all jewellery within x 54%-92%, y 8%-91%. No writing anywhere, no people, no props, no text, no logos.

## Model photography and 3D

The first five editorial portraits were made with the built-in image generation tool from the matching studio views. These are AI styling visualisations. Use the original photos for construction, size and fit decisions. The galleries include full size `public/images/worn-N.webp` portraits. The homepage uses `public/images/look-N.webp` previews for New Arrivals. Spotlight pairs the model portrait with a separate still. Saving an edited gallery in admin retains the selected photos.

The three 3D looks are Green Drop Nakshi, Antique Matt Temple Combo and Matt Gold Temple Necklace. Their curved gold surfaces are reconstructed using the matching catalogue images. The rear surfaces, depth, earrings and suspended beads are illustrative. Product pages use photographs only.

### Portrait prompts

The edit references are the corresponding `public/images/studio-N.webp` files. Each individual prompt follows the common text below.

Use the image as precise jewellery reference for a high jewellery fashion photograph for Aabharana Closet. Create a photoreal editorial portrait, vertical 4:5. A real-looking adult South Indian professional fashion model age 30 wearing the exact Indian gold-tone temple necklace(s) and BOTH matching jhumka earrings from the product photo. Fidelity is critical. Preserve the exact count of chains, pendant motifs, beads, settings, jewellery proportions and colours. The jewellery is the hero in exceptionally crisp focus, delicate natural patina and lifelike highlights, visibly articulated links and realistic gravity. No other jewellery whatsoever, no additional necklaces, no hands near jewellery, no text, no logos. Include whole head and complete jewellery to below lowest pendant within frame. Composition is luxurious, natural confident pose, swept-back neat low bun, tiny bindi, luminous natural skin with fine pores. Exquisite traditional silk sari draped low enough over shoulder to leave necklaces and earrings entirely unobstructed. Soft directional Rembrandt light with rich shadows, a refined, intimate fine-grain medium-format portrait, timeless couture print ad.

- [Portrait 10](public/images/worn-10.webp) - A regal softly smiling model with a round face and soft brown skin wearing a deep garnet-red silk sari in three quarter pose facing slightly to her right, eyes lowered, dark mahogany studio background. Frame to waist so both the long AND short layered chunky gold paisley Lakshmi necklaces are visible in full exactly as the reference with red accents at shoulders of BOTH pendants. Gold fringed earrings.
- [Portrait 11](public/images/worn-11.webp) - A model in a beautiful indigo silk sari, a natural smile, muted clay background. Single gold long necklace with multiple small openwork disc drops alternating with sculptural links. Only small matching earrings. Frame to waist.
- [Portrait 30](public/images/worn-30.webp) - A model turned gently to her left, a serene smile, muted rose pink silk sari against a warm earthy dark-red background. One long haram with green and pink peacock pendant and cream pearl fringe. Frame to waist.
- [Portrait 35](public/images/worn-35.webp) - A model with a sculptural face, warm brown skin, elegant long neck and a few jasmine buds in her bun. Turn head slightly to the left gazing off to the side with a soft smile. Warm ivory Kasavu sari with a narrow antique gold woven border. Rich dark olive-green background dappled with soft light. One broad short temple collar with seated Lakshmi relief, flanking birds and a fringe of pale sage and white pearls. The matching earrings have the small red upper stone.
- [Portrait 36](public/images/worn-36.webp) - A confident graceful model with deep warm brown skin and expressive almond eyes looking into the lens, subtle head tilt, emerald-green Kanjivaram silk with thin gold border, muted warm ochre plaster background with a play of light. Keep the two joined rows and the large ornate seated Lakshmi pendant with its seven deep GREEN bead drops and green-fringed gold bell jhumkas.

## December 29 additions

The v4 migration adds model views to v3 studio galleries and both velvet covers and model views to older v2 galleries. It updates an existing listing only when the SKU, cover and full ordered gallery still match the import. It preserves pricing, stock visibility and admin changes. Before publishing, compare the generated covers with the actual pieces, especially bead counts, clasps and stone settings.

All 35 additions have a model view in the second gallery position. The v5 catalogue separates the Emerald Fan set from the choker. The set opens with studio-231650310.webp followed by the vaddanam close-up worn-230249527.webp. The choker keeps worn-232235182.webp. The old teal-sari portrait is no longer assigned to either gallery. The Bridal Jewellery collection reuses the bridal category ID, four existing combos, the Victorian Nakshi Bridal Combo and the Emerald Fan set. These are AI styling illustrations with approximate fit. Source photos provide relative proportions but no physical measurements. The shorter matching Chandra Haram piece is styled as a bracelet. Confirm its intended use and verify lengths, pendant widths and fit with the owner before publishing. The gallery uses worn-ID.webp for the full view and look-ID.webp for previews.

The new batch contains 74 photographs. The repeated 235951719 file is included once. Video clips remain in the private source folder. Gallery numbers below identify the time portion of each PXL filename. The first photo ID identifies the source for each of the 35 AI studio covers. The Emerald Fan complete bridal set has a separate cover from photo 231650310. Each has a gallery file (studio-ID.webp) and a smaller card file (card-ID.webp). All 73 distinct original views remain available in the galleries. All prices are sample DKK values. Confirm pricing and physical stock before launch.

| Piece | Group | Gallery |
| --- | --- | --- |
| Two-Layer Floral Haram | Long haram | 223731584 |
| Ashta Lakshmi Kasu Duo | Combo set | 000825434, 000819684 |
| Chandra Haram Combo | Combo set | 235449516 |
| Green Drop Ear Chains | Champa Swaralu | 004027697, 004025853 |
| Pearl Drape Ear Chains | Champa Swaralu | 004140043, 004141294 |
| Floral Champa Swaralu | Champa Swaralu | 004230647, 004224613 |
| Lakshmi Pearl Hair Ornament | Hair jewellery | 003929216, 003918368 |
| Scalloped CZ Choker | Choker | 232812961 |
| Emerald Fan Choker | Choker | 232235182, 232151297 |
| Emerald Fan Bridal Set | Complete set using existing stock | 231650310, 231538992, 231514157, 231702260 |
| Emerald Fringe Long Haram | Long haram | 231956586 |
| Emerald Lattice Hip Belt | Hip belt | 230249527, 230226111, 230258690 |
| Nakshi Temple Hip Belt | Hip belt | 225629021, 225514818 |
| Pear Drop Necklace | Necklace set | 235138986 |
| Green Floral Haram Duo | Combo set | 000003382, 235951719, 235731387, 235723762 |
| Kasu Temple Combo | Combo set | 000340161 |
| Sunburst Gold Replica Set | Necklace set | 001507272 |
| Emerald Leaf Necklace | Necklace set | 001221698, 001204203, 001157501 |
| White Bead Kempu Necklace | Necklace set | 233128477 |
| Fine Band Kante | Kante | 233808568 |
| Ruby Sun Kante | Kante | 001817643, 001839593 |
| Lotus Kante | Kante | 234341328 |
| Peacock Medallion Set | Necklace set | 234828757, 234823625 |
| Floral Halo Black Beads | Single chain | 002102260, 002209376, 002132193, 002309705, 003223048, 003224876 |
| Six-Sided Bloom Black Beads | Single chain | 002653244, 002650735 |
| Dew Flower Black Beads | Single chain | 002458743, 002512352 |
| Petal Drop Black Beads | Single chain | 002729131, 002731873 |
| Crescent Drop Black Beads | Single chain | 002813667, 002817807 |
| Three Leaves Black Beads | Single chain | 003007477, 003003428 |
| Bloom & Bow Black Beads | Single chain | 002911709, 002909654 |
| Infinity Vine Black Beads | Single chain | 003049432, 003046446 |
| Crystal Cascade Black Beads | Single chain | 003205158, 003202434 |
| Green & Pearl Fringe Black Beads | Single chain | 003358821, 003335695 |
| Golden Orb Black Beads | Single chain | 003459991, 003503251 |
| Midnight Bell Black Beads | Single chain | 003607334, 003612973, 003604373 |
| Little Square Black Beads | Single chain | 003645966, 003643080 |

The Emerald Fan Choker has a complete bridal option. The long haram and hip belt use their own stock IDs. The Green Floral Haram Duo includes the close-ups in doubt_for_me. The Lakshmi pearl ornament is listed under Hair jewellery. The round floral pendant on the black bust and blush fabric is treated as one Black Beads design. Confirm these groupings with the owner.
