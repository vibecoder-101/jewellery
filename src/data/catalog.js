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
export const CATEGORIES = [
  { id: 'all', label: 'View all' },
  ...COLLECTIONS,
  { id: 'necklaces', label: 'Necklaces' },
  { id: 'chokers', label: 'Chokers' },
  { id: 'earrings', label: 'Earrings' },
  { id: 'temple', label: 'Temple Sets' },
  { id: 'bangles', label: 'Bangles' },
  { id: 'rings', label: 'Rings' },
  { id: 'bridal', label: 'Celebrations' },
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
  const groups = [
    ...types.map(({ id, label, type }) => ({
      id,
      label,
      items: products.filter(
        (p) =>
          p.subcategory.trim().toLowerCase().replace(/s$/, '') ===
          type.toLowerCase(),
      ),
    })),
    {
      id: 'combos',
      label: 'Combo sets',
      items: comboListings(products, date, days),
    },
  ].filter((group) => group.items.length);
  const covered = new Set(
    groups.flatMap((group) => group.items.map((item) => item.id)),
  );
  for (const { id, label } of categories) {
    const items = products.filter((p) => p.category === id);
    if (
      items.length &&
      (id.startsWith('cat-') || items.some((p) => !covered.has(p.id)))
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
  return dt.toLocaleDateString('en-DK', { day: 'numeric', month: 'short' });
}

export const today = () =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Copenhagen' }).format(
    new Date(),
  );
export const formatDKK = (n) =>
  new Intl.NumberFormat('da-DK', {
    style: 'currency',
    currency: 'DKK',
    currencyDisplay: 'code',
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
    !p.bookedRanges.some(
      (r) =>
        r.sale ||
        (mode === 'buy'
          ? r.end >= today()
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
  if (pieces.some((p) => !p?.active)) return null;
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
    .replace('/images/worn-', '/images/look-')
    .replace(/^\/images\/studio-(\d+)\.webp$/, '/images/card-$1.webp');
export function setPhoto(piece) {
  return (
    piece.photos.find((url) =>
      /^\/images\/studio-(14|24|28)\.webp$/.test(url),
    ) || piece.image
  );
}
// Group reciprocal short/long listings by the stock IDs used at checkout.
export function comboListings(products, date, days) {
  const seen = new Set();
  return products.flatMap((p) => {
    if (!p.members.length) return /combo/i.test(p.subcategory) ? [p] : [];
    const rent = quote(products, p.id, true, 'rent', date, days);
    if (!rent) return [];
    const key = [...rent.ids].sort().join('|');
    if (seen.has(key)) return [];
    seen.add(key);
    const buy = quote(products, p.id, true, 'buy', date, days);
    const name = / (Short|Long) Haram$/.test(p.name)
      ? p.name.replace(/ (Short|Long) Haram$/, ' Combo')
      : p.name + ' Set';
    return [
      {
        ...p,
        name,
        image: setPhoto(p),
        completeSet: true,
        subcategory: 'Combo set',
        setOpen: rent.open,
        rates: { [days]: rent.fee },
        sale: buy.fee,
      },
    ];
  });
}
export function whatsapp(number, message) {
  return 'https://wa.me/' + number + '?text=' + encodeURIComponent(message);
}
export async function request(path, data, key) {
  const response = await fetch('/api/' + path, {
    method: data ? 'POST' : 'GET',
    headers: {
      ...(data ? { 'Content-Type': 'application/json' } : {}),
      ...(key ? { Authorization: 'Bearer ' + key } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error);
  return result;
}
