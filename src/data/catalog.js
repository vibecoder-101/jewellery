export const RENTAL_TIERS = [1, 3, 5, 7].map((id) => ({
  id,
  label: id === 1 ? '1 Day Rental' : id + ' days',
}));
export const COLLECTIONS = [
  { id: 'jadavu', label: 'Jadavu & Kemp' },
  { id: 'pearl', label: 'Pearl Nakshi' },
  { id: 'victorian', label: 'Victorian Nakshi' },
  { id: 'nakshi', label: 'Gold Nakshi' },
  { id: 'antique', label: 'Antique Matt' },
  { id: 'matt', label: 'Matt finish' },
  { id: 'kasu', label: 'Kasu & replicas' },
  { id: 'diamond', label: 'Diamond replica' },
];
export const additionalCategories = [
  { id: 'kante', label: 'Kante jewellery' },
  { id: 'belts', label: 'Hip belts' },
  { id: 'champa', label: 'Champa Swaralu' },
  { id: 'hair', label: 'Hair jewellery' },
  { id: 'black-beads', label: 'Black Beads' },
];
export const buyOnly = (piece) => piece?.category === 'black-beads';

export const CATEGORIES = [
  { id: 'all', label: 'View all' },
  ...COLLECTIONS,
  { id: 'necklaces', label: 'Necklaces' },
  { id: 'chokers', label: 'Chokers' },
  { id: 'earrings', label: 'Earrings' },
  { id: 'temple', label: 'Temple Sets' },
  { id: 'bangles', label: 'Bangles' },
  { id: 'rings', label: 'Rings' },
  { id: 'bridal', label: 'Bridal Jewellery' },
  ...additionalCategories,
];
const types = [
  { id: 'short', label: 'Short harams', type: 'Short haram' },
  { id: 'long', label: 'Long harams', type: 'Long haram' },
  { id: 'sets', label: 'Necklace sets', type: 'Necklace set' },
];

export function shoppingGroups(
  products,
  date,
  days,
  categories = CATEGORIES.slice(1),
) {
  const combos = comboListings(products, date, days);
  const assignedSets = products
    .filter((p) => p.setCategory && p.members.length)
    .map(
      (p) =>
        combos.find((item) => item.id === p.id) ??
        setListing(products, p, date, days),
    )
    .filter(Boolean);
  const groups = [
    ...types.map(({ id, label, type }) => ({
      id,
      label,
      items: products.filter(
        (p) =>
          !buyOnly(p) &&
          p.subcategory.trim().toLowerCase().replace(/s$/, '') ===
            type.toLowerCase(),
      ),
    })),
    {
      id: 'combos',
      label: 'Combo sets',
      items: combos,
    },
  ].filter((group) => group.items.length);
  const covered = new Set(
    groups.flatMap((group) =>
      group.items
        .filter((item) => !item.completeSet || !item.setCategory)
        .map((item) => item.id),
    ),
  );
  for (const { id, label } of categories) {
    const sets = assignedSets.filter((p) => p.setCategory === id);
    const items = [
      ...sets,
      ...products.filter(
        (p) =>
          (p.category === id || (id === 'bridal' && p.alsoBridal)) &&
          !sets.some((set) => set.id === p.id),
      ),
    ];
    if (
      items.length &&
      (id === 'bridal' ||
        sets.length ||
        id.startsWith('cat-') ||
        items.some((p) => !covered.has(p.id)))
    )
      groups.push({ id, label, items });
  }
  return groups;
}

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
  return dt.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
}

export const zones = {
  'America/New_York': 'Eastern',
  'America/Chicago': 'Central',
  'America/Denver': 'Mountain',
  'America/Phoenix': 'Arizona',
  'America/Los_Angeles': 'Pacific',
  'America/Anchorage': 'Alaska',
  'Pacific/Honolulu': 'Hawaii',
  'Europe/Copenhagen': 'Copenhagen',
};
export const today = (timeZone = 'America/New_York') =>
  new Intl.DateTimeFormat('sv-SE', { timeZone }).format(new Date());
export const formatMoney = (n, currency = 'DKK') =>
  new Intl.NumberFormat(currency === 'USD' ? 'en-US' : 'da-DK', {
    style: 'currency',
    currency,
    currencyDisplay: currency === 'USD' ? 'symbol' : 'code',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(n);
export function getRentalWindow(eventDate, days) {
  if (!eventDate) return null;
  return {
    arriveDate: eventDate,
    eventDate,
    wearEndDate: addDays(eventDate, days - 1),
    returnDate: addDays(eventDate, days),
  };
}
export function available(p, mode, date, days) {
  const win = getRentalWindow(date, days);
  return (
    p.active &&
    !(mode === 'rent' && buyOnly(p)) &&
    !p.bookedRanges.some(
      (r) =>
        r.sale ||
        (mode === 'buy'
          ? r.end >= today(p.timeZone)
          : win && r.start <= win.returnDate && r.end >= win.arriveDate),
    )
  );
}
export function checkPieceAvailability(piece, date, days) {
  return {
    available: available(piece, 'rent', date, days),
    window: getRentalWindow(date, days),
  };
}
export function quote(products, id, set, mode, date, days) {
  const product = products.find((p) => p.id === id);
  if (!product?.active || (set && !product.members.length)) return null;
  const pieces = [
    product,
    ...(set
      ? product.members.map((key) => products.find((p) => p.id === key))
      : []),
  ];
  if (pieces.some((p) => !p?.active || (mode === 'rent' && buyOnly(p))))
    return null;
  const sum = (fn) =>
    Math.round(pieces.reduce((total, p) => total + fn(p), 0) * 100) / 100;
  const fee = sum((p) => (mode === 'buy' ? p.sale : p.rates[days]));
  const deposit = mode === 'buy' ? 0 : sum((p) => p.deposit);
  return {
    id,
    set,
    mode,
    date: mode === 'buy' ? '' : date,
    days: mode === 'buy' ? 1 : days,
    currency: product.currency ?? 'DKK',
    ids: pieces.map((p) => p.id),
    names: pieces.map((p) => p.name),
    fee,
    deposit,
    total: Math.round((fee + deposit) * 100) / 100,
    open: pieces.every((p) => available(p, mode, date, days)),
  };
}
export const productPath = (p) =>
  '/product/' + p.id + (p.completeSet ? '?set=1' : '');
export const cardPhoto = (url) =>
  url
    .replace('/images/closet-', '/images/preview-')
    .replace('/images/worn-', '/images/look-')
    .replace(/^\/images\/studio-(\d+)\.webp$/, '/images/card-$1.webp');
export function photoSources(url) {
  const match = /^\/images\/(studio|worn)-\d+\.webp$/.exec(url);
  if (!match) return undefined;
  const width = match[1] === 'worn' ? 640 : 630;
  return `${cardPhoto(url)} ${width}w, ${url} 1122w`;
}
export function setPhoto(piece) {
  return (
    piece.setPhotos?.[0] ||
    piece.photos.find((url) =>
      /^\/images\/studio-(14|24|28)\.webp$/.test(url),
    ) ||
    piece.image
  );
}
export function galleryPhotos(piece, set) {
  if (set && piece.setPhotos?.length) return piece.setPhotos;
  const cover = set ? setPhoto(piece) : piece.image;
  return [cover, ...piece.photos.filter((url) => url !== cover)];
}

export function setName(piece) {
  if (piece.name.endsWith(' Choker') && piece.members.length >= 2)
    return piece.name.replace(/ Choker$/, ' Bridal Set');
  if (/ (Short|Long) Haram$/.test(piece.name))
    return piece.name.replace(/ (Short|Long) Haram$/, ' Combo');
  return piece.name.endsWith(' Set') ? piece.name : piece.name + ' Set';
}
// Shared by the initial HTML and the browser when switching between a piece and its set.
export function productDetails(products, piece, completeSet) {
  if (!completeSet) return piece;
  const bundle = quote(products, piece.id, true, 'buy', '', 1);
  if (!bundle) return piece;
  return {
    ...piece,
    completeSet: true,
    name: setName(piece),
    story: 'Includes ' + bundle.names.join(' and ') + '.',
    photos: galleryPhotos(piece, true),
    sale: bundle.fee,
    bookedRanges: products
      .filter((p) => bundle.ids.includes(p.id))
      .flatMap((p) => p.bookedRanges),
  };
}
function setListing(products, p, date, days) {
  const rent = quote(products, p.id, true, 'rent', date, days);
  if (!rent) return null;
  const buy = quote(products, p.id, true, 'buy', date, days);
  return {
    ...p,
    name: setName(p),
    category: p.setCategory || p.category,
    image: setPhoto(p),
    completeSet: true,
    subcategory: 'Combo set',
    setOpen: rent.open,
    rates: { [days]: rent.fee },
    sale: buy.fee,
  };
}

// Group reciprocal short/long listings by the stock IDs used at checkout.
export function comboListings(products, date, days) {
  const seen = new Set();
  return products.flatMap((p) => {
    if (buyOnly(p)) return [];
    if (!p.members.length) return /combo/i.test(p.subcategory) ? [p] : [];
    const key = [p.id, ...p.members].sort().join('|');
    if (seen.has(key)) return [];
    const set = setListing(products, p, date, days);
    if (!set) return [];
    seen.add(key);
    return [set];
  });
}
export function whatsapp(number, message) {
  return 'https://wa.me/' + number + '?text=' + encodeURIComponent(message);
}
async function readResponse(response) {
  const result = await response.json();
  if (!response.ok)
    throw Object.assign(new Error(result.error || 'Request failed.'), {
      status: response.status,
    });
  return result;
}

export async function readSnapshot(path, tag) {
  const response = await fetch('/api/' + path, {
    credentials: 'same-origin',
    cache: 'no-store',
    headers: tag ? { 'If-None-Match': tag } : {},
  });
  if (response.status === 304) return null;
  return {
    tag: response.headers.get('etag'),
    data: await readResponse(response),
  };
}

export async function request(path, data) {
  const response = await fetch('/api/' + path, {
    method: data ? 'POST' : 'GET',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: data ? { 'Content-Type': 'application/json' } : {},
    body: data ? JSON.stringify(data) : undefined,
  });
  return readResponse(response);
}
