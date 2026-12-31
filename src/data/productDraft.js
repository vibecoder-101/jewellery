export const suggestedType = {
  bridal: 'Combo set',
  chokers: 'Choker',
  necklaces: 'Necklace set',
  belts: 'Hip belt',
  earrings: 'Earrings',
  'black-beads': 'Single chain',
  hair: 'Hair jewellery',
  champa: 'Champa Swaralu',
};

export function nextSku(category, products) {
  const prefix =
    'AC-' +
    (category.startsWith('cat-') ? 'ITEM' : category.toUpperCase()) +
    '-';
  const used = new Set(products.map((p) => p.sku.toUpperCase()));
  let n = 1;
  while (used.has(prefix + String(n).padStart(3, '0'))) n++;
  return prefix + String(n).padStart(3, '0');
}

export function newProduct(category, products) {
  return {
    category,
    sku: nextSku(category || 'item', products),
    name: '',
    photos: [],
    subcategory: suggestedType[category] || '',
    weightGrams: 0,
    region: 'Indian jewellery',
    craft: '',
    origin: '',
    story: '',
    occasion: [],
    rates: {},
    sale: '',
    deposit: '',
    members: [],
    setPhotos: [],
    setCategory: '',
    active: true,
    bestseller: false,
  };
}
