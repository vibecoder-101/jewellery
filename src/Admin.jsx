import { settlement } from './data/settlement';
import OrderPayment from './components/OrderPayment';
import { useState, useMemo, useEffect } from 'react';
import {
  LayoutDashboard,
  Gem,
  ShoppingBag,
  Settings,
  RefreshCw,
  LogOut,
  ExternalLink,
  Plus,
  Search,
  Pencil,
  CheckCircle2,
  AlertCircle,
  Clock,
  Menu,
  X,
  Eye,
  EyeOff,
  Sparkles,
  Copy,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  request,
  formatDKK,
  RENTAL_TIERS,
  buyOnly,
  cardPhoto,
  getRentalWindow,
} from './data/catalog';
import HouseDialog from './components/HouseDialog';
import './admin.css';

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

const TAB_META = {
  Overview: {
    title: 'House Overview',
    sub: 'Live catalogue metrics, pending bookings, and launch readiness.',
  },
  Products: {
    title: 'Products',
    sub: 'Manage SKUs, galleries, pricing in DKK, and coordinated sets.',
  },
  'Bookings & sales': {
    title: 'Bookings & sales',
    sub: 'Review incoming reservations, confirm accepted orders, and track returns.',
  },
  'Shop details': {
    title: 'Shop details',
    sub: 'Campaign imagery, contact info, reviews, and storefront policies.',
  },
};

export default function Admin() {
  const [key, setKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [store, load] = useState(null);
  const categories = [
    { id: 'all', label: 'All categories' },
    ...(store?.settings?.categories ?? []),
  ];
  const [categoryId, selectCategory] = useState('');
  const selectedCategory = categories.find((c) => c.id === categoryId);
  const [tab, select] = useState('Products');
  const [draft, edit] = useState(null);
  const [message, notify] = useState('');
  const [isError, setIsError] = useState(false);
  const [busy, wait] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Filters
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [prodStatus, setProdStatus] = useState('all');
  const [orderFilter, setOrderFilter] = useState('all');

  const [orderQuery, setOrderQuery] = useState('');
  const [balanceFilter, setBalanceFilter] = useState('all');
  // Keep incoming bookings visible without interrupting product edits or a save.
  useEffect(() => {
    if (
      !store ||
      busy ||
      draft ||
      !['Overview', 'Bookings & sales'].includes(tab)
    )
      return;
    let active = true;
    let timer = setTimeout(async function poll() {
      if (!active) return;
      try {
        if (!document.hidden) {
          const updated = await request('admin', null, key.trim());
          if (active) load(updated);
        }
      } catch {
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
  }, [store, busy, draft, tab, key]);

  function setStatus(text, error = false) {
    notify(text);
    setIsError(error);
  }

  async function run(action, body) {
    wait(true);
    setStatus('');
    try {
      const result = await request(
        action ? 'admin/' + action : 'admin',
        body,
        key.trim(),
      );
      load(result);
      edit(null);
      setStatus(action ? 'Saved changes successfully.' : '');
      return true;
    } catch (e) {
      setStatus(e.message || 'Request failed.', true);
    } finally {
      wait(false);
    }
  }

  async function upload(input, field) {
    const files = Array.from(input.files);
    input.value = '';
    if (!files.length) return;
    wait(true);
    setStatus('');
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
          checked={draft[k]}
          onChange={(e) => edit({ ...draft, [k]: e.target.checked })}
        />{' '}
        <span>{label}</span>
      </label>
    );
  }

  function change(newTab) {
    select(newTab);
    setStatus('');
    setSidebarOpen(false);
    edit(newTab === 'Shop details' ? store.settings : null);
  }

  // Computed metrics
  const stats = useMemo(() => {
    if (!store) return null;
    const activeProducts = store.products.filter((p) => p.active).length;
    const hiddenProducts = store.products.length - activeProducts;
    const bestsellers = store.products.filter((p) => p.bestseller).length;
    const pendingOrders = store.orders.filter(
      (o) => o.status === 'pending',
    ).length;
    const confirmedOrders = store.orders.filter(
      (o) => o.status === 'confirmed',
    ).length;
    const completedOrders = store.orders.filter(
      (o) => o.status === 'completed',
    ).length;
    const revenue = store.orders
      .filter((o) => o.status === 'confirmed' || o.status === 'completed')
      .reduce(
        (sum, o) => sum + o.items.reduce((s, line) => s + line.fee, 0),
        0,
      );
    const balances = store.orders.map(settlement);
    const deposits = balances.reduce((sum, b) => sum + b.held, 0);
    const refunds = balances.filter(
      (b) => b.action === 'refund' || b.action === 'deposit',
    );
    return {
      deposits,
      refunds,
      unpaid: balances.filter((b) => b.action === 'received').length,
      totalProducts: store.products.length,
      activeProducts,
      hiddenProducts,
      bestsellers,
      pendingOrders,
      confirmedOrders,
      completedOrders,
      revenue,
    };
  }, [store]);

  const filteredProducts = useMemo(() => {
    if (!store) return [];
    const q = query.trim().toLowerCase();
    return store.products.filter((p) => {
      if (catFilter !== 'all' && p.category !== catFilter) return false;
      if (prodStatus === 'visible' && !p.active) return false;
      if (prodStatus === 'hidden' && p.active) return false;
      if (prodStatus === 'bestseller' && !p.bestseller) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.craft || '').toLowerCase().includes(q) ||
        (p.subcategory || '').toLowerCase().includes(q)
      );
    });
  }, [store, query, catFilter, prodStatus]);

  const filteredOrders = useMemo(() => {
    if (!store) return [];
    const q = orderQuery.trim().toLowerCase();
    return store.orders.filter((o) => {
      if (orderFilter !== 'all' && o.status !== orderFilter) return false;
      const { held, action } = settlement(o);
      if (balanceFilter === 'unpaid' && action !== 'received') return false;
      if (balanceFilter === 'held' && !held) return false;
      if (balanceFilter === 'refund' && !['deposit', 'refund'].includes(action))
        return false;
      return (
        !q ||
        [o.customer, o.contact, o.id, ...o.items.flatMap((l) => l.names)].some(
          (v) => v.toLowerCase().includes(q),
        )
      );
    });
  }, [store, orderFilter, orderQuery, balanceFilter]);

  // Signed-out Luxury Split Login View
  if (!store) {
    return (
      <div className="adm-login">
        <aside className="adm-login-brand">
          <div className="adm-brand-lockup">
            <span className="adm-brand-kicker">House Console</span>
            <img
              src="/brand/aabharana-closet.png"
              className="adm-login-logo"
              alt="Aabharana Closet"
            />
          </div>
          <div className="adm-login-hero">
            <h1>Quiet control over every heirloom.</h1>
            <p>
              Curate pieces, manage availability calendars, upload gallery
              photography, and review rental or purchase requests from one calm
              workspace.
            </p>
          </div>
          <div className="adm-login-foot">
            <ShieldCheck size={15} />
            <span>Protected Admin Access</span>
          </div>
        </aside>

        <main className="adm-login-panel">
          <div className="adm-login-card">
            <a href="/" className="label">
              Aabharana Closet · View shop{' '}
              <ExternalLink size={14} className="inline-block align-middle" />
            </a>
            <h2>Shop management</h2>
            <p>Enter your private admin key to open the dashboard.</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                run();
              }}
              style={{ display: 'grid', gap: 16 }}
            >
              <label className="adm-field">
                Admin key
                <div className="adm-input-wrap">
                  <input
                    required
                    autoComplete="current-password"
                    type={showKey ? 'text' : 'password'}
                    placeholder="Enter admin key"
                    value={key}
                    onChange={(e) => setKey(e.target.value)}
                  />
                  <button
                    type="button"
                    className="adm-eye"
                    aria-label={showKey ? 'Hide key' : 'Show key'}
                    onClick={() => setShowKey((v) => !v)}
                  >
                    {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </label>

              {message && (
                <div role="status" className="adm-toast is-error">
                  <span>{message}</span>
                </div>
              )}

              <button
                className="adm-btn adm-btn-primary"
                disabled={busy}
                style={{ padding: '13px 18px' }}
              >
                {busy ? 'Signing in…' : 'Sign in'}
              </button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  const activeMeta = TAB_META[tab] || TAB_META.Products;
  const orderCounts = {
    all: store.orders.length,
    pending: store.orders.filter((o) => o.status === 'pending').length,
    confirmed: store.orders.filter((o) => o.status === 'confirmed').length,
    completed: store.orders.filter((o) => o.status === 'completed').length,
    cancelled: store.orders.filter((o) => o.status === 'cancelled').length,
  };

  return (
    <div className="adm-shell">
      {/* Mobile Sidebar Backdrop */}
      <div
        className={'adm-backdrop ' + (sidebarOpen ? 'is-open' : '')}
        onClick={() => setSidebarOpen(false)}
      />

      {/* Persistent Left Sidebar */}
      <aside className={'adm-sidebar ' + (sidebarOpen ? 'is-open' : '')}>
        <div className="adm-side-top">
          <div className="adm-side-brand">
            <div className="adm-side-logo">
              <a href="/" aria-label="Aabharana Closet home">
                <img
                  src="/brand/aabharana-closet.png"
                  alt="Aabharana Closet"
                  width="96"
                  height="96"
                />
              </a>
              <span>Shop Management</span>
            </div>
            <button
              className="adm-side-close"
              aria-label="Close sidebar"
              onClick={() => setSidebarOpen(false)}
            >
              <X size={18} />
            </button>
          </div>

          <div
            className={
              'adm-mode-pill ' + (store.settings.demo ? 'is-demo' : 'is-live')
            }
          >
            <span className="adm-mode-dot" />
            <span>{store.settings.demo ? 'Sample mode' : 'Live shop'}</span>
          </div>

          <nav className="adm-nav-group" aria-label="Dashboard overview">
            <p className="adm-nav-label">Overview</p>
            <button
              type="button"
              className="adm-nav-item"
              aria-pressed={tab === 'Overview'}
              onClick={() => change('Overview')}
            >
              <span className="adm-nav-item-main">
                <LayoutDashboard size={17} />
                <span>Overview</span>
              </span>
            </button>
          </nav>

          <nav className="adm-nav-group" aria-label="Workspace">
            <p className="adm-nav-label">Workspace</p>
            <button
              type="button"
              className="adm-nav-item"
              aria-pressed={tab === 'Products'}
              onClick={() => change('Products')}
            >
              <span className="adm-nav-item-main">
                <Gem size={17} />
                <span>Products</span>
              </span>
              <span className="adm-nav-badge">{stats.totalProducts}</span>
            </button>

            <button
              type="button"
              className="adm-nav-item"
              aria-pressed={tab === 'Bookings & sales'}
              onClick={() => change('Bookings & sales')}
            >
              <span className="adm-nav-item-main">
                <ShoppingBag size={17} />
                <span>Bookings & sales</span>
              </span>
              {stats.pendingOrders > 0 ? (
                <span className="adm-nav-badge is-alert">
                  {stats.pendingOrders}
                </span>
              ) : (
                <span className="adm-nav-badge">{store.orders.length}</span>
              )}
            </button>

            <button
              type="button"
              className="adm-nav-item"
              aria-pressed={tab === 'Shop details'}
              onClick={() => change('Shop details')}
            >
              <span className="adm-nav-item-main">
                <Settings size={17} />
                <span>Shop details</span>
              </span>
            </button>
          </nav>
        </div>

        <div className="adm-side-foot">
          <p className="adm-nav-label">Account</p>
          <a href="/" target="_blank" rel="noreferrer" className="adm-nav-item">
            <span className="adm-nav-item-main">
              <ExternalLink size={16} />
              <span>View shop</span>
            </span>
          </a>
          <button
            type="button"
            className="adm-nav-item"
            disabled={busy}
            onClick={() => {
              setSidebarOpen(false);
              run();
            }}
          >
            <span className="adm-nav-item-main">
              <RefreshCw size={16} />
              <span>Refresh</span>
            </span>
          </button>
          <button
            type="button"
            className="adm-nav-item"
            disabled={busy}
            onClick={() => {
              load(null);
              setOrderQuery('');
              setBalanceFilter('all');
              setOrderFilter('all');
              setKey('');
              select('Products');
              setStatus('');
            }}
          >
            <span className="adm-nav-item-main">
              <LogOut size={16} />
              <span>Sign out</span>
            </span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="adm-main">
        <header className="adm-topbar">
          <div className="adm-topbar-left">
            <button
              type="button"
              className="adm-burger"
              aria-label="Open menu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={18} />
            </button>
            <div>
              <h1>{activeMeta.title}</h1>
              <p>{activeMeta.sub}</p>
            </div>
          </div>

          <div className="adm-topbar-actions">
            <button
              type="button"
              className="adm-btn"
              disabled={busy}
              onClick={() => run()}
            >
              <RefreshCw size={14} />
              <span className="adm-btn-text">Refresh</span>
            </button>
            {tab === 'Shop details' ? (
              <button
                type="button"
                className="adm-btn adm-btn-primary"
                onClick={() => edit(store.settings)}
              >
                <Pencil size={13} />
                <span>Edit shop details</span>
              </button>
            ) : (
              <button
                type="button"
                className="adm-btn adm-btn-primary"
                onClick={() => {
                  select('Products');
                  setStatus('');
                  edit(blank);
                }}
              >
                <Plus size={14} />
                <span>Add product</span>
              </button>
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

          {/* KPI Strip (shown on Overview & Products for executive clarity) */}
          {(tab === 'Overview' || tab === 'Products') && (
            <section className="adm-kpis" aria-label="Store metrics">
              <div className="adm-kpi">
                <div className="adm-kpi-top">
                  <span>Catalogue</span>
                  <span className="adm-kpi-icon">
                    <Gem size={15} />
                  </span>
                </div>
                <strong>{stats.totalProducts}</strong>
                <small>
                  {stats.activeProducts} visible · {stats.hiddenProducts} hidden
                </small>
              </div>
              <div className="adm-kpi">
                <div className="adm-kpi-top">
                  <span>Pending orders</span>
                  <span className="adm-kpi-icon">
                    <Clock size={15} />
                  </span>
                </div>
                <strong>{stats.pendingOrders}</strong>
                <small>
                  {store.settings.demo ? 'Test queue' : 'Awaiting confirmation'}
                </small>
              </div>
              <div className="adm-kpi">
                <div className="adm-kpi-top">
                  <span>Bestsellers</span>
                  <span className="adm-kpi-icon">
                    <Sparkles size={15} />
                  </span>
                </div>
                <strong>{stats.bestsellers}</strong>
                <small>Featured on storefront</small>
              </div>
              <div className="adm-kpi">
                <div className="adm-kpi-top">
                  <span>Confirmed value</span>
                  <span className="adm-kpi-icon">
                    <TrendingUp size={15} />
                  </span>
                </div>
                <strong>{formatDKK(stats.revenue)}</strong>
                <small>
                  {stats.confirmedOrders} active · {stats.completedOrders}{' '}
                  completed
                </small>
              </div>
            </section>
          )}

          {/* TAB: OVERVIEW */}
          {tab === 'Overview' && (
            <div className="adm-overview-grid">
              <section className="adm-card">
                <div className="adm-card-head">
                  <h2>Recent bookings & sales</h2>
                  <button
                    type="button"
                    className="adm-btn"
                    onClick={() => change('Bookings & sales')}
                  >
                    View all
                  </button>
                </div>
                {store.orders.length === 0 ? (
                  <div className="adm-empty">
                    <ShoppingBag size={26} />
                    <h3>No orders yet</h3>
                    <p>
                      {store.settings.demo
                        ? 'Test orders placed in the shop will appear here.'
                        : 'Incoming customer bookings and purchases will appear here.'}
                    </p>
                  </div>
                ) : (
                  <div className="adm-orders">
                    {store.orders.slice(0, 4).map((o) => (
                      <article key={o.id} className="adm-order">
                        <div className="adm-order-head">
                          <div>
                            <span className={'adm-badge is-' + o.status}>
                              {o.status}
                            </span>
                            <h3>{o.customer}</h3>
                            <p className="adm-order-sub">
                              <span>{o.contact}</span>
                              <span>{o.created.slice(0, 10)}</span>
                            </p>
                          </div>
                          <strong>
                            {formatDKK(
                              o.items.reduce((sum, l) => sum + l.total, 0),
                            )}
                          </strong>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              <section className="adm-card">
                <div className="adm-card-head">
                  <h2>Launch readiness</h2>
                </div>
                <div className="adm-checklist">
                  <div className="adm-check-row">
                    {store.settings.demo ? (
                      <AlertCircle size={17} color="#9e6d1c" />
                    ) : (
                      <CheckCircle2 size={17} color="#1f5425" />
                    )}
                    <div>
                      <strong>
                        {store.settings.demo
                          ? 'Sample mode is active'
                          : 'Live mode is active'}
                      </strong>
                      <span>
                        {store.settings.demo
                          ? 'Orders are test-only and product pages have noindex.'
                          : 'Real customer bookings and SEO indexing are enabled.'}
                      </span>
                    </div>
                  </div>
                  <div className="adm-check-row">
                    {store.settings.whatsapp ? (
                      <CheckCircle2 size={17} color="#1f5425" />
                    ) : (
                      <AlertCircle size={17} color="#9e6d1c" />
                    )}
                    <div>
                      <strong>WhatsApp business number</strong>
                      <span>
                        {store.settings.whatsapp
                          ? '+' + store.settings.whatsapp
                          : 'Add your country code and number in Shop details.'}
                      </span>
                    </div>
                  </div>
                  <div className="adm-check-row">
                    {store.settings.email ? (
                      <CheckCircle2 size={17} color="#1f5425" />
                    ) : (
                      <AlertCircle size={17} color="#9e6d1c" />
                    )}
                    <div>
                      <strong>Contact email</strong>
                      <span>
                        {store.settings.email ||
                          'Optional · add in Shop details.'}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="adm-quick-actions">
                  <button
                    type="button"
                    className="adm-btn adm-btn-primary"
                    onClick={() => {
                      select('Products');
                      edit(blank);
                    }}
                  >
                    <Plus size={14} /> Add product
                  </button>
                  <button
                    type="button"
                    className="adm-btn"
                    onClick={() => change('Shop details')}
                  >
                    <Settings size={14} /> Edit details
                  </button>
                </div>
              </section>
            </div>
          )}

          {/* TAB: PRODUCTS */}
          {tab === 'Products' && (
            <section className="adm-card adm-products">
              <details className="adm-categories">
                <summary>Manage categories</summary>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    if (
                      await run('category', {
                        id: categoryId || undefined,
                        label: form.elements.label.value,
                      })
                    ) {
                      selectCategory('');
                      form.reset();
                    }
                  }}
                >
                  <label>
                    Category
                    <select
                      value={categoryId}
                      onChange={(e) => selectCategory(e.target.value)}
                    >
                      <option value="">New category</option>
                      {categories.slice(1).map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Category name
                    <input
                      key={categoryId}
                      name="label"
                      maxLength="48"
                      required
                      defaultValue={selectedCategory?.label || ''}
                    />
                  </label>
                  <button className="adm-btn" disabled={busy}>
                    {categoryId ? 'Rename category' : 'Add category'}
                  </button>
                  {categoryId.startsWith('cat-') && (
                    <button
                      type="button"
                      className="adm-btn"
                      disabled={
                        busy ||
                        store.products.some((p) => p.category === categoryId)
                      }
                      onClick={async () => {
                        if (
                          confirm('Remove this empty category?') &&
                          (await run('category', {
                            id: categoryId,
                            remove: true,
                          }))
                        ) {
                          selectCategory('');
                          setCatFilter('all');
                        }
                      }}
                    >
                      Remove category
                    </button>
                  )}
                </form>
                <p>
                  Publish a product to show its category in the shop. You can
                  remove an empty custom category.
                </p>
              </details>
              <div className="adm-toolbar">
                <div className="adm-search">
                  <Search size={15} />
                  <input
                    type="search"
                    placeholder="Search by name, SKU, or craft…"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </div>
                <div className="adm-filters">
                  <select
                    className="adm-select"
                    aria-label="Filter by category"
                    value={catFilter}
                    onChange={(e) => setCatFilter(e.target.value)}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.id === 'all' ? 'All categories' : c.label}
                      </option>
                    ))}
                  </select>
                  <div
                    className="adm-pills"
                    role="group"
                    aria-label="Product status filter"
                  >
                    {[
                      ['all', 'All'],
                      ['visible', 'Visible'],
                      ['hidden', 'Hidden'],
                      ['bestseller', 'Bestsellers'],
                    ].map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        className="adm-pill"
                        aria-pressed={prodStatus === val}
                        onClick={() => setProdStatus(val)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="adm-empty">
                  <Gem size={26} />
                  <h3>No products match these filters</h3>
                  <p>Clear your search or add a new heirloom listing.</p>
                </div>
              ) : (
                <div>
                  {filteredProducts.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className="suggest"
                      onClick={() => {
                        edit(p);
                        setStatus('');
                      }}
                    >
                      <img
                        src={cardPhoto(p.image)}
                        alt=""
                        loading="lazy"
                        decoding="async"
                      />
                      <span className="adm-prod-main">
                        <span className="adm-prod-name">
                          {p.name} {!p.active && ' · Hidden'}
                        </span>
                        <small className="adm-prod-meta">
                          <span className="adm-sku">{p.sku}</span>
                          <span>
                            {categories.find((c) => c.id === p.category)
                              ?.label || p.category}
                          </span>
                          <span>· {p.region}</span>
                        </small>
                      </span>
                      <span className="adm-prod-badges">
                        <span
                          className={
                            'adm-badge ' +
                            (p.active ? 'is-visible' : 'is-hidden')
                          }
                        >
                          {p.active ? 'Visible' : 'Hidden'}
                        </span>
                        {p.bestseller && (
                          <span className="adm-badge is-gold">Bestseller</span>
                        )}
                        {p.members?.length > 0 && (
                          <span className="adm-badge is-set">
                            Set (+{p.members.length})
                          </span>
                        )}
                      </span>
                      <span className="adm-prod-price">
                        {buyOnly(p) ? (
                          <span>Purchase only</span>
                        ) : (
                          <span>
                            Day <strong>{formatDKK(p.rates[1])}</strong>
                          </span>
                        )}
                        <span>
                          Buy <strong>{formatDKK(p.sale)}</strong>
                        </span>
                      </span>
                      <span className="adm-edit-chip">
                        <Pencil size={13} />
                        <span>Edit</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* TAB: BOOKINGS & SALES */}
          {tab === 'Bookings & sales' && (
            <section className="adm-card">
              <div className="adm-toolbar">
                <p style={{ fontSize: 13, color: '#6b5e58' }}>
                  {store.settings.demo
                    ? 'Showing test orders only.'
                    : 'Showing live orders only.'}{' '}
                  Pending orders hold stock. Complete rentals after return.
                </p>
                <div className="adm-order-search">
                  <input
                    type="search"
                    aria-label="Search orders"
                    placeholder="Customer, contact, reference or piece"
                    value={orderQuery}
                    onChange={(e) => setOrderQuery(e.target.value)}
                  />
                  <select
                    aria-label="Payment filter"
                    value={balanceFilter}
                    onChange={(e) => setBalanceFilter(e.target.value)}
                  >
                    <option value="all">All payments</option>
                    <option value="unpaid">Unpaid</option>
                    <option value="held">Deposit held</option>
                    <option value="refund">Refund or deposit due</option>
                  </select>
                </div>
                <div className="adm-balances">
                  <span>
                    Unpaid orders <strong>{stats.unpaid}</strong>
                  </span>
                  <span>
                    Deposits held{' '}
                    <strong>{formatDKK(stats.deposits / 100)}</strong>
                  </span>
                  <span>
                    Due back{' '}
                    <strong>
                      {formatDKK(
                        stats.refunds.reduce(
                          (total, b) => total + b.amount,
                          0,
                        ) / 100,
                      )}
                    </strong>
                  </span>
                </div>
                <p className="adm-payment-note">
                  Manual records only. Payments and refunds happen outside the
                  website.
                </p>
                <div
                  className="adm-pills"
                  role="group"
                  aria-label="Order status filter"
                >
                  {[
                    'all',
                    'pending',
                    'confirmed',
                    'completed',
                    'cancelled',
                  ].map((s) => (
                    <button
                      key={s}
                      type="button"
                      className="adm-pill"
                      aria-pressed={orderFilter === s}
                      onClick={() => setOrderFilter(s)}
                    >
                      {s[0].toUpperCase() + s.slice(1)} ({orderCounts[s]})
                    </button>
                  ))}
                </div>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="adm-empty">
                  <ShoppingBag size={26} />
                  <h3>No orders yet</h3>
                  <p>
                    Orders matching the selected status will appear here
                    automatically.
                  </p>
                </div>
              ) : (
                <div className="adm-orders">
                  {filteredOrders.map((o) => (
                    <article key={o.id} className="adm-order">
                      <div className="adm-order-head">
                        <div>
                          <span className={'adm-badge is-' + o.status}>
                            {o.status}
                          </span>
                          <h3>{o.customer}</h3>
                          <p className="adm-order-sub">
                            <span>{o.contact}</span>
                            <span>· {o.created.slice(0, 10)}</span>
                            <button
                              type="button"
                              className="adm-sku"
                              title="Copy order reference"
                              onClick={() => {
                                navigator.clipboard?.writeText(o.id);
                                setStatus('Copied order reference.');
                              }}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                              }}
                            >
                              {o.id.slice(0, 8)}… <Copy size={11} />
                            </button>
                          </p>
                        </div>
                      </div>

                      <div className="adm-order-lines">
                        {o.items.map((line, i) => (
                          <div key={i} className="adm-order-line">
                            <span>
                              <strong>{line.names.join(' + ')}</strong>
                              <span style={{ color: '#756861', marginLeft: 8 }}>
                                {line.mode === 'buy'
                                  ? 'Direct sale'
                                  : line.date +
                                    ' to return ' +
                                    getRentalWindow(line.date, line.days)
                                      .returnDate}
                              </span>
                            </span>
                            <span>
                              {formatDKK(line.fee)}
                              {line.deposit > 0 &&
                                ' + deposit ' + formatDKK(line.deposit)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <OrderPayment order={o} busy={busy} onRecord={run} />
                      <div className="adm-order-foot">
                        <div className="adm-order-total">
                          Total
                          <strong>
                            {formatDKK(
                              o.items.reduce((sum, l) => sum + l.total, 0),
                            )}
                          </strong>
                        </div>
                        {['pending', 'confirmed'].includes(o.status) && (
                          <div className="adm-order-actions">
                            {[
                              ['confirmed', 'Confirm'],
                              ['completed', 'Complete'],
                              ['cancelled', 'Cancel order'],
                            ]
                              .filter(([s]) => s !== o.status)
                              .map(([status, label]) => (
                                <button
                                  key={status}
                                  type="button"
                                  disabled={busy}
                                  className={
                                    'adm-btn ' +
                                    (status === 'cancelled'
                                      ? 'adm-btn-danger'
                                      : status === 'confirmed'
                                        ? 'adm-btn-primary'
                                        : '')
                                  }
                                  onClick={() => {
                                    if (
                                      confirm(
                                        label + ' for ' + o.customer + '?',
                                      )
                                    )
                                      run('status', { id: o.id, status });
                                  }}
                                >
                                  {label}
                                </button>
                              ))}
                          </div>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* TAB: SHOP DETAILS */}
          {tab === 'Shop details' && (
            <section className="adm-card">
              <div className="adm-card-head">
                <h2>Current storefront configuration</h2>
                <button
                  type="button"
                  className="adm-btn adm-btn-primary"
                  onClick={() => edit(store.settings)}
                >
                  <Pencil size={13} /> Edit shop details
                </button>
              </div>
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
          name="editor"
          variant="editor"
          onClose={() => {
            if (!busy) edit(null);
          }}
        >
          <h2 style={{ fontSize: 30, marginBottom: 18 }}>
            {tab === 'Products'
              ? draft.id
                ? 'Edit product'
                : 'New product'
              : 'Shop details'}
          </h2>
          <form
            className="adm-form"
            onSubmit={(e) => {
              e.preventDefault();
              run(tab === 'Products' ? 'product' : 'settings', draft);
            }}
          >
            {tab === 'Products' ? (
              <>
                <div className="adm-form-section">
                  <h3>Basic details</h3>
                  <div className="adm-form-grid">
                    {field('name', 'Product name')}
                    {field('sku', 'SKU')}
                  </div>
                  <div className="adm-form-grid is-3">
                    <label>
                      Category
                      <select
                        value={draft.category}
                        onChange={(e) =>
                          edit({
                            ...draft,
                            category: e.target.value,
                            members: buyOnly({ category: e.target.value })
                              ? []
                              : draft.members,
                          })
                        }
                      >
                        {categories.slice(1).map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    {field('subcategory', 'Subcategory')}
                    {field('region', 'Region')}
                  </div>
                  <div className="adm-form-grid is-3">
                    {field('craft', 'Craft')}
                    {field('origin', 'Origin', 'text', false)}
                    {field('weightGrams', 'Weight in grams', 'number')}
                  </div>
                  {field('story', 'Description', 'textarea')}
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
                </div>

                <div className="adm-form-section">
                  <h3>Product photos</h3>
                  <label>
                    Upload gallery images
                    <small>
                      Choose one or more JPEG, PNG or WebP files, up to 4 MB
                      each on Vercel. Add close-ups and photos of the piece
                      being worn.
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
                        <img src={cardPhoto(src)} alt={'Photo ' + (i + 1)} />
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
                </div>

                <div className="adm-form-section">
                  <h3>Pricing in DKK</h3>
                  <div className="adm-form-grid">
                    {buyOnly(draft) ? (
                      <p>
                        Black Beads are sold individually. Only the selling
                        price is needed.
                      </p>
                    ) : (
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
                                  [t.id]: +e.target.value,
                                },
                              })
                            }
                          />
                        </label>
                      ))
                    )}
                    {field('sale', 'Selling price', 'number')}
                    {!buyOnly(draft) &&
                      field('deposit', 'Refundable deposit', 'number')}
                  </div>
                </div>

                {!buyOnly(draft) && (
                  <div className="adm-form-section">
                    <h3>Complete set</h3>
                    <p style={{ fontSize: 12.5, color: '#756861' }}>
                      Select additional pieces. Prices and deposits add
                      together. Each piece shares its availability with the set.
                    </p>
                    <div className="adm-member-grid">
                      {store.products
                        .filter((p) => p.id !== draft.id && !buyOnly(p))
                        .map((p) => (
                          <label key={p.id} className="adm-check-label">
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
                            />
                            <span>
                              {p.name}
                              {!p.active && ' (hidden)'}
                            </span>
                          </label>
                        ))}
                    </div>
                  </div>
                )}

                <div className="adm-form-section">
                  <h3>Visibility</h3>
                  <div className="adm-form-grid">
                    {toggle('bestseller', 'Feature in Bestsellers')}
                    {toggle('active', 'Visible in shop')}
                  </div>
                </div>
              </>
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
                  <h3>Brand story & reviews</h3>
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

            {message && (
              <p
                role="status"
                className={'adm-toast ' + (isError ? 'is-error' : 'is-ok')}
              >
                {message}
              </p>
            )}

            <div
              style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}
            >
              <button
                type="button"
                className="adm-btn"
                disabled={busy}
                onClick={() => edit(null)}
              >
                Cancel
              </button>
              <button
                disabled={busy || (tab === 'Products' && !draft.photos.length)}
                className="adm-btn adm-btn-primary"
                style={{ padding: '12px 24px' }}
              >
                {busy ? 'Working…' : 'Save changes'}
              </button>
            </div>
          </form>
        </HouseDialog>
      )}
    </div>
  );
}
