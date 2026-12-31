import { useState, useRef, useEffect, useCallback } from 'react';
import AdminLogin from './admin/AdminLogin';
import {
  LayoutDashboard,
  Gem,
  ShoppingBag,
  Settings,
  RefreshCw,
  LogOut,
  ExternalLink,
  Plus,
  Pencil,
  CheckCircle2,
  AlertCircle,
  Menu,
  X,
  CalendarDays,
  Wallet,
  Users,
  Tags,
} from 'lucide-react';
import { dayLabel } from './admin/operations';
import { request, readSnapshot, zones, today } from './data/catalog';
import { settlement } from './data/settlement';
import Overview from './admin/Overview';
import Products from './admin/Products';
import Availability from './admin/Availability';
import Pricing from './admin/Pricing';
import Orders, { Customers } from './admin/Orders';
import HouseDialog from './components/HouseDialog';
import ProductEditor from './components/ProductEditor';
import { newProduct } from './data/productDraft';
import './admin.css';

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

const navigation = [
  [
    'Workspace',
    [
      ['Overview', LayoutDashboard],
      ['Bookings & sales', ShoppingBag],
      ['Availability', CalendarDays],
    ],
  ],
  [
    'Catalogue',
    [
      ['Products', Gem],
      ['Pricing', Tags],
    ],
  ],
  [
    'Business',
    [
      ['Payments', Wallet],
      ['Customers', Users],
      ['Shop details', Settings],
    ],
  ],
];

const viewKey = 'closet.admin.view';
function rememberView(view) {
  try {
    if (view) sessionStorage.setItem(viewKey, JSON.stringify(view));
    else sessionStorage.removeItem(viewKey);
  } catch {
    /* The session still works if optional browser storage is disabled. */
  }
}
function savedView(settings) {
  try {
    const view = JSON.parse(sessionStorage.getItem(viewKey));
    if (
      view &&
      navigation.some(([, entries]) =>
        entries.some(([name]) => name === view.tab),
      )
    )
      return {
        tab: view.tab,
        category: settings.categories.some((c) => c.id === view.category)
          ? view.category
          : 'all',
      };
  } catch {
    /* Fall back to the overview. */
  }
  return { tab: 'Overview', category: 'all' };
}
export default function Admin() {
  const [session, setSession] = useState();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const channel = useRef(null);
  const endSession = useCallback((message = '') => {
    rememberView(null);
    setSession(null);
    setMessage(message);
  }, []);
  const expire = useCallback(
    () => endSession('Your session ended. Sign in again.'),
    [endSession],
  );
  useEffect(() => {
    let active = true;
    if ('BroadcastChannel' in window) {
      channel.current = new BroadcastChannel('closet.admin');
      channel.current.onmessage = (e) => {
        if (e.data === 'logout') endSession();
      };
    }
    const timer = setTimeout(async () => {
      try {
        const result = await request('admin/session');
        if (active) {
          if (result.store) setSession(result);
          else endSession();
        }
      } catch {
        if (active)
          endSession(
            'Unable to restore your session. Refresh or sign in again.',
          );
      }
    }, 0);
    const restore = (e) => {
      if (e.persisted) location.reload();
    };
    window.addEventListener('pageshow', restore);
    return () => {
      active = false;
      clearTimeout(timer);
      channel.current?.close();
      window.removeEventListener('pageshow', restore);
    };
  }, [endSession]);
  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(expire, Math.max(0, session.expires - Date.now()));
    return () => clearTimeout(timer);
  }, [session, expire]);
  async function login(e) {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.currentTarget);
    setBusy(true);
    setMessage('');
    try {
      const result = await request('admin/login', {
        email: data.get('email'),
        password: data.get('password'),
        remember: data.has('remember'),
      });
      rememberView(null);
      setSession(result);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    await request('admin/logout', {});
    channel.current?.postMessage('logout');
    endSession();
  }
  if (session === undefined)
    return (
      <main className="adm-restoring" role="status">
        Opening shop management…
      </main>
    );
  if (!session) return <AdminLogin {...{ login, busy, message }} />;
  return (
    <Workspace initialStore={session.store} logout={logout} expire={expire} />
  );
}

function Workspace({ initialStore, logout, expire }) {
  const [store, load] = useState(initialStore);
  const tag = useRef(null);
  const [view] = useState(() => savedView(initialStore.settings));
  const [tab, select] = useState(view.tab);
  const [initial, start] = useState({});
  const [category, setCategory] = useState(view.category);
  useEffect(() => {
    rememberView({ tab, category });
  }, [tab, category]);
  const dirty = useRef(false);
  const [revision, reset] = useState(0);
  const [draft, setDraft] = useState(null);
  function edit(next) {
    dirty.current = !!next && !!draft;
    setDraft(next);
  }
  function closeEditor() {
    if (busy || (dirty.current && !confirm('Discard unsaved changes?'))) return;
    edit(null);
    setStatus('');
  }
  const [message, notify] = useState('');
  const [isError, setIsError] = useState(false);
  const [busy, wait] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width:901px)');
    const collapse = () => setSidebarOpen(false);
    desktop.addEventListener('change', collapse);
    const close = (e) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    const warn = (e) => {
      if (dirty.current) e.preventDefault();
    };
    window.addEventListener('keydown', close);
    window.addEventListener('beforeunload', warn);
    return () => {
      desktop.removeEventListener('change', collapse);
      window.removeEventListener('keydown', close);
      window.removeEventListener('beforeunload', warn);
    };
  }, []);
  // Keep incoming bookings visible without interrupting product edits or a save.
  useEffect(() => {
    if (
      !store ||
      busy ||
      draft ||
      ![
        'Overview',
        'Bookings & sales',
        'Payments',
        'Availability',
        'Customers',
      ].includes(tab)
    )
      return;
    let active = true;
    let timer = setTimeout(async function poll() {
      if (!active) return;
      try {
        if (!document.hidden) {
          const updated = await readSnapshot('admin', tag.current);
          if (active && updated) {
            tag.current = updated.tag;
            load(updated.data);
          }
        }
      } catch (err) {
        if (active && err.status === 401) {
          active = false;
          expire();
          return;
        }
        if (active) {
          notify('Could not refresh orders. Check your connection.');
          setIsError(true);
        }
      } finally {
        if (active) timer = setTimeout(poll, 15000);
      }
    }, 15000);
    return () => {
      clearTimeout(timer);
      active = false;
    };
  }, [store, busy, draft, tab, expire]);

  function setStatus(text, error = false) {
    notify(text);
    setIsError(error);
  }

  async function run(action, body) {
    wait(true);
    setStatus('');
    try {
      const result = await request(action ? 'admin/' + action : 'admin', body);
      tag.current = null;
      load(result);
      edit(null);
      setStatus(action ? 'Saved changes successfully.' : '');
      return result;
    } catch (e) {
      if (e.status === 401) expire();
      else setStatus(e.message || 'Request failed.', true);
    } finally {
      wait(false);
    }
  }

  async function upload(input, field, replace) {
    const files = Array.from(input.files);
    input.value = '';
    if (!files.length) return;
    const gallery = field === 'photos' || field === 'setPhotos';
    if (
      gallery &&
      replace == null &&
      (draft[field]?.length ?? 0) + files.length > 30
    ) {
      setStatus('Use up to 30 photos per gallery.', true);
      return;
    }
    wait(true);
    setStatus('');
    try {
      for (const file of files) {
        const response = await fetch('/api/admin/photo', {
          method: 'POST',
          credentials: 'same-origin',
          body: file,
        });
        if (response.status === 401) {
          expire();
          return;
        }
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
          [field]: !gallery
            ? result.url
            : replace == null
              ? [...(d[field] ?? []), result.url]
              : d[field].map((src, i) => (i === replace ? result.url : src)),
        }));
      }
      setStatus('Photo uploaded. Save changes to publish.', false);
    } catch (e) {
      setStatus(e.message, true);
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
          min={type === 'number' ? (k === 'sale' ? 0.01 : 0) : undefined}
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
        {draft[k] && (
          <img className="adm-form-preview" src={draft[k]} alt="Preview" />
        )}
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
      <label className="adm-check-label">
        <input
          type="checkbox"
          checked={!!draft[k]}
          onChange={(e) => edit({ ...draft, [k]: e.target.checked })}
        />{' '}
        <span>{label}</span>
      </label>
    );
  }

  function leave() {
    if (busy || (dirty.current && !confirm('Discard unsaved price changes?')))
      return false;
    dirty.current = false;
    setSidebarOpen(false);
    setStatus('');
    window.scrollTo({ top: 0, behavior: 'instant' });
    return true;
  }
  function go(next, params = {}) {
    if (!leave()) return;
    select(next);
    start(params);
    reset((n) => n + 1);
    if (next === 'Products') setCategory(params.category || 'all');
    edit(null);
  }
  function openOrders(params = {}, payments = false) {
    go(payments ? 'Payments' : 'Bookings & sales', params);
  }
  function openProducts(category) {
    go('Products', { category });
  }
  function fresh(id) {
    return {
      ...newProduct(id, store.products),
      currency: store.settings.currency,
    };
  }
  function addProduct() {
    const id = tab === 'Products' ? category : 'all';
    if (tab !== 'Products') openProducts(id);
    edit(fresh(id === 'all' ? '' : id));
    setStatus('');
  }
  function duplicate(p) {
    const next = fresh(p.category);
    edit({
      ...next,
      name: p.name + ' copy',
      region: p.region,
      craft: p.craft,
      subcategory: p.subcategory,
      origin: p.origin,
      occasion: p.occasion,
      story: p.story,
      rates: p.rates,
      sale: p.sale,
      deposit: p.deposit,
      active: false,
    });
    setStatus(
      'Copied details and prices. Add photos for the new piece and check visibility before saving.',
    );
  }
  async function saveEditor(event) {
    event.preventDefault();
    if (busy) return;
    const product = tab === 'Products';
    const again = event.nativeEvent.submitter?.value === 'again';
    if (
      !product &&
      store.settings.demo &&
      !draft.demo &&
      !confirm(
        'Accept live orders at the current ' +
          store.settings.currency +
          ' prices? Payments are arranged manually.',
      )
    )
      return;
    const result = await run(
      product ? 'product' : 'settings',
      product ? { ...draft, weightGrams: draft.weightGrams || 0 } : draft,
    );
    if (!result) return;
    if (product) {
      if (!draft.id) {
        setCategory(draft.category);
        reset((n) => n + 1);
      }
      if (again)
        setDraft({
          ...newProduct(draft.category, result.products),
          currency: result.settings.currency,
        });
      setStatus(
        draft.name + ' saved.' + (draft.active ? '' : ' Hidden in the shop.'),
      );
    }
  }

  const { settings, products, orders } = store;
  const counts = {
    Products: products.length,
    'Bookings & sales': orders.filter((o) => o.status === 'pending').length,
    Payments: orders.filter((o) => settlement(o).action).length,
  };
  const titles = {
    Overview: dayLabel(today(settings.timeZone), { dateStyle: 'full' }),
    Products: 'Manage listings, photos and coordinated sets.',
    Availability:
      'Select a date beside a piece to review a reservation or block stock.',
    Pricing:
      settings.currency === 'USD'
        ? 'Manage rental rates, deposits and sale prices.'
        : 'Prepare dollar prices before switching the storefront to USD.',
    'Bookings & sales': 'Manage orders, deliveries and returns.',
    Payments: 'Reconcile payments, refunds and rental deposits.',
    Customers: 'View order history by customer account or guest contact.',
    'Shop details':
      'Manage checkout preferences, contact information and policies.',
  };
  const shared = {
    store,
    initial,
    busy,
    run,
    setStatus,
    go,
    openOrders,
    openProducts,
  };
  return (
    <div className="adm-shell">
      {sidebarOpen && (
        <button
          aria-label="Dismiss menu"
          className="adm-backdrop is-open"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <aside className={'adm-sidebar ' + (sidebarOpen ? 'is-open' : '')}>
        <div className="adm-side-top">
          <div className="adm-side-brand">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="adm-side-logo"
            >
              <img src="/brand/aabharana-closet.png" alt="" />
              <span>
                Aabharana
                <br />
                Closet
              </span>
            </a>
            <button
              className="adm-side-close"
              aria-label="Close sidebar"
              onClick={() => setSidebarOpen(false)}
            >
              <X size={18} />
            </button>
          </div>
          {navigation.map(([label, items]) => (
            <nav key={label} className="adm-nav-group" aria-label={label}>
              <p className="adm-nav-label">{label}</p>
              {items.map(([name, Icon]) => (
                <button
                  key={name}
                  disabled={busy}
                  className="adm-nav-item"
                  aria-pressed={tab === name}
                  onClick={() => go(name)}
                >
                  <span className="adm-nav-item-main">
                    <Icon size={17} />
                    {name}
                  </span>
                  {!!counts[name] && (
                    <span className="adm-nav-badge">{counts[name]}</span>
                  )}
                </button>
              ))}
            </nav>
          ))}
        </div>
        <div className="adm-side-foot">
          <a className="adm-nav-item" href="/" target="_blank" rel="noreferrer">
            <span className="adm-nav-item-main">
              <ExternalLink size={16} />
              View shop
            </span>
          </a>
          <button
            className="adm-nav-item"
            disabled={busy}
            onClick={async () => {
              if (!leave()) return;
              wait(true);
              try {
                await logout();
              } catch {
                setStatus(
                  'Sign out failed. Check your connection and try again.',
                  true,
                );
                wait(false);
              }
            }}
          >
            <span className="adm-nav-item-main">
              <LogOut size={16} />
              Sign out
            </span>
          </button>
        </div>
      </aside>
      <div className="adm-main" inert={sidebarOpen}>
        <header className="adm-topbar">
          <div className="adm-topbar-left">
            <button
              className="adm-burger"
              aria-label="Open menu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={18} />
            </button>
            <div>
              <h1>{tab}</h1>
              <p>{titles[tab]}</p>
            </div>
          </div>
          <div className="adm-topbar-actions">
            <span className={'ops-mode ' + (settings.demo ? '' : 'live')}>
              {settings.demo ? 'Sample mode' : 'Live shop'} ·{' '}
              {settings.currency}
            </span>
            <button
              className="adm-btn"
              aria-label="Refresh"
              title="Refresh"
              disabled={busy}
              onClick={() => {
                if (leave()) {
                  reset((n) => n + 1);
                  run();
                }
              }}
            >
              <RefreshCw size={15} />
            </button>
            {tab === 'Shop details' ? (
              <button
                className="adm-btn adm-btn-primary"
                disabled={busy}
                onClick={() => {
                  setStatus('');
                  edit(settings);
                }}
              >
                <Pencil size={14} />
                Edit shop details
              </button>
            ) : (
              ['Overview', 'Products'].includes(tab) && (
                <button
                  className="adm-btn adm-btn-primary"
                  disabled={busy}
                  onClick={addProduct}
                >
                  <Plus size={16} />
                  Add product
                </button>
              )
            )}
          </div>
        </header>
        <main className="adm-content">
          {/* Inline status banner */}
          {!draft && message && (
            <div
              role="status"
              className={'adm-toast ' + (isError ? 'is-error' : 'is-ok')}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {isError ? (
                  <AlertCircle size={16} />
                ) : (
                  <CheckCircle2 size={16} />
                )}
                {message}
              </span>
              <button
                type="button"
                aria-label="Dismiss message"
                onClick={() => setStatus('')}
              >
                <X size={15} />
              </button>
            </div>
          )}

          {tab === 'Overview' && <Overview {...shared} key={revision} />}
          {tab === 'Products' && (
            <Products
              key={revision}
              {...shared}
              {...{ edit, category, setCategory, addProduct, duplicate }}
            />
          )}
          {tab === 'Availability' && (
            <Availability key={revision} {...shared} />
          )}
          {tab === 'Pricing' && (
            <Pricing key={revision} {...shared} dirtyRef={dirty} />
          )}
          {['Bookings & sales', 'Payments'].includes(tab) && (
            <Orders key={revision} {...shared} payments={tab === 'Payments'} />
          )}
          {tab === 'Customers' && <Customers {...shared} />}
          {tab === 'Shop details' && (
            <section className="adm-card">
              <div className="adm-settings-grid">
                <div className="adm-setting-box">
                  <small>Shop mode</small>
                  <p>
                    {store.settings.demo
                      ? 'Sample pricing & draft terms (test orders only)'
                      : 'Live storefront accepting real bookings'}
                  </p>
                </div>
                <div className="adm-setting-box">
                  <small>Contact</small>
                  <p>
                    WhatsApp:{' '}
                    {store.settings.whatsapp
                      ? '+' + store.settings.whatsapp
                      : 'Not set'}
                    {'\n'}
                    Email: {store.settings.email || 'Not set'}
                  </p>
                </div>
                <div className="adm-setting-box">
                  <small>Currency &amp; time zone</small>
                  <p>
                    {settings.currency} · {zones[settings.timeZone]} time
                  </p>
                  <button className="ops-link" onClick={() => go('Pricing')}>
                    Manage prices
                  </button>
                </div>
                <div className="adm-setting-box">
                  <small>Payment preferences</small>
                  <p>
                    {settings.paymentMethods.join(' · ') || 'Arrange directly'}
                  </p>
                  <p>Manual collection · Online payments off</p>
                </div>
                <div className="adm-setting-box is-wide">
                  <small>About us</small>
                  <p>{store.settings.about}</p>
                </div>
                <div className="adm-setting-box">
                  <small>Rental terms</small>
                  <p>{store.settings.rental}</p>
                </div>
                <div className="adm-setting-box">
                  <small>Deposit refund policy</small>
                  <p>{store.settings.refund}</p>
                </div>
                <div className="adm-setting-box is-wide">
                  <small>Campaign photography</small>
                  <div className="adm-setting-imgs">
                    <div>
                      <small>Hero campaign</small>
                      <img src={store.settings.hero} alt="Hero campaign" />
                    </div>
                    <div>
                      <small>About section</small>
                      <img src={store.settings.heritage} alt="About section" />
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Product & Shop Details Editor Modal */}
      {draft && (
        <HouseDialog
          key={store.products.length}
          name="editor"
          variant="editor"
          onClose={closeEditor}
        >
          <h2 style={{ fontSize: 30, marginBottom: 18 }}>
            {tab === 'Products'
              ? draft.id
                ? draft.setCategory === category
                  ? 'Edit complete set'
                  : 'Edit product'
                : 'New product'
              : 'Shop details'}
          </h2>
          <form className="adm-form" onSubmit={saveEditor}>
            {tab === 'Products' ? (
              <ProductEditor
                {...{ draft, edit, busy, upload, field, toggle }}
                products={store.products}
                categories={settings.categories}
                focusSet={!!draft.id && draft.setCategory === category}
              />
            ) : (
              <>
                <div className="adm-form-section">
                  <h3>Store mode & contact</h3>
                  {toggle(
                    'demo',
                    'Sample pricing and draft terms · test orders only',
                  )}
                  <div className="adm-form-grid">
                    {field('whatsapp', labels.whatsapp, 'tel', false)}
                    {field('email', labels.email, 'email', false)}
                  </div>
                </div>

                <div className="adm-form-section">
                  <h3>Region &amp; checkout</h3>
                  <label>
                    Business time zone
                    <select
                      value={draft.timeZone}
                      onChange={(e) =>
                        edit({ ...draft, timeZone: e.target.value })
                      }
                    >
                      {Object.entries(zones).map(([id, label]) => (
                        <option key={id} value={id}>
                          {label} · {id}
                        </option>
                      ))}
                    </select>
                  </label>
                  <p>
                    Choose which preferences customers can request. The shop
                    arranges payment separately.
                  </p>
                  <div className="adm-form-grid">
                    {['PayPal', 'PhonePe'].map((m) => (
                      <label key={m} className="adm-check-label">
                        <input
                          type="checkbox"
                          checked={draft.paymentMethods.includes(m)}
                          onChange={(e) =>
                            edit({
                              ...draft,
                              paymentMethods: e.target.checked
                                ? [...draft.paymentMethods, m]
                                : draft.paymentMethods.filter((x) => x !== m),
                            })
                          }
                        />
                        {m}
                      </label>
                    ))}
                  </div>
                </div>
                <div className="adm-form-section">
                  <h3>Brand story &amp; reviews</h3>
                  {field('about', labels.about, 'textarea', true)}
                  {field('reviews', labels.reviews, 'textarea', false)}
                </div>

                <div className="adm-form-section">
                  <h3>Policies</h3>
                  {field('rental', labels.rental, 'textarea', true)}
                  {field('refund', labels.refund, 'textarea', true)}
                  {field('cancellation', labels.cancellation, 'textarea', true)}
                  {field('returns', labels.returns, 'textarea', true)}
                </div>

                <div className="adm-form-section">
                  <h3>Campaign imagery</h3>
                  <div className="adm-form-grid">
                    {photo('hero', 'Campaign photograph')}
                    {photo('heritage', 'About photograph')}
                  </div>
                </div>
              </>
            )}

            <div className="adm-save-bar">
              {message && (
                <p
                  role="status"
                  className={'adm-toast ' + (isError ? 'is-error' : 'is-ok')}
                >
                  {message}
                </p>
              )}
              <div className="adm-save-buttons">
                <button
                  type="button"
                  className="adm-btn"
                  disabled={busy}
                  onClick={closeEditor}
                >
                  Cancel
                </button>
                <button disabled={busy} className="adm-btn adm-btn-primary">
                  {busy ? 'Working…' : 'Save changes'}
                </button>
                {tab === 'Products' && !draft.id && (
                  <button
                    type="submit"
                    className="adm-btn"
                    value="again"
                    disabled={busy}
                  >
                    Save &amp; add another
                  </button>
                )}
              </div>
            </div>
          </form>
        </HouseDialog>
      )}
    </div>
  );
}
