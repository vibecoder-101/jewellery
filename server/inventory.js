import samples from './samples.json' with { type: 'json' };
import { defaults } from './logic.js';
import { COLLECTIONS } from '../src/data/catalog.js';

// Each record describes one bookable piece. Matching lengths share a set option,
// so a combined booking locks both physical necklaces.
const designs = [
  [
    'kempu-short',
    'Jadavu Kempu Short Haram',
    'jadavu',
    'Short haram',
    20,
    [20, 19],
    'A row of red floral medallions frames a gold-tone centre. Pair this shorter length with the matching long haram for a layered neckline.',
    265,
    'kempu-long',
    24,
  ],
  [
    'mint',
    'Mint Teardrop Short Haram',
    'diamond',
    'Short haram',
    26,
    [26, 25],
    'Mint-coloured drops alternate with clear floral clusters. A pear-shaped pendant echoes the matching earrings in this silver-tone replica set.',
    245,
  ],
  [
    'pearl-long',
    'Pearl Nakshi Long Haram',
    'pearl',
    'Long haram',
    17,
    [17],
    'Gold-tone reliefs sit beside a second row of pink and clear settings, finished with small clusters of pearl-like beads. The shorter necklace is available separately.',
    395,
    'pearl-short',
    14,
    [14, 13],
  ],
  [
    'pearl-short',
    'Pearl Nakshi Short Haram',
    'pearl',
    'Short haram',
    16,
    [16, 15],
    'The central relief and round pink drop sit high on the neckline. Pearl-like clusters trace the outer edge of each link.',
    285,
    'pearl-long',
    14,
    [13, 14],
  ],
  [
    'victorian',
    'Victorian Nakshi Bridal Combo',
    'victorian',
    'Combo set',
    6,
    [6, 5, 4],
    'Two lengths of white-stone scrollwork surround gold-tone reliefs. Deep green drops tie the layered necklaces, earrings and maang tikka together.',
    525,
  ],
  [
    'kasu-diamond',
    'Kasu & Diamond Replica Long Haram',
    'kasu',
    'Long haram',
    31,
    [31, 32],
    'An outer row of gold-tone coins borders a band of clear stones. A green accent sits at the centre of the pendant above a row of bead drops.',
    375,
  ],
  [
    'kemp',
    'Three-in-One Kemp Necklace',
    'jadavu',
    '3-in-1 combo',
    1,
    [1, 2, 3],
    'One necklace, three ways to wear it. Choose the round green-centred pendant, switch to the sculpted gold-tone drop, or wear the collar on its own with the jhumkas.',
    345,
  ],
  [
    'nakshi',
    'Green Drop Nakshi Set',
    'nakshi',
    'Necklace set',
    36,
    [36, 37, 38],
    'Two rows of sculpted links meet at a broad temple pendant. Green beads edge the pendant and the domes of the matching jhumkas.',
    355,
  ],
  [
    'matt-kasu',
    'Antique Matt Kasu Long Haram',
    'antique',
    'Long haram',
    8,
    [8, 7],
    'A continuous fringe of small embossed coin drops follows the entire length of this antique matt gold-tone haram.',
    295,
  ],
  [
    'kempu-long',
    'Jadavu Kempu Long Haram',
    'jadavu',
    'Long haram',
    22,
    [22, 21],
    'Red and green floral settings follow the long curve of this haram. The larger central medallion sits below the neckline of the matching short piece.',
    385,
    'kempu-short',
    24,
    [24, 23],
  ],
  [
    'antique',
    'Antique Matt Temple Combo',
    'antique',
    'Combo set',
    10,
    [10],
    'Sculpted gold-tone panels and small red accents lead to two temple pendants at different heights. The matching jhumkas repeat the relief work.',
    495,
  ],
  [
    'peacock-short',
    'Peacock Replica Short Haram',
    'kasu',
    'Short haram',
    29,
    [29],
    'A pair of peacocks meets above a fringe of pearl-like drops. The shorter length leaves space for the matching long haram.',
    265,
    'peacock-long',
    28,
    [27, 28],
  ],
  [
    'peacock-long',
    'Peacock Replica Long Haram',
    'kasu',
    'Long haram',
    30,
    [30],
    'A long band of alternating clear and red settings ends in a peacock motif with a delicate bead fringe.',
    365,
    'peacock-short',
    28,
    [28, 27],
  ],
  [
    'kasu-flower',
    'Floral Kasu Replica Haram',
    'kasu',
    'Long haram',
    11,
    [11],
    'Small floral links support a repeating fringe of openwork gold-tone discs with coloured centres. The design is shown with matching studs.',
    295,
  ],
  [
    'matt',
    'Matt Gold Temple Necklace',
    'matt',
    'Necklace set',
    35,
    [35, 34],
    'A broad, matt gold-tone collar with a raised temple centre, small pale bead drops and coordinating jhumkas.',
    285,
  ],
];
const collections = Object.fromEntries(
  COLLECTIONS.map(({ id, label }) => [id, label]),
);
const studio = (n) => '/images/studio-' + n + '.webp';
const original = (n) => '/images/detail-' + n + '.webp';
export const inventory = designs.map(
  ([
    key,
    name,
    category,
    subcategory,
    cover,
    shots,
    story,
    rate,
    pair,
    combo,
    extra = [],
  ]) => {
    const more = key === 'kemp' ? [2, 3].map(studio) : [];
    return {
      id: 'ac-' + key,
      sku: 'AC-' + key.toUpperCase(),
      name,
      category,
      subcategory,
      region: 'Indian jewellery',
      craft: collections[category],
      origin: '',
      weightGrams: 0,
      story,
      occasion:
        subcategory === 'Short haram'
          ? ['Reception', 'Festive', 'Sangeet']
          : ['Muhurtham', 'Reception', 'Festive'],
      image: studio(cover),
      photos: [
        studio(cover),
        ...more,
        ...(combo ? [studio(combo)] : []),
        ...[...shots, ...extra].map(original),
      ],
      members: pair ? ['ac-' + pair] : [],
      model: ['nakshi', 'antique', 'matt'].includes(key),
      active: true,
      bestseller: false,
      rates: { 1: rate, 3: rate + 80, 5: rate + 160, 7: rate + 240 },
      deposit: rate * 2,
      sale: rate * 9,
    };
  },
);

// Preserve admin-created listings and order references on existing installations.
export function catalogueUpdate(settings, products) {
  const updated = { ...settings };
  if (updated.hero === '/images/campaign-wine.png')
    updated.hero = defaults.hero;
  if (updated.heritage === '/images/hero-editorial.jpg')
    updated.heritage = defaults.heritage;
  const retired = products.filter(
    (p) =>
      p.active &&
      samples.some(
        (s) =>
          s.id === p.id &&
          s.image === p.image &&
          p.sku === s.sku &&
          p.name === s.name,
      ),
  );
  const added = inventory
    .filter(
      (p) =>
        !products.some(
          (old) =>
            old.id === p.id || old.sku.toLowerCase() === p.sku.toLowerCase(),
        ),
    )
    .map((p) => ({ ...p, active: settings.demo }));
  return { updated, retired, added };
}
