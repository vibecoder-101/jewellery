import { useState } from 'react';
import { Check, Save, Download } from 'lucide-react';
import { cardPhoto, buyOnly, formatMoney } from '../data/catalog';
import { matches, exportCsv, stockInCategory } from './operations';

const columns = [
  ['1', '1 day'],
  ['3', '3 days'],
  ['5', '5 days'],
  ['7', '7 days'],
  ['deposit', 'Deposit'],
  ['sale', 'Sale'],
];
const valueOf = (entry, k) => entry?.rates?.[k] ?? entry?.[k] ?? '';
const values = (entry) =>
  Object.fromEntries(columns.map(([key]) => [key, valueOf(entry, key)]));

export default function Pricing({ store, busy, run, dirtyRef }) {
  const { products, settings } = store;
  const staging = settings.currency !== 'USD';
  const [category, setCategory] = useState('all');
  const [query, search] = useState('');
  const [missing, onlyMissing] = useState(false);
  const [drafts, set] = useState({});
  const [error, fail] = useState('');
  const count = Object.keys(drafts).length;
  const saved = products.filter((p) => p.usdDraft).length;
  const stock = stockInCategory(products, category);
  const list = stock.filter(
    (p) => matches(query, p.sku, p.name) && (!missing || !p.usdDraft),
  );
  const current = (p) => drafts[p.id] || values(staging ? p.usdDraft : p);
  function update(next) {
    dirtyRef.current = Object.keys(next).length > 0;
    set(next);
    fail('');
  }
  async function save() {
    const rows = [];
    for (const [id, entry] of Object.entries(drafts)) {
      const p = products.find((p) => p.id === id);
      for (const [k, label] of columns) {
        if (buyOnly(p) && k !== 'sale') continue;
        const amount = Number(entry[k]);
        if (
          entry[k] === '' ||
          !Number.isFinite(amount) ||
          amount < (k === 'deposit' ? 0 : 0.01) ||
          Math.round(amount * 100) / 100 !== amount
        ) {
          if (!list.includes(p)) {
            search(p.sku);
            setCategory('all');
            onlyMissing(false);
          }
          requestAnimationFrame(() =>
            document.getElementById('price-' + id + '-' + k)?.focus(),
          );
          return fail(
            p.name +
              ' · Enter a valid ' +
              label.toLowerCase() +
              ' amount with up to two decimals.',
          );
        }
      }
      rows.push({
        id,
        sku: p.sku,
        sale: Number(entry.sale),
        deposit: Number(entry.deposit),
        rates: Object.fromEntries(
          [1, 3, 5, 7].map((k) => [k, Number(entry[k])]),
        ),
      });
    }
    if (
      !staging &&
      !confirm(
        'Update USD prices for ' + rows.length + ' products in the shop?',
      )
    )
      return;
    if (await run('prices', { rows, currency: settings.currency })) update({});
  }
  function copy(p) {
    const others = list.filter(
      (item) => item.id !== p.id && buyOnly(item) === buyOnly(p),
    );
    if (
      !others.length ||
      !confirm(
        'Copy all dollar prices from ' +
          p.name +
          ' to ' +
          others.length +
          ' other matching rows in this filter? Review before saving.',
      )
    )
      return;
    update({
      ...drafts,
      ...Object.fromEntries(others.map((item) => [item.id, { ...current(p) }])),
    });
  }
  return (
    <section className="adm-card ops-pricing">
      <div className="adm-card-head">
        <div>
          <h2>{staging ? 'USD price list' : 'Product prices · USD'}</h2>
          <p className="ops-muted">
            {staging
              ? saved +
                ' of ' +
                products.length +
                ' saved. Customers still see DKK until you publish the complete price list.'
              : 'Changes apply to future orders. Existing orders keep their original amounts.'}
          </p>
        </div>
        {staging && (
          <button
            className="adm-btn"
            disabled={busy || !!count || saved !== products.length || !saved}
            onClick={() => {
              if (
                confirm(
                  'Replace all catalogue prices with the saved USD amounts? This is a one-way switch for both sample and live listings. Existing orders keep their currency.',
                )
              )
                run('publish-usd', { confirm: 'USD' });
            }}
          >
            Publish USD prices
          </button>
        )}
      </div>
      <div className="ops-tools">
        <input
          type="search"
          aria-label="Search prices"
          placeholder="Search name or SKU"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <select
          value={category}
          aria-label="Price category"
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="all">All categories</option>
          {settings.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
        {staging && (
          <label className="ops-missing">
            <input
              type="checkbox"
              checked={missing}
              onChange={(e) => onlyMissing(e.target.checked)}
            />{' '}
            Missing prices
          </label>
        )}
        <button
          className="adm-btn"
          disabled={!list.length}
          onClick={() =>
            exportCsv('catalogue-prices', [
              ['SKU', 'Name', 'Currency', ...columns.map(([, label]) => label)],
              ...list.map((p) => [
                p.sku,
                p.name,
                settings.currency,
                ...columns.map(([key]) => valueOf(p, key)),
              ]),
            ])
          }
        >
          <Download size={15} />
          Export current prices
        </button>
      </div>
      {category !== 'all' && stock.some((p) => p.setCategory === category) && (
        <p className="ops-info ops-pad">
          Includes the individual pieces in linked sets. Price changes apply
          wherever each piece is listed.
        </p>
      )}
      <div className="ops-scroll">
        <table className="ops-table ops-prices">
          <thead>
            <tr>
              <th>Product</th>
              {columns.map(([key, label]) => (
                <th key={key}>{label} $</th>
              ))}
              <th>Apply</th>
            </tr>
          </thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.id}>
                <td>
                  <div className="ops-piece">
                    <img src={cardPhoto(p.image)} alt="" loading="lazy" />
                    <span>
                      {p.name}
                      <small>
                        {p.sku} {staging && ' · ' + formatMoney(p.sale)}
                      </small>
                    </span>
                    {p.usdDraft && !drafts[p.id] && <Check size={16} />}
                  </div>
                </td>
                {columns.map(([key, label]) => (
                  <td key={key} data-heading={label + ' $'}>
                    {buyOnly(p) && key !== 'sale' ? (
                      '—'
                    ) : (
                      <input
                        id={'price-' + p.id + '-' + key}
                        type="number"
                        inputMode="decimal"
                        min={key === 'deposit' ? 0 : 0.01}
                        step=".01"
                        disabled={busy}
                        aria-label={p.sku + ' ' + label}
                        value={current(p)[key]}
                        placeholder="—"
                        onChange={(e) =>
                          update({
                            ...drafts,
                            [p.id]: { ...current(p), [key]: e.target.value },
                          })
                        }
                      />
                    )}
                  </td>
                ))}
                <td>
                  <button
                    className="ops-link"
                    disabled={busy || list.length < 2 || !current(p).sale}
                    onClick={() => copy(p)}
                  >
                    Copy to rows
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!list.length && (
          <p className="ops-pad ops-muted">No matching products.</p>
        )}
      </div>
      <div className="ops-tools ops-save">
        {error && <p role="alert">{error}</p>}
        <span>{count} rows changed</span>
        <button
          className="adm-btn"
          disabled={!count || busy}
          onClick={() => {
            if (confirm('Discard all unsaved price changes?')) update({});
          }}
        >
          Discard
        </button>
        <button
          className="adm-btn adm-btn-primary"
          disabled={!count || busy}
          onClick={save}
        >
          <Save size={15} />
          {staging ? 'Save USD draft' : 'Save prices'}
        </button>
      </div>
    </section>
  );
}
