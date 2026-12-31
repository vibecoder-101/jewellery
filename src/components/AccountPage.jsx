import { useState } from 'react';
import {
  ArrowRight,
  ShoppingBag,
  Heart,
  UserRound,
  Package,
  LogOut,
  ChevronDown,
} from 'lucide-react';
import { formatMoney, productPath, getRentalWindow } from '../data/catalog';
import PiecePhoto from './PiecePhoto';
import { useShop } from '../useShop';

function SignIn({ customer }) {
  const [create, signup] = useState(false);
  const [busy, wait] = useState(false);
  const [error, fail] = useState('');
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    wait(true);
    fail('');
    try {
      await customer.account(
        create ? 'register' : 'login',
        Object.fromEntries(new FormData(e.currentTarget)),
      );
    } catch (err) {
      fail(err.message);
    } finally {
      wait(false);
    }
  }
  return (
    <main className="client-page">
      <div className="account-entry">
        <div className="account-portrait">
          <img
            src="/images/worn-36.webp"
            srcSet="/images/look-36.webp 640w, /images/worn-36.webp 1122w"
            sizes="(max-width: 760px) 30vw, min(40.5vw, 468px)"
            alt="Green drop Nakshi set worn with silk"
          />
        </div>
        <form className="client-form" onSubmit={submit}>
          <p className="label">Aabharana Closet</p>
          <h1>{create ? 'Create your account' : 'Welcome back'}</h1>
          <p>
            Keep your favourite pieces together and follow your rentals, returns
            and purchases.
          </p>
          {create && (
            <label>
              Full name
              <input name="name" autoComplete="name" required maxLength="100" />
            </label>
          )}
          <label>
            Email address
            <input
              name="email"
              autoComplete="email"
              type="email"
              required
              maxLength="150"
            />
          </label>
          <label>
            Password
            <input
              type="password"
              name="password"
              required
              minLength={12}
              maxLength={128}
              autoComplete={create ? 'new-password' : 'current-password'}
            />
          </label>
          {create && <small>Use 12 to 128 characters.</small>}
          {(customer.items.length > 0 || customer.wishlist.length > 0) && (
            <label className="import-guest">
              <input name="importGuest" type="checkbox" /> Include this
              tab&apos;s guest cart and saved pieces
            </label>
          )}
          {error && <p role="alert">{error}</p>}
          <button disabled={busy || !customer.ready} className="action">
            {busy ? 'Please wait' : create ? 'Create account' : 'Sign in'}
            <ArrowRight size={17} />
          </button>
          <button
            type="button"
            className="under"
            disabled={busy}
            onClick={() => {
              signup(!create);
              fail('');
            }}
          >
            {create
              ? 'Already a member? Sign in'
              : 'New here? Create an account'}
          </button>
          {customer.items.length > 0 && (
            <a href="/cart">Continue with your guest cart</a>
          )}
        </form>
      </div>
    </main>
  );
}

const tabs = [
  ['My pieces', Heart],
  ['Orders & rentals', Package],
  ['My details', UserRound],
];
export default function AccountPage({ customer }) {
  const { products, settings } = useShop();
  const [tab, choose] = useState(0);
  const [message, notice] = useState('');
  const [busy, wait] = useState(false);
  const { user, wishlist, items, orders } = customer;
  if (!customer.ready)
    return (
      <main className="client-page">
        <p className="client-shell" role="status">
          {customer.error || 'Loading your account...'}
        </p>
      </main>
    );
  if (!user) return <SignIn customer={customer} />;
  const saved = products.filter((p) => wishlist.includes(p.id));
  async function change(action, data) {
    wait(true);
    notice('');
    try {
      await customer.account(action, data);
      notice(action === 'profile' ? 'Your details have been saved.' : '');
      if (action === 'logout') choose(0);
    } catch (e) {
      notice(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <main className="client-page">
      <div className="client-shell">
        <section className="client-welcome">
          <div>
            <p className="label">My Aabharana Closet</p>
            <h1>
              Welcome, <em>{user.name.split(/\s/)[0]}</em>
            </h1>
            <a href="/cart">
              <ShoppingBag size={18} /> View cart ({items.length}){' '}
              <ArrowRight size={16} />
            </a>
          </div>
          <img
            src={
              products.find((p) => p.id === 'ac-nakshi')?.image ||
              products[0]?.image ||
              settings.heritage
            }
            alt=""
          />
        </section>
        <div className="client-body">
          <nav aria-label="My account">
            {tabs.map(([name, Icon], i) => (
              <button
                key={name}
                aria-pressed={i === tab}
                onClick={() => {
                  choose(i);
                  notice('');
                }}
              >
                <Icon size={18} />
                {name}
              </button>
            ))}
            <button
              disabled={busy || customer.saving}
              onClick={() => change('logout')}
            >
              <LogOut size={18} />
              Sign out
            </button>
          </nav>
          <section>
            {message && <p role="status">{message}</p>}
            {tab === 0 && (
              <>
                <h2>
                  Saved <em>pieces</em>
                </h2>
                {saved.length ? (
                  <div className="client-saved">
                    {saved.map((p) => (
                      <div key={p.id}>
                        <a href={productPath(p)}>
                          <PiecePhoto
                            src={p.image}
                            sizes="(max-width:760px) 44vw, 260px"
                          />
                          <h3>{p.name}</h3>
                        </a>
                        <button
                          className="under"
                          onClick={() => customer.toggle(p.id)}
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p>Tap the heart on a piece to save it here.</p>
                )}
                <a href="/catalogue" className="under">
                  Explore the catalogue
                </a>
              </>
            )}
            {tab === 1 && (
              <>
                <h2>
                  Orders &amp; <em>rentals</em>
                </h2>
                {settings.demo && (
                  <p className="demo-note">Showing test orders only</p>
                )}
                {!orders.length && (
                  <p>Your order history will appear here after checkout.</p>
                )}
                {orders.map((o) => (
                  <details className="order-history" key={o.id}>
                    <summary>
                      <div>
                        <small>
                          {new Date(o.created).toLocaleDateString('en-GB', {
                            dateStyle: 'medium',
                          })}{' '}
                          · {o.status}
                        </small>
                        <h3>
                          {o.items[0].names.join(' + ')}
                          {o.items.length > 1
                            ? ' + ' + (o.items.length - 1) + ' more'
                            : ''}
                        </h3>
                      </div>
                      <strong>{formatMoney(o.total / 100, o.currency)}</strong>
                      <ChevronDown size={17} />
                    </summary>
                    {o.items.map((item, i) => (
                      <p key={i}>
                        {item.names.join(' + ')} ·{' '}
                        {item.mode === 'rent'
                          ? 'Rental from ' +
                            item.date +
                            ' · Return by ' +
                            getRentalWindow(item.date, item.days).returnDate
                          : 'Purchase'}{' '}
                        · {formatMoney(item.fee, o.currency)}
                        {item.deposit > 0 &&
                          ' + ' +
                            formatMoney(item.deposit, o.currency) +
                            ' deposit'}
                      </p>
                    ))}
                    <p>{o.payment}</p>
                    {o.fulfillment && o.status !== 'cancelled' && (
                      <p>
                        Delivery ·{' '}
                        {o.fulfillment.stage === 'pickup'
                          ? 'Ready for pickup'
                          : o.fulfillment.stage}{' '}
                        {o.fulfillment.tracking &&
                          ' · Tracking ' + o.fulfillment.tracking}
                      </p>
                    )}
                    <small>Reference {o.id}</small>
                  </details>
                ))}
              </>
            )}
            {tab === 2 && (
              <form
                className="client-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  change(
                    'profile',
                    Object.fromEntries(new FormData(e.currentTarget)),
                  );
                }}
              >
                <h2>
                  My <em>details</em>
                </h2>
                <label>
                  Email address
                  <input readOnly type="email" value={user.email} />
                </label>
                <label>
                  Full name
                  <input
                    name="name"
                    autoComplete="name"
                    required
                    defaultValue={user.name}
                    maxLength={100}
                  />
                </label>
                <label>
                  Phone (optional)
                  <input
                    type="tel"
                    name="phone"
                    autoComplete="tel"
                    defaultValue={user.phone}
                    maxLength={25}
                  />
                </label>
                <button disabled={busy} className="action">
                  Save details
                </button>
              </form>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
