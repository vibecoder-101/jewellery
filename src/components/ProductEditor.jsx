import { useState } from 'react';
import { Camera, ChevronDown } from 'lucide-react';
import {
  RENTAL_TIERS,
  buyOnly,
  cardPhoto,
  formatMoney,
  setName,
} from '../data/catalog';
import { suggestedType, nextSku } from '../data/productDraft';

function Gallery({ draft, edit, upload, busy, field }) {
  const photos = draft[field] ?? [];
  const isSet = field === 'setPhotos';
  const accept = 'image/jpeg,image/png,image/webp';
  const update = (next) => edit({ ...draft, [field]: next });
  return (
    <div className="adm-gallery">
      <label className="adm-upload">
        <span>
          <Camera size={17} />{' '}
          {isSet ? 'Complete set photos' : 'Product photos'}
        </span>
        <small>
          {isSet
            ? 'Only shown for the complete set. Leave empty to share the product gallery.'
            : 'The first photo is the cover. Upload up to 30 JPEG, PNG or WebP files, 4 MB each.'}
        </small>
        <input
          type="file"
          multiple
          required={!isSet && !photos.length}
          disabled={busy || photos.length >= 30}
          accept={accept}
          onChange={(e) => upload(e.target, field)}
        />
      </label>
      {!!photos.length && (
        <div className="photo-list">
          {photos.map((src, i) => (
            <div key={src}>
              <img src={cardPhoto(src)} alt={'Photo ' + (i + 1)} />
              {i === 0 ? (
                <strong>Cover</strong>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    update([src, ...photos.filter((x) => x !== src)])
                  }
                >
                  Make cover
                </button>
              )}
              <label className="adm-replace">
                Replace
                <input
                  type="file"
                  className="sr-only"
                  accept={accept}
                  disabled={busy}
                  aria-label={
                    'Replace ' + (isSet ? 'set ' : '') + 'photo ' + (i + 1)
                  }
                  onChange={(e) => upload(e.target, field, i)}
                />
              </label>
              <button
                type="button"
                disabled={busy}
                aria-label={
                  'Remove ' + (isSet ? 'set ' : '') + 'photo ' + (i + 1)
                }
                onClick={() => update(photos.filter((x) => x !== src))}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SetEditor({ draft, edit, products, categories, busy, upload }) {
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(!!draft.members.length);
  const [choosing, choose] = useState(!draft.members.length);
  const members = products.filter((p) => draft.members.includes(p.id));
  const options = products.filter(
    (p) =>
      p.id !== draft.id &&
      !buyOnly(p) &&
      [
        p.name,
        p.sku,
        p.subcategory,
        categories.find((c) => c.id === p.category)?.label,
      ]
        .join(' ')
        .toLowerCase()
        .includes(search.toLowerCase().trim()),
  );
  const toggle = (id) =>
    edit({
      ...draft,
      setCategory:
        (draft.category === 'bridal' || draft.alsoBridal) &&
        !draft.members.length &&
        !draft.setCategory
          ? 'bridal'
          : draft.setCategory,
      members: draft.members.includes(id)
        ? draft.members.filter((m) => m !== id)
        : [...draft.members, id],
    });
  const total = (amount) =>
    formatMoney(
      [draft, ...members].reduce((sum, p) => sum + Number(amount(p) || 0), 0),
      draft.currency,
    );
  return (
    <section className="adm-form-section">
      <button
        type="button"
        className="adm-set-toggle"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <ChevronDown size={18} />{' '}
        {members.length
          ? 'Complete set · ' + (members.length + 1) + ' pieces'
          : 'Offer a complete set (optional)'}
      </button>
      {open && (
        <>
          <p>
            Link pieces that can also be booked separately. The shop adds their
            prices and deposits to the main piece and checks availability for
            all of them.
          </p>
          {!!members.length && (
            <div className="adm-selected">
              <strong>{draft.name ? setName(draft) : 'Complete set'}</strong>
              <p>
                {[
                  draft.name || 'This product',
                  ...members.map((p) => p.name),
                ].join(' + ')}
              </p>
              {members.some((p) => !p.active) && (
                <p role="alert">
                  A hidden piece keeps this set out of the shop.
                </p>
              )}
              {draft.rates[1] && draft.sale && (
                <p>
                  1 day {total((p) => p.rates[1])} · Buy {total((p) => p.sale)}
                </p>
              )}
            </div>
          )}
          <details
            className="adm-optional"
            open={choosing}
            onToggle={(e) => choose(e.currentTarget.open)}
          >
            <summary>
              {members.length
                ? 'Change linked pieces'
                : 'Choose matching pieces'}
            </summary>
            <input
              type="search"
              aria-label="Find matching pieces"
              placeholder="Search pieces by name, SKU or category"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div className="adm-member-grid">
              {options.map((p) => (
                <label key={p.id} className="adm-check-label">
                  <input
                    type="checkbox"
                    checked={draft.members.includes(p.id)}
                    onChange={() => toggle(p.id)}
                  />
                  <img
                    width="36"
                    height="40"
                    alt=""
                    loading="lazy"
                    src={cardPhoto(p.image)}
                  />
                  <span>
                    {p.name}
                    {!p.active && ' (hidden)'}
                    <small>{p.sku}</small>
                  </span>
                </label>
              ))}
              {!options.length && <p>No matching pieces.</p>}
            </div>
          </details>
          {!members.length && draft.setPhotos?.length > 0 && (
            <p role="alert">
              Saving without linked pieces will remove the set gallery.
            </p>
          )}
          {!!members.length && (
            <>
              <label>
                Complete set category
                <select
                  value={draft.setCategory || ''}
                  onChange={(e) =>
                    edit({ ...draft, setCategory: e.target.value })
                  }
                >
                  <option value="">Combo sets only</option>
                  {categories
                    .filter((c) => c.id !== 'black-beads')
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                </select>
                <small>
                  Also list the complete set in this category. The individual
                  piece keeps its own category.
                </small>
              </label>
              <Gallery {...{ draft, edit, busy, upload }} field="setPhotos" />
            </>
          )}
        </>
      )}
    </section>
  );
}

export default function ProductEditor(props) {
  const { draft, edit, products, categories, busy, upload, field, toggle } =
    props;
  const category = draft.category;
  function changeCategory(next) {
    const updated = { ...draft, category: next };
    if (!draft.id) {
      if (!draft.sku || draft.sku === nextSku(category || 'item', products))
        updated.sku = nextSku(next, products);
      if (!draft.subcategory || draft.subcategory === suggestedType[category])
        updated.subcategory = suggestedType[next] || '';
    }
    if (buyOnly(updated) && draft.members.length) {
      if (
        !confirm(
          'Black Beads are sold individually. Saving this change will remove the complete set and its photos. Continue?',
        )
      )
        return;
      updated.members = [];
    }
    edit(updated);
  }
  function suggestedField(key, label) {
    const choices = new Set(
      products
        .filter((p) => !category || p.category === category)
        .map((p) => p[key]),
    );
    return (
      <label>
        {label}
        <input
          required
          list={'options-' + key}
          value={draft[key]}
          onChange={(e) => edit({ ...draft, [key]: e.target.value })}
        />
        <datalist id={'options-' + key}>
          {[...choices].map((value) => (
            <option key={value} value={value} />
          ))}
        </datalist>
      </label>
    );
  }
  return (
    <>
      {props.focusSet && !buyOnly(draft) && <SetEditor {...props} />}
      <section className="adm-form-section">
        <h3>1. Category &amp; details</h3>
        {!!draft.members.length && (
          <p>
            These details and prices apply to the individual piece. Edit the set
            category and photos under Complete set.
          </p>
        )}
        <div className="adm-form-grid">
          <label>
            Category
            <select
              required
              value={category}
              onChange={(e) => changeCategory(e.target.value)}
            >
              <option disabled value="">
                Choose a category
              </option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          {suggestedField('subcategory', 'Subcategory')}
        </div>
        {category &&
          category !== 'bridal' &&
          !buyOnly(draft) &&
          !draft.members.length &&
          toggle(
            'alsoBridal',
            'Also show in ' + categories.find((c) => c.id === 'bridal')?.label,
          )}
        {category === 'bridal' && (
          <p>
            A whole bridal combo sold or rented together needs just one SKU. To
            link separately listed pieces, use Complete set below.
          </p>
        )}
        <div className="adm-form-grid">
          {field('name', 'Product name')}
          {field('sku', 'SKU')}
          {suggestedField('craft', 'Craft')}
          {field('region', 'Region')}
        </div>
        {field('story', 'Description', 'textarea')}
        <details className="adm-optional">
          <summary>Origin, weight &amp; occasions (optional)</summary>
          <div className="adm-form-grid">
            {field('origin', 'Origin', 'text', false)}
            {field('weightGrams', 'Weight in grams', 'number', false)}
          </div>
          <label>
            Occasions · comma separated
            <input
              defaultValue={draft.occasion.join(', ')}
              onChange={(e) =>
                edit({
                  ...draft,
                  occasion: e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
            />
          </label>
        </details>
      </section>
      <section className="adm-form-section">
        <h3>
          2. {draft.members.length ? 'Individual piece photos' : 'Photos'}
        </h3>
        <Gallery {...{ draft, edit, busy, upload }} field="photos" />
      </section>
      <section className="adm-form-section">
        <h3>3. Prices in {draft.currency}</h3>
        {buyOnly(draft) && (
          <p>
            Black Beads are sold individually. Only the selling price is needed.
          </p>
        )}
        <div className="adm-form-grid">
          {!buyOnly(draft) &&
            RENTAL_TIERS.map((t) => (
              <label key={t.id}>
                {t.label}
                <input
                  type="number"
                  min=".01"
                  step=".01"
                  required
                  value={draft.rates[t.id] ?? ''}
                  onChange={(e) =>
                    edit({
                      ...draft,
                      rates: {
                        ...draft.rates,
                        [t.id]: e.target.value === '' ? '' : +e.target.value,
                      },
                    })
                  }
                />
              </label>
            ))}
          {field('sale', 'Selling price', 'number')}
          {!buyOnly(draft) && field('deposit', 'Refundable deposit', 'number')}
        </div>
      </section>
      {!props.focusSet && !buyOnly(draft) && <SetEditor {...props} />}
      <section className="adm-form-section">
        <h3>4. Visibility</h3>
        <div className="adm-form-grid">
          {toggle('active', 'Visible in shop')}
          {toggle('bestseller', 'Feature in Bestsellers')}
        </div>
      </section>
    </>
  );
}
