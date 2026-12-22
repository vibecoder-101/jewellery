// Luxury Pan-Indian Heritage Rental Catalog — inspired by Kishandas & Co.
// All bookings are evaluated against real ISO date windows with +2 day arrival buffer & +1 day pickup buffer.

export const RENTAL_TIERS = [
  { id: 3, label: '3 Days', sub: 'Single Function', multiplier: 1.0 },
  { id: 5, label: '5 Days', sub: 'Wedding Window', multiplier: 1.38 },
  { id: 7, label: '7 Days', sub: 'Destination Edit', multiplier: 1.72 },
];

export const CATEGORIES = [
  { id: 'all', label: 'View All', image: null },
  { id: 'necklaces', label: 'Necklaces', image: '/images/kasulaperu-haram.jpg' },
  { id: 'chokers', label: 'Chokers', image: '/images/nizami-choker.jpg' },
  { id: 'earrings', label: 'Earrings', image: '/images/edit-jadau-silk.jpg' },
  { id: 'temple', label: 'Temple Sets', image: '/images/edit-temple-maroon.jpg' },
  { id: 'bangles', label: 'Bangles', image: '/images/edit-emerald-velvet.jpg' },
  { id: 'rings', label: 'Rings', image: '/images/edit-polki-ring.jpg' },
  { id: 'bridal', label: 'Celebrations', image: '/images/edit-bridal-celebration.jpg' },
];

export const CURATED_EDITS = [
 {id:'fine-polki',title:'Polki & kundan',subtitle:'Uncut stones in traditional gold settings',filter:{region:'North & Deccan'},image:'/images/edit-polki-ring.jpg'},
 {id:'temple',title:'Temple gold',subtitle:'Nakshi reliefs and deep red kemp stones',filter:{region:'South Heritage'},image:'/images/edit-temple-maroon.jpg'},
 {id:'modern',title:'Modern classics',subtitle:'Sculptural gold for a silk sari or evening dress',filter:{region:'Contemporary'},image:'/images/edit-emerald-velvet.jpg'},
 {id:'light',title:'A touch of gold',subtitle:'Lightweight earrings for intimate gatherings',filter:{category:'earrings'},image:'/images/edit-jadau-silk.jpg'},
 {id:'bridal',title:'The wedding edit',subtitle:'Bridal jewellery for the muhurtham',filter:{occasion:'Muhurtham'},image:'/images/edit-bridal-celebration.jpg'},
];

// Helper to build realistic upcoming booked date windows relative to today (Dec 2026)
export const JEWELLERY_CATALOG = [
  {
    id: 'ab-01',
    sku: 'AB-NZ-104',
    name: 'Padmavati Lotus Jadau Medallion',
    subtitle: 'Uncut Polki, Burmese Ruby & Meenakari Reverse',
    category: 'necklaces',
    region: 'North & Deccan',
    craft: 'Nizami Jadau & Meenakari',
    origin: 'Hyderabad & Jaipur',
    occasion: ['Sangeet', 'Reception', 'Festive'],
    baseRent3Day: 4800,
    deposit: 14000,
    retailValue: 285000,
    weightGrams: 54,
    metal: '22k Gold Vermeil on Silver Core',
    image: '/images/hero-pendant-front.jpg',
    backImage: '/images/hero-pendant-back.jpg',
    imageFit: 'contain',
    darkStage: true,
    featuredHero: true,
    nextAvailableText: 'Available Dec 26 – Jan 18',
    story: 'Twelve polki petals form a lotus on the front of this medallion. Turn it over to see two peacocks in red and green meenakari.',
    bookedRanges: [
      { start: '2026-12-23', end: '2026-12-25' },
      { start: '2027-01-19', end: '2027-01-24' },
      { start: '2027-02-05', end: '2027-02-09' },
    ],
    hotspots: [
      {
        id: 'polki',
        side: 'front',
        x: 50,
        y: 52,
        title: 'Burmese Ruby Core',
        detail: 'Natural cabochon rubies encircled by hand-twisted 22k gold rava granulation.',
      },
      {
        id: 'petals',
        side: 'front',
        x: 68,
        y: 44,
        title: 'Uncut Flat Polki',
        detail: 'Sixteen syndicate-grade polki slices foil-backed with traditional kundan setting.',
      },
      {
        id: 'emerald',
        side: 'front',
        x: 50,
        y: 83,
        title: 'Zambian Emerald Drop',
        detail: 'Removable pear-cut drop (6.2g) allowing contemporary collarbone styling.',
      },
      {
        id: 'meenakari',
        side: 'back',
        x: 50,
        y: 48,
        title: 'Reverse Meenakari',
        detail: 'Kiln-fired royal emerald & peacock enamel — reversible for minimalist daytime drapes.',
      },
      {
        id: 'clasp',
        side: 'back',
        x: 50,
        y: 20,
        title: 'Articulated Bail & Dori',
        detail: 'Ships with both 22k antique chain (18") and hand-braided zari silk dori.',
      },
    ],
    components: [
      { id: 'pendant', name: 'Padmavati Reversible Pendant', weight: 42, rentDelta: 0, required: true },
      { id: 'chain', name: 'Antique Link Chain (18" + Dori)', weight: 12, rentDelta: 0, required: true },
      { id: 'matching-studs', name: 'Ruby Polki Ear Studs (Pair)', weight: 18, rentDelta: 1200, required: false },
      { id: 'maang-tikka', name: 'Lotus Petal Maang Tikka', weight: 14, rentDelta: 950, required: false },
    ],
    pairings: ['ab-02', 'ab-05', 'ab-07'],
  },
  {
    id: 'ab-02',
    sku: 'AB-NZ-208',
    name: 'Deccan Meher Polki Choker',
    subtitle: 'Bridal Collar with Emerald Drops & Basra Pearls',
    category: 'chokers',
    region: 'North & Deccan',
    craft: 'Kundan & Uncut Polki',
    origin: 'Old Hyderabad Atelier',
    occasion: ['Sangeet', 'Reception', 'Muhurtham'],
    baseRent3Day: 8500,
    deposit: 25000,
    retailValue: 540000,
    weightGrams: 112,
    metal: '22k Antique Gold Finish on Sterling Base',
    image: '/images/nizami-choker.jpg',
    backImage: '/images/hero-pendant-back.jpg',
    imageFit: 'cover',
    darkStage: true,
    nextAvailableText: 'Available Dec 28 – Jan 15',
    story: 'Hidden hinges let this polki collar follow the curve of the neck. Emerald drops line the lower edge.',
    bookedRanges: [
      { start: '2026-12-24', end: '2026-12-27' },
      { start: '2027-01-16', end: '2027-01-21' },
      { start: '2027-02-12', end: '2027-02-17' },
    ],
    hotspots: [
      {
        id: 'collar',
        side: 'front',
        x: 50,
        y: 52,
        title: 'Flexible Collar Articulation',
        detail: 'Individually linked polki stations sit flat without flipping or pinching.',
      },
      {
        id: 'pearls',
        side: 'front',
        x: 34,
        y: 66,
        title: 'Seed Pearl Border',
        detail: 'Hand-strung luminous freshwater pearls soften the neckline profile.',
      },
      {
        id: 'fit',
        side: 'front',
        x: 68,
        y: 36,
        title: 'Silk Zari Extender',
        detail: 'Fits neck circumferences from 12" to 17" with padded velvet lining.',
      },
    ],
    components: [
      { id: 'choker', name: 'Meher Polki Bridal Choker', weight: 88, rentDelta: 0, required: true },
      { id: 'dori', name: 'Velvet-Lined Gold Zari Dori', weight: 8, rentDelta: 0, required: true },
      { id: 'chandbali', name: 'Matching Emerald Polki Chandbalis', weight: 32, rentDelta: 2200, required: false },
      { id: 'mathapatti', name: 'Single-Strand Polki Matha Patti', weight: 28, rentDelta: 1900, required: false },
    ],
    pairings: ['ab-01', 'ab-06', 'ab-07'],
  },
  {
    id: 'ab-03',
    sku: 'AB-ST-312',
    name: 'Thanjavur Lakshmi Kasulaperu',
    subtitle: 'Heirloom Coin Haram with Deep Kemp Rubies',
    category: 'necklaces',
    region: 'South Heritage',
    craft: 'Temple Nakshi & Kemp',
    origin: 'Coimbatore & Kumbakonam',
    occasion: ['Muhurtham', 'Festive'],
    baseRent3Day: 7200,
    deposit: 21000,
    retailValue: 410000,
    weightGrams: 138,
    metal: 'Matte Antique 22k Temple Gold Finish',
    image: '/images/kasulaperu-haram.jpg',
    backImage: '/images/edit-temple-maroon.jpg',
    imageFit: 'cover',
    darkStage: true,
    nextAvailableText: 'Available Dec 22 – Jan 10',
    story: 'Fifty-two Lakshmi coins and red kemp stones form a long haram. Wear it over the pallu of a Kanjeevaram sari.',
    bookedRanges: [
      { start: '2027-01-11', end: '2027-01-16' },
      { start: '2027-01-28', end: '2027-02-02' },
    ],
    hotspots: [
      {
        id: 'coins',
        side: 'front',
        x: 38,
        y: 44,
        title: '52 Hand-Struck Kasu Coins',
        detail: 'Low-relief Gajalakshmi embossing finished with soft heirloom temple patina.',
      },
      {
        id: 'kemp',
        side: 'front',
        x: 50,
        y: 72,
        title: 'Deep Kemp Pendant',
        detail: 'Natural cabochon glass-ruby setting framed by seed pearl ghungroo fringes.',
      },
    ],
    components: [
      { id: 'haram', name: 'Lakshmi Kasulaperu Long Haram', weight: 120, rentDelta: 0, required: true },
      { id: 'tassel', name: 'Hand-Braided Maroon Silk Thread', weight: 18, rentDelta: 0, required: true },
      { id: 'jhumka-add', name: 'Temple Bell Jhumkas (Pair)', weight: 34, rentDelta: 1800, required: false },
      { id: 'oddiyanam', name: 'Mini Kemp Vaddanam Belt', weight: 165, rentDelta: 4200, required: false },
    ],
    pairings: ['ab-04', 'ab-05', 'ab-08'],
  },
  {
    id: 'ab-04',
    sku: 'AB-ST-401',
    name: 'Meenakshi Nakshi Temple Pendant',
    subtitle: 'Hand-Carved Goddess Relief on Sindoor Velvet Cord',
    category: 'temple',
    region: 'South Heritage',
    craft: 'Deep Nakshi Repoussé',
    origin: 'Madurai & Hyderabad',
    occasion: ['Muhurtham', 'Festive'],
    baseRent3Day: 5400,
    deposit: 16000,
    retailValue: 320000,
    weightGrams: 76,
    metal: '22k Antique Geru Gold Finish',
    image: '/images/edit-temple-maroon.jpg',
    backImage: '/images/kasulaperu-haram.jpg',
    imageFit: 'cover',
    darkStage: true,
    nextAvailableText: 'Available Dec 22 – Jan 25',
    story: 'Nakshi artisans worked the petals and halo in relief. The raised gold detail stands out against deep red silk.',
    bookedRanges: [
      { start: '2027-01-26', end: '2027-01-31' },
      { start: '2027-02-14', end: '2027-02-18' },
    ],
    hotspots: [
      {
        id: 'nakshi',
        side: 'front',
        x: 50,
        y: 50,
        title: 'Museum-Grade Repoussé',
        detail: 'Hand-chased antique finish with muted geru warmth — never brassy.',
      },
      {
        id: 'pearls-ghungroo',
        side: 'front',
        x: 50,
        y: 79,
        title: 'Pearl Ghungroo Drop',
        detail: 'Micro freshwater pearls move softly with every turn.',
      },
    ],
    components: [
      { id: 'nakshi-pendant', name: 'Meenakshi Temple Medallion', weight: 62, rentDelta: 0, required: true },
      { id: 'cord', name: 'Dual-Tone Gold Beaded Chain', weight: 14, rentDelta: 0, required: true },
      { id: 'kadas', name: 'Pair of Antique Nakshi Bangles', weight: 58, rentDelta: 2100, required: false },
    ],
    pairings: ['ab-03', 'ab-05', 'ab-08'],
  },
  {
    id: 'ab-05',
    sku: 'AB-CT-509',
    name: 'Vana Botanical Leaf Drops',
    subtitle: 'Articulated Contemporary Gold Earrings',
    category: 'earrings',
    region: 'Contemporary',
    craft: 'Lost-Wax Botanical Casting',
    origin: 'Jaipur Design Studio',
    occasion: ['Cocktail', 'Sangeet', 'Festive'],
    baseRent3Day: 2400,
    deposit: 7500,
    retailValue: 118000,
    weightGrams: 16,
    metal: '22k Brushed Matte Gold Vermeil',
    image: '/images/edit-jadau-silk.jpg',
    backImage: '/images/edit-jadau-silk.jpg',
    imageFit: 'cover',
    darkStage: false,
    nextAvailableText: 'Available Dec 22 – Feb 10',
    story: 'The shape of a pressed peepal leaf inspired these lightweight gold drops. Wear them with silk organza for a sangeet.',
    bookedRanges: [
      { start: '2026-12-30', end: '2027-01-03' },
    ],
    hotspots: [
      {
        id: 'weight',
        side: 'front',
        x: 50,
        y: 48,
        title: 'Featherlight 8g Per Ear',
        detail: 'Concealed tension ear-clip cushion supports zero-pull comfort for 10+ hours.',
      },
    ],
    components: [
      { id: 'earrings', name: 'Vana Botanical Drops (Pair)', weight: 16, rentDelta: 0, required: true },
      { id: 'cushions', name: 'Sterilized Comfort Ear Cushions', weight: 0, rentDelta: 0, required: true },
    ],
    pairings: ['ab-06', 'ab-07', 'ab-01'],
  },
  {
    id: 'ab-06',
    sku: 'AB-CT-604',
    name: 'Surya Twisted Heritage Kadas',
    subtitle: 'Sculptural Pair of Granulated Gold Bangles',
    category: 'bangles',
    region: 'Contemporary',
    craft: 'Hand-Twisted Granulation',
    origin: 'Mumbai & Surat',
    occasion: ['Cocktail', 'Reception', 'Festive'],
    baseRent3Day: 3200,
    deposit: 9500,
    retailValue: 165000,
    weightGrams: 64,
    metal: '22k Satin Antique Gold Finish',
    image: '/images/edit-emerald-velvet.jpg',
    backImage: '/images/edit-emerald-velvet.jpg',
    imageFit: 'cover',
    darkStage: true,
    nextAvailableText: 'Available Dec 22 – Jan 28',
    story: 'Fine rava beading follows the twist of these gold kadas. Stack them with glass bangles or wear one on each wrist.',
    bookedRanges: [
      { start: '2027-01-08', end: '2027-01-12' },
    ],
    hotspots: [
      {
        id: 'clasp-screw',
        side: 'front',
        x: 48,
        y: 52,
        title: 'Hidden Hinge Fit (2.4–2.8)',
        detail: 'Screw-pin side clasp slips comfortably over any wrist size.',
      },
    ],
    components: [
      { id: 'kada-pair', name: 'Surya Twisted Kadas (Pair)', weight: 64, rentDelta: 0, required: true },
      { id: 'velvet-box', name: 'Travel Suede Vanity Case', weight: 0, rentDelta: 0, required: true },
    ],
    pairings: ['ab-05', 'ab-07', 'ab-08'],
  },
  {
    id: 'ab-07',
    sku: 'AB-NZ-702',
    name: 'Nizam Emerald Lotus Cocktail Ring',
    subtitle: 'Uncut Polki Petals Around Natural Emerald Cabochon',
    category: 'rings',
    region: 'North & Deccan',
    craft: 'Jadau Setting',
    origin: 'Jaipur Atelier',
    occasion: ['Reception', 'Cocktail', 'Sangeet'],
    baseRent3Day: 1900,
    deposit: 6000,
    retailValue: 92000,
    weightGrams: 18,
    metal: '22k Antique Gold Vermeil',
    image: '/images/edit-polki-ring.jpg',
    backImage: '/images/edit-polki-ring.jpg',
    imageFit: 'cover',
    darkStage: false,
    nextAvailableText: 'Available Dec 22 – Feb 04',
    story: 'Eight polki petals surround an oval green cabochon. The adjustable band lets you choose which finger to wear it on.',
    bookedRanges: [
      { start: '2027-01-22', end: '2027-01-25' },
    ],
    hotspots: [
      {
        id: 'shank',
        side: 'front',
        x: 50,
        y: 50,
        title: 'Adjustable Comfort Band',
        detail: 'Smooth inner satin band comfortably adjusts from Indian ring sizes 10 to 18.',
      },
    ],
    components: [
      { id: 'ring', name: 'Emerald Lotus Statement Ring', weight: 18, rentDelta: 0, required: true },
    ],
    pairings: ['ab-01', 'ab-02', 'ab-05'],
  },
  {
    id: 'ab-08',
    sku: 'AB-BR-815',
    name: 'Utsav Navratna Jadau Bracelet',
    subtitle: 'Emerald, Ruby & Polki Heritage Bridal Bangle',
    category: 'bridal',
    region: 'North & Deccan',
    craft: 'Kundan Jadau Inlay',
    origin: 'Bikaner & Hyderabad',
    occasion: ['Muhurtham', 'Sangeet', 'Reception'],
    baseRent3Day: 4100,
    deposit: 12500,
    retailValue: 220000,
    weightGrams: 46,
    metal: '22k Antique Gold Finish',
    image: '/images/edit-bridal-celebration.jpg',
    backImage: '/images/edit-bridal-celebration.jpg',
    imageFit: 'cover',
    darkStage: false,
    nextAvailableText: 'Available Dec 25 – Jan 18',
    story: 'Rubies and emeralds alternate in gold settings along this bracelet. Try it beside a narrow gold bangle.',
    bookedRanges: [
      { start: '2026-12-22', end: '2026-12-24' },
      { start: '2027-01-19', end: '2027-01-23' },
    ],
    hotspots: [
      {
        id: 'gemstones',
        side: 'front',
        x: 52,
        y: 48,
        title: 'Flush Box-Set Gemstones',
        detail: 'Snag-free setting engineered specifically not to pull Banarasi or Kanjeevaram zari threads.',
      },
    ],
    components: [
      { id: 'bracelet', name: 'Utsav Jadau Celebration Bangle', weight: 46, rentDelta: 0, required: true },
      { id: 'companion', name: 'Add Second Matching Bangle (Pair)', weight: 46, rentDelta: 2800, required: false },
    ],
    pairings: ['ab-03', 'ab-04', 'ab-06'],
  },
  {
    id: 'ab-09',
    sku: 'AB-ST-902',
    name: 'Kanchipuram Peacock Temple Jhumkas',
    subtitle: 'Antique Gold Bell Drops with Kemp Rubies & Pearls',
    category: 'earrings',
    region: 'South Heritage',
    craft: 'Temple Nakshi & Pearl Gutta',
    origin: 'Nagercoil & Chennai',
    occasion: ['Muhurtham', 'Festive', 'Reception'],
    baseRent3Day: 2900,
    deposit: 8500,
    retailValue: 148000,
    weightGrams: 34,
    metal: '22k Antique Matte Temple Gold',
    image: '/images/temple-jhumkas.jpg',
    backImage: '/images/temple-jhumkas.jpg',
    imageFit: 'cover',
    darkStage: false,
    nextAvailableText: 'Available Dec 22 – Jan 19',
    story: 'Carved peacocks sit above gold domes edged with pearls. Detachable maati chains help support the earrings.',
    bookedRanges: [
      { start: '2027-01-20', end: '2027-01-24' },
    ],
    hotspots: [
      {
        id: 'maati',
        side: 'front',
        x: 50,
        y: 35,
        title: 'Detachable Ear Chain Included',
        detail: 'Concealed pearl-and-gold maati clips distribute weight smoothly across the hair.',
      },
      {
        id: 'dome',
        side: 'front',
        x: 50,
        y: 66,
        title: 'Hand-Tiered Pearl Fringe',
        detail: 'Softly glowing freshwater pearl drops echo antique Thanjavur temple silhouettes.',
      },
    ],
    components: [
      { id: 'jhumkas', name: 'Peacock Temple Jhumkas (Pair)', weight: 34, rentDelta: 0, required: true },
      { id: 'maati', name: 'Pearl Support Ear Chains (Maati)', weight: 12, rentDelta: 650, required: false },
    ],
    pairings: ['ab-03', 'ab-04', 'ab-08'],
  },
  {
    id: 'ab-10',
    sku: 'AB-NZ-918',
    name: 'Chandni Polki Chandbalis & Tikka',
    subtitle: 'Crescent Heirloom Earrings with Matching Maang Tikka',
    category: 'bridal',
    region: 'North & Deccan',
    craft: 'Polki, Meenakari & Basra Drops',
    origin: 'Jaipur & Old Delhi',
    occasion: ['Sangeet', 'Reception', 'Muhurtham'],
    baseRent3Day: 4600,
    deposit: 14000,
    retailValue: 265000,
    weightGrams: 52,
    metal: '22k Antique Gold Finish on Sterling Base',
    image: '/images/chandbali-tikka.jpg',
    backImage: '/images/hero-pendant-back.jpg',
    imageFit: 'cover',
    darkStage: true,
    nextAvailableText: 'Available Dec 26 – Jan 14',
    story: 'These crescent chandbalis come with a matching maang tikka. Pale green emerald drops and clusters of seed pearls trim the set.',
    bookedRanges: [
      { start: '2026-12-23', end: '2026-12-25' },
      { start: '2027-01-15', end: '2027-01-19' },
    ],
    hotspots: [
      {
        id: 'crescent',
        side: 'front',
        x: 38,
        y: 52,
        title: 'Feather-Hollowed Crescent',
        detail: 'Balanced center of gravity prevents forward tilt on long earrings.',
      },
      {
        id: 'tikka',
        side: 'front',
        x: 68,
        y: 44,
        title: 'Gentle-Lock Tikka Hook',
        detail: 'Flat silk-wrapped forehead backing stays anchored cleanly without hair tape.',
      },
    ],
    components: [
      { id: 'chandbalis', name: 'Chandni Polki Chandbalis (Pair)', weight: 36, rentDelta: 0, required: true },
      { id: 'tikka', name: 'Matching Crescent Maang Tikka', weight: 16, rentDelta: 0, required: true },
      { id: 'passa', name: 'Add Side Jhoomar / Passa', weight: 22, rentDelta: 1500, required: false },
    ],
    pairings: ['ab-02', 'ab-01', 'ab-07'],
  },
];

// Date math helpers (timezone-safe local YYYY-MM-DD — avoids IST/UTC off-by-one shift!)
export function addDays(isoDate, days) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function formatShortDate(isoDate) {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function formatINR(amount) {
  return '₹' + Math.round(amount).toLocaleString('en-IN');
}

// Compute delivery/wear/pickup timeline for an event date and rental tier
export function getRentalWindow(eventDate, tierDays = 3) {
  if (!eventDate) return null;
  const arriveDate = addDays(eventDate, -2); // arrives 2 days early for peace of mind
  const returnDate = addDays(eventDate, tierDays - 2); // return pickup day
  return {
    arriveDate,
    eventDate,
    wearEndDate: addDays(returnDate, -1),
    returnDate,
  };
}

// Check if a jewellery piece is available for a given event date + tier window
export function checkPieceAvailability(piece, eventDate, tierDays = 3) {
  if (!eventDate) return { available: true, reason: null, window: null };
  const window = getRentalWindow(eventDate, tierDays);
  const conflict = piece.bookedRanges.find(
    (range) => !(window.returnDate < range.start || window.arriveDate > range.end)
  );
  if (conflict) {
    return {
      available: false,
      conflict,
      window,
      nextOpen: addDays(conflict.end, 1),
    };
  }
  return { available: true, conflict: null, window, nextOpen: null };
}

export function calculateRentalFee(piece, tierDays = 3, selectedComponentIds = []) {
  const tier = RENTAL_TIERS.find((t) => t.id === tierDays) || RENTAL_TIERS[0];
  const extras = piece.components
    .filter((c) => !c.required && selectedComponentIds.includes(c.id))
    .reduce((sum, c) => sum + c.rentDelta, 0);
  const fee = Math.round((piece.baseRent3Day + extras) * tier.multiplier / 100) * 100;
  const weight = piece.components
    .filter((c) => c.required || selectedComponentIds.includes(c.id))
    .reduce((sum, c) => sum + c.weight, 0);
  return { fee, weight, deposit: piece.deposit + (extras > 0 ? 3500 : 0) };
}
