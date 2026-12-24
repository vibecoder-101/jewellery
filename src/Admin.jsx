import { useState } from 'react';
import {
  request,
  formatDKK,
  CATEGORIES,
  RENTAL_TIERS,
  getRentalWindow,
} from './data/catalog';
import HouseDialog from './components/HouseDialog';

const blank = {
  sku: '',
  name: '',
  photos: [],
  category: 'necklaces',
  subcategory: '',
  weightGrams: 0,
  region: 'Contemporary',
  craft: '',
  origin: '',
  story: '',
  occasion: [],
  rates: {},
  sale: '',
  deposit: '',
  members: [],
  active: true,
  bestseller: false,
};
const labels = {
  about: 'About us',
  email: 'Business email',
  whatsapp: 'WhatsApp with country code',
  reviews: 'Approved reviews · one per line with attribution',
  rental: 'Rental terms',
  refund: 'Deposit refund policy',
  cancellation: 'Cancellation policy',
  returns: 'Returns',
};
export default function Admin() {
  const [key, setKey] = useState('');
  const [store, load] = useState(null);
  const [tab, select] = useState('Products');
  const [draft, edit] = useState(null);
  const [message, notify] = useState('');
  const [busy, wait] = useState(false);
  async function run(action, body) {
    wait(true);
    notify('');
    try {
      const result = await request(
        action ? 'admin/' + action : 'admin',
        body,
        key.trim(),
      );
      load(result);
      edit(null);
      notify(action ? 'Saved' : '');
    } catch (e) {
      notify(e.message);
    } finally {
      wait(false);
    }
  }
  async function upload(input, field) {
    const files = Array.from(input.files);
    input.value = '';
    wait(true);
    notify('');
    try {
      for (const file of files) {
        const response = await fetch('/api/admin/photo', {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + key.trim() },
          body: file,
        });
        const text = await response.text();
        let result = {};
        try {
          result = text ? JSON.parse(text) : {};
        } catch {
          result = { error: text || 'Upload failed.' };
        }
        if (!response.ok)
          throw Error(file.name + ' - ' + (result.error || 'Upload failed.'));
        edit((d) => ({
          ...d,
          [field]: field === 'photos' ? [...d.photos, result.url] : result.url,
        }));
      }
    } catch (e) {
      notify(e.message);
    } finally {
      wait(false);
    }
  }
  function field(k, label, type = 'text', required = true) {
    const Tag = type === 'textarea' ? 'textarea' : 'input';
    return (
      <label key={k}>
        {label}
        <Tag
          required={required}
          type={type}
          min={type === 'number' ? 0 : undefined}
          step={type === 'number' ? 0.01 : undefined}
          value={draft[k]}
          onChange={(e) =>
            edit({
              ...draft,
              [k]:
                type === 'number' && e.target.value !== ''
                  ? +e.target.value
                  : e.target.value,
            })
          }
        />
      </label>
    );
  }
  function photo(k, label) {
    return (
      <label>
        {label}
        {draft[k] && <img src={draft[k]} alt="Preview" />}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={busy}
          onChange={(e) => upload(e.target, k)}
        />
      </label>
    );
  }
  function toggle(k, label) {
    return (
      <label>
        <input
          type="checkbox"
          checked={draft[k]}
          onChange={(e) => edit({ ...draft, [k]: e.target.checked })}
        />{' '}
        {label}
      </label>
    );
  }
  function change(newTab) {
    select(newTab);
    notify('');
    edit(newTab === 'Shop details' ? store.settings : null);
  }
  return (
    <main className="owner page-block">
      <a href="/" className="label">
        Aabharana Closet · View shop ↗
      </a>
      <h2>Shop management</h2>
      {!store ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run();
          }}
        >
          <label>
            Admin key
            <input
              required
              autoComplete="current-password"
              type="password"
              value={key}
              onChange={(e) => setKey(e.target.value)}
            />
          </label>
          <button className="action" disabled={busy}>
            Sign in
          </button>
        </form>
      ) : (
        <>
          <div className="category-nav">
            {['Products', 'Bookings & sales', 'Shop details'].map((t) => (
              <button
                key={t}
                aria-pressed={tab === t}
                onClick={() => change(t)}
              >
                {t}
              </button>
            ))}
            <button disabled={busy} onClick={() => run()}>
              Refresh
            </button>
            <button
              disabled={busy}
              onClick={() => {
                load(null);
                setKey('');
                change('Products');
              }}
            >
              Sign out
            </button>
          </div>
          {tab === 'Products' ? (
            <>
              <button
                className="action"
                onClick={() => change('Products') || edit(blank)}
              >
                Add product
              </button>
              {store.products.map((p) => (
                <button
                  key={p.id}
                  className="suggest"
                  onClick={() => {
                    edit(p);
                    notify('');
                  }}
                >
                  <img src={p.image} alt="" />
                  <span>
                    {p.name} {!p.active && ' · Hidden'}
                    <small>
                      {p.sku} · Day {formatDKK(p.rates[1])} · Buy{' '}
                      {formatDKK(p.sale)}
                    </small>
                  </span>
                  Edit
                </button>
              ))}
            </>
          ) : tab === 'Bookings & sales' ? (
            <>
              <p>
                {store.settings.demo
                  ? 'Showing test orders only.'
                  : 'Showing live orders only.'}{' '}
                Pending orders hold stock. Confirm when accepted. Complete
                rentals only after return. Completed sales stay sold.
              </p>
              {!store.orders.length && <p>No orders yet.</p>}
              {store.orders.map((o) => (
                <article key={o.id}>
                  <div className="label">
                    {o.status} · {o.created.slice(0, 10)}
                  </div>
                  <h3>{o.customer}</h3>
                  <p>
                    {o.contact} · {o.id}
                  </p>
                  {o.items.map((line, i) => (
                    <p key={i}>
                      {line.names.join(' + ')} ·{' '}
                      {line.mode === 'buy'
                        ? 'Sale'
                        : line.date +
                          ' to return ' +
                          getRentalWindow(line.date, line.days).returnDate}{' '}
                      · {formatDKK(line.fee)}{' '}
                      {line.deposit > 0 &&
                        ' + deposit ' + formatDKK(line.deposit)}
                    </p>
                  ))}
                  <strong>
                    Total{' '}
                    {formatDKK(o.items.reduce((sum, l) => sum + l.total, 0))}
                  </strong>
                  {['pending', 'confirmed'].includes(o.status) && (
                    <div className="modes">
                      {[
                        ['confirmed', 'Confirm'],
                        ['completed', 'Complete'],
                        ['cancelled', 'Cancel order'],
                      ]
                        .filter(([s]) => s !== o.status)
                        .map(([status, label]) => (
                          <button
                            key={status}
                            disabled={busy}
                            onClick={() => {
                              if (confirm(label + ' for ' + o.customer + '?'))
                                run('status', { id: o.id, status });
                            }}
                          >
                            {label}
                          </button>
                        ))}
                    </div>
                  )}
                </article>
              ))}
            </>
          ) : (
            <button className="action" onClick={() => change(tab)}>
              Edit shop details
            </button>
          )}
          {draft && (
            <HouseDialog
              name="editor"
              variant="editor"
              onClose={() => {
                if (!busy) edit(null);
              }}
            >
              <h2>
                {tab === 'Products'
                  ? draft.id
                    ? 'Edit product'
                    : 'New product'
                  : 'Shop details'}
              </h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  run(tab === 'Products' ? 'product' : 'settings', draft);
                }}
              >
                {tab === 'Products' ? (
                  <>
                    {field('name', 'Product name')}
                    {field('sku', 'SKU')}
                    <label>
                      Product photos
                      <small>
                        Choose one or more JPEG, PNG or WebP files, up to 6 MB
                        each. Add close-ups and photos of the piece being worn.
                      </small>
                      <input
                        type="file"
                        multiple
                        disabled={busy}
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => upload(e.target, 'photos')}
                      />
                    </label>
                    <div className="photo-list">
                      {draft.photos.map((src, i) => (
                        <div key={src}>
                          <img src={src} alt={'Photo ' + (i + 1)} />
                          {i === 0 ? (
                            <strong>Cover</strong>
                          ) : (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                edit({
                                  ...draft,
                                  photos: [
                                    src,
                                    ...draft.photos.filter((x) => x !== src),
                                  ],
                                })
                              }
                            >
                              Make cover
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busy}
                            aria-label={'Remove photo ' + (i + 1)}
                            onClick={() =>
                              edit({
                                ...draft,
                                photos: draft.photos.filter((x) => x !== src),
                              })
                            }
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                    <label>
                      Category
                      <select
                        value={draft.category}
                        onChange={(e) =>
                          edit({ ...draft, category: e.target.value })
                        }
                      >
                        {CATEGORIES.slice(1).map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    {field('subcategory', 'Subcategory')}
                    {field('craft', 'Craft')}
                    {field('origin', 'Origin', 'text', false)}
                    <label>
                      Region
                      <select
                        value={draft.region}
                        onChange={(e) =>
                          edit({ ...draft, region: e.target.value })
                        }
                      >
                        {[
                          'North & Deccan',
                          'South Heritage',
                          'Contemporary',
                        ].map((r) => (
                          <option key={r}>{r}</option>
                        ))}
                      </select>
                    </label>
                    {field('story', 'Description', 'textarea')}
                    {field('weightGrams', 'Weight in grams', 'number')}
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
                    <h3>Pricing in DKK</h3>
                    {RENTAL_TIERS.map((t) => (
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
                                [t.id]: +e.target.value,
                              },
                            })
                          }
                        />
                      </label>
                    ))}
                    {field('sale', 'Selling price', 'number')}
                    {field('deposit', 'Refundable deposit', 'number')}
                    <h3>Complete set</h3>
                    <p>
                      Select additional pieces. Prices and deposits add
                      together. Each piece shares its availability with the set.
                    </p>
                    {store.products
                      .filter((p) => p.id !== draft.id)
                      .map((p) => (
                        <label key={p.id}>
                          <input
                            type="checkbox"
                            checked={draft.members.includes(p.id)}
                            onChange={(e) =>
                              edit({
                                ...draft,
                                members: e.target.checked
                                  ? [...draft.members, p.id]
                                  : draft.members.filter((id) => id !== p.id),
                              })
                            }
                          />{' '}
                          {p.name}
                          {!p.active && ' (hidden)'}
                        </label>
                      ))}
                    {toggle('bestseller', 'Feature in Bestsellers')}
                    {toggle('active', 'Visible in shop')}
                  </>
                ) : (
                  <>
                    {toggle(
                      'demo',
                      'Sample pricing and draft terms · test orders only',
                    )}
                    {Object.entries(labels).map(([k, label]) =>
                      field(
                        k,
                        label,
                        k === 'email'
                          ? 'email'
                          : k === 'whatsapp'
                            ? 'tel'
                            : 'textarea',
                        !['reviews', 'email', 'whatsapp'].includes(k),
                      ),
                    )}
                    {photo('hero', 'Campaign photograph')}
                    {photo('heritage', 'About photograph')}
                  </>
                )}
                {message && <p role="status">{message}</p>}
                <button
                  disabled={
                    busy || (tab === 'Products' && !draft.photos.length)
                  }
                  className="action"
                >
                  {busy ? 'Working…' : 'Save changes'}
                </button>
              </form>
            </HouseDialog>
          )}
        </>
      )}
      {!draft && <p role="status">{message}</p>}
    </main>
  );
}
