import { useState } from 'react';
import {
  Plus,
  Copy,
  Pencil,
  CalendarDays,
  ExternalLink,
  Gem,
  Search,
} from 'lucide-react';
import {
  buyOnly,
  formatMoney,
  cardPhoto,
  productPath,
  setName,
  today,
} from '../data/catalog';
import { listings, matches } from './operations';

function Categories({ store, busy, run, filter, setStatus }) {
  const { categories } = store.settings;
  const [id, select] = useState('');
  const selected = categories.find((c) => c.id === id);
  return (
    <details className="adm-categories">
      <summary>Manage categories</summary>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const label = form.elements.label.value.trim().replace(/\s+/g, ' ');
          const result = await run('category', { id: id || undefined, label });
          if (result) {
            const changed = result.settings.categories.find(
              (c) => c.label === label,
            );
            if (changed) filter(changed.id);
            setStatus(
              id
                ? 'Category renamed.'
                : label +
                    ' created. Add a visible product to show it in the shop.',
            );
            select('');
            form.reset();
          }
        }}
      >
        <label>
          Category
          <select value={id} onChange={(e) => select(e.target.value)}>
            <option value="">New category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Category name
          <input
            key={id}
            name="label"
            required
            maxLength={48}
            defaultValue={selected?.label || ''}
          />
        </label>
        <button disabled={busy} className="adm-btn">
          {id ? 'Rename category' : 'Add category'}
        </button>
        {id.startsWith('cat-') && (
          <button
            className="adm-btn adm-btn-danger"
            type="button"
            disabled={busy || listings(store.products, id).length > 0}
            onClick={async () => {
              if (
                confirm('Remove this empty category?') &&
                (await run('category', { id, remove: true }))
              ) {
                select('');
                filter('all');
              }
            }}
          >
            Remove category
          </button>
        )}
      </form>
      <p>
        Move all listings, including hidden pieces and sets, before removing a
        custom category.
      </p>
    </details>
  );
}

export default function Products({
  store,
  busy,
  run,
  category,
  setCategory,
  edit,
  addProduct,
  duplicate,
  go,
  setStatus,
}) {
  const { products, settings } = store;
  const [query, search] = useState('');
  const [status, show] = useState('all');
  const [sort, order] = useState('catalogue');
  const [ids, select] = useState([]);
  const list = listings(products, category);
  const names = new Map(settings.categories.map((c) => [c.id, c.label]));
  const money = (value) => formatMoney(value, settings.currency);
  function filter(next) {
    select([]);
    setCategory(next);
    search('');
    show('all');
  }
  const now = today(settings.timeZone);
  const rows = list.filter(
    (p) =>
      matches(
        query,
        p.name,
        p.product?.name,
        p.sku,
        p.craft,
        p.subcategory,
        names.get(p.category),
        p.members.length && setName(p),
      ) &&
      (status === 'all' ||
        (status === 'visible' && p.active) ||
        (status === 'hidden' && !p.active) ||
        (status === 'bestseller' && p.bestseller) ||
        (status === 'sold' && p.bookedRanges.some((r) => r.sale))),
  );
  if (sort === 'newest') rows.reverse();
  if (sort === 'name') rows.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === 'price') rows.sort((a, b) => a.sale - b.sale);
  const selectable = rows.filter((p) => !p.product);
  async function bulk(field, value) {
    const action =
      field === 'active'
        ? value
          ? 'Publish'
          : 'Hide'
        : value
          ? 'Feature'
          : 'Unfeature';
    if (
      confirm(
        action +
          ' ' +
          ids.length +
          ' selected products? This also affects linked sets.',
      ) &&
      (await run('bulk', { ids, field, value }))
    ) {
      select([]);
      setStatus('Updated ' + ids.length + ' products.');
    }
  }
  return (
    <section className="adm-card adm-products">
      <div className="ops-tools">
        <div className="adm-search">
          <Search size={16} />
          <input
            type="search"
            aria-label="Search products"
            placeholder="Search name, SKU or craft"
            value={query}
            onChange={(e) => {
              search(e.target.value);
              select([]);
            }}
          />
        </div>
        <select
          aria-label="Filter by category"
          value={category}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="all">All categories</option>
          {settings.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Sort products"
          value={sort}
          onChange={(e) => order(e.target.value)}
        >
          <option value="catalogue">Catalogue order</option>
          <option value="newest">Newest first</option>
          <option value="name">Name A–Z</option>
          <option value="price">Sale price ↑</option>
        </select>
        {category !== 'all' && (
          <button className="adm-btn" onClick={addProduct}>
            <Plus size={15} />
            Add to {names.get(category)}
          </button>
        )}
      </div>
      <Categories {...{ store, busy, run, filter, setStatus }} />
      <div className="ops-tools">
        <div className="adm-pills" aria-label="Product status filter">
          {[
            ['all', 'All'],
            ['visible', 'Visible'],
            ['hidden', 'Hidden'],
            ['bestseller', 'Bestsellers'],
            ['sold', 'Sale holds & sold'],
          ].map(([key, label]) => (
            <button
              key={key}
              className="adm-pill"
              aria-pressed={status === key}
              onClick={() => {
                show(key);
                select([]);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="ops-muted">
          {rows.length} {rows.length === 1 ? 'listing' : 'listings'}
        </span>
      </div>
      {status === 'bestseller' && (
        <p className="ops-info ops-pad">
          Visible bestsellers appear in the homepage spotlight. When none are
          featured, the shop shows the 3D collection.
        </p>
      )}
      {!!rows.length && (
        <div className="ops-tools ops-select">
          <label>
            <input
              type="checkbox"
              aria-label="Select all pieces"
              disabled={!selectable.length || busy}
              checked={ids.length > 0 && ids.length === selectable.length}
              onChange={(e) =>
                select(e.target.checked ? selectable.map((p) => p.id) : [])
              }
            />{' '}
            {ids.length ? ids.length + ' selected' : 'Select pieces'}
          </label>
          {ids.length > 0 &&
            [
              ['active', true, 'Publish'],
              ['active', false, 'Hide'],
              ['bestseller', true, 'Feature'],
              ['bestseller', false, 'Unfeature'],
            ].map(([field, value, label]) => (
              <button
                className="adm-btn"
                key={label}
                disabled={busy}
                onClick={() => bulk(field, value)}
              >
                {label}
              </button>
            ))}
        </div>
      )}
      {rows.map((p) => {
        const source = p.product || p;
        const held = p.bookedRanges.some((r) => r.sale || r.end >= now);
        return (
          <div
            className="ops-product"
            key={p.id}
            data-selected={ids.includes(p.id)}
          >
            {p.product ? (
              <Gem size={15} />
            ) : (
              <input
                type="checkbox"
                aria-label={'Select ' + p.sku}
                checked={ids.includes(p.id)}
                disabled={busy}
                onChange={(e) =>
                  select(
                    e.target.checked
                      ? [...ids, p.id]
                      : ids.filter((id) => id !== p.id),
                  )
                }
              />
            )}
            <button
              className="suggest"
              onClick={() => {
                edit(source);
                setStatus('');
              }}
              disabled={busy}
            >
              <img src={cardPhoto(p.image)} alt="" loading="lazy" />
              <span className="adm-prod-main">
                <span className="adm-prod-name">{p.name}</span>
                <small className="adm-prod-meta">
                  {p.sku} · {names.get(p.category)}
                  {p.alsoBridal && ' · ' + names.get('bridal')}
                  {!p.product &&
                    p.setCategory &&
                    ' · Set in ' + names.get(p.setCategory)}
                </small>
                <span className="ops-tags">
                  <span
                    className={
                      'adm-badge ' + (p.active ? 'is-visible' : 'is-hidden')
                    }
                  >
                    {p.active ? 'Visible' : 'Hidden'}
                  </span>
                  {p.bestseller && (
                    <span className="adm-badge is-gold">Bestseller</span>
                  )}
                  {p.members.length > 0 && (
                    <span className="adm-badge is-set">
                      {p.product ? 'Complete set' : 'Set +' + p.members.length}
                    </span>
                  )}
                  {held && (
                    <span className="adm-badge is-gold">Reserved / sold</span>
                  )}
                </span>
              </span>
              <span className="ops-price">
                {buyOnly(p) ? 'Purchase only' : 'Day ' + money(p.rates[1])}
                <b>Buy {money(p.sale)}</b>
              </span>
              <span className="adm-edit-chip">
                <Pencil size={13} />
                <span>Edit</span>
              </span>
            </button>
            <div className="ops-actions">
              <button
                title="View availability"
                aria-label={'Availability for ' + source.sku}
                onClick={() => go('Availability', { id: p.id })}
              >
                <CalendarDays size={16} />
              </button>
              {!p.product && (
                <button
                  title="Copy as new listing"
                  aria-label={'Duplicate ' + p.sku}
                  disabled={busy}
                  onClick={() => duplicate(p)}
                >
                  <Copy size={16} />
                </button>
              )}
              {p.active && (
                <a
                  title="View in shop"
                  aria-label={'View ' + p.name}
                  href={productPath({ ...p, completeSet: !!p.product })}
                  target="_blank"
                  rel="noreferrer"
                >
                  <ExternalLink size={16} />
                </a>
              )}
            </div>
          </div>
        );
      })}
      {!rows.length && (
        <div className="adm-empty">
          <Gem size={24} />
          <h3>{list.length ? 'No matching products' : 'No products yet'}</h3>
          {list.length ? (
            <button className="ops-link" onClick={() => filter(category)}>
              Reset filters
            </button>
          ) : (
            <button className="ops-link" onClick={addProduct}>
              Create first listing
            </button>
          )}
        </div>
      )}
    </section>
  );
}
