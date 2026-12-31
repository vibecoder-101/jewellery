import { useState, useEffect, useRef, useCallback } from 'react';
import { request, quote, setPhoto, today } from './data/catalog';

const sameSelection = (a, b) =>
  a.id === b.id &&
  a.set === b.set &&
  a.mode === b.mode &&
  a.date === b.date &&
  a.days === b.days;
function guest(demo) {
  let data;
  try {
    data = JSON.parse(sessionStorage.getItem('guest-' + demo));
  } catch {
    /* Storage is optional. */
  }
  return {
    user: null,
    demo,
    cart: Array.isArray(data?.cart)
      ? data.cart.filter(
          (l) =>
            l &&
            typeof l.id === 'string' &&
            Array.isArray(l.ids) &&
            Array.isArray(l.names) &&
            l.names.every((n) => typeof n === 'string') &&
            typeof l.date === 'string' &&
            Number.isFinite(l.fee) &&
            Number.isFinite(l.deposit),
        )
      : [],
    wishlist: Array.isArray(data?.wishlist) ? data.wishlist : [],
  };
}

export function cartLine({
  id,
  set,
  mode,
  date,
  days,
  ids,
  fee,
  deposit,
  names,
  currency,
}) {
  return { id, set, mode, date, days, ids, fee, deposit, names, currency };
}

export function useCustomer(products, demo, timeZone) {
  const [state, set] = useState(null);
  const [error, fail] = useState('');
  const [saving, busy] = useState(false);
  const queue = useRef(Promise.resolve());
  const version = useRef(0);
  const generation = useRef(0);

  const adopt = useCallback(
    (data) => {
      generation.current++;
      version.current = data.version ?? 0;
      set(data.user ? data : guest(demo));
      busy(false);
    },
    [demo],
  );
  useEffect(() => {
    generation.current++;
    let active = true;
    request('account')
      .then((data) => {
        if (active) adopt(data);
      })
      .catch(() => {
        if (active) fail('Unable to load this account. Refresh to try again.');
      });
    return () => {
      active = false;
    };
  }, [adopt]);
  const signedIn = !!state?.user;
  useEffect(() => {
    if (!signedIn || saving) return;
    let active = true;
    const refresh = async () => {
      const token = generation.current;
      const writes = queue.current;
      try {
        const data = await request('account');
        if (active && token === generation.current && writes === queue.current)
          adopt(data);
      } catch {
        /* Keep the visible cart. The server checks the session again at checkout. */
      }
    };
    window.addEventListener('focus', refresh);
    const timer = setInterval(() => {
      if (!document.hidden && location.pathname === '/account') refresh();
    }, 30000);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, [signedIn, saving, adopt]);
  const current = state?.demo === demo ? state : null;
  const user = current?.user;
  const cart = current?.cart ?? [];
  const wishlist = current?.wishlist ?? [];
  async function account(action, body = {}) {
    await queue.current;
    const data = await request('account/' + action, {
      ...body,
      accountId: user?.id,
    });
    fail('');
    if (
      (action === 'login' || action === 'register') &&
      body.importGuest &&
      data.user &&
      data.demo === demo
    ) {
      const combined = [...data.cart];
      for (const line of cart) {
        if (!combined.some((existing) => sameSelection(existing, line)))
          combined.push(line);
      }
      const saved = [...new Set([...data.wishlist, ...wishlist])];
      try {
        await request('account/save', {
          accountId: data.user.id,
          version: data.version,
          demo,
          items: combined,
          wishlist: saved,
        });
        try {
          sessionStorage.removeItem('guest-' + demo);
        } catch {
          /* Storage is optional */
        }
        adopt(await request('account'));
        return;
      } catch (e) {
        fail('Check your saved selections. ' + e.message);
      }
    }
    adopt(data);
  }
  function change(nextCart, nextWishlist) {
    if (!current) return;
    fail('');
    const next = { ...current, cart: nextCart, wishlist: nextWishlist };
    set(next);
    if (!user) {
      try {
        sessionStorage.setItem(
          'guest-' + demo,
          JSON.stringify({ cart: nextCart, wishlist: nextWishlist }),
        );
      } catch {
        /* Private browsing */
      }
      return;
    }
    busy(true);
    const token = generation.current;
    const task = queue.current.then(async () => {
      if (token !== generation.current) return;
      try {
        const result = await request('account/save', {
          accountId: user.id,
          version: version.current,
          demo,
          items: nextCart,
          wishlist: nextWishlist,
        });
        version.current = result.version;
        if (task === queue.current) busy(false);
      } catch (e) {
        fail(e.message);
        generation.current++;
        set(null);
        try {
          adopt(await request('account'));
        } catch {
          fail('Could not refresh your cart. Reload this page.');
        }
      }
    });
    queue.current = task;
  }
  const items = cart.map((line) => {
    const product = products.find((p) => p.id === line.id);
    const live = quote(
      products,
      line.id,
      line.set,
      line.mode,
      line.date,
      line.days,
    );
    const stale =
      !live?.open ||
      (line.currency ?? 'DKK') !== live.currency ||
      (line.mode === 'rent' && line.date < today(timeZone)) ||
      live.fee !== line.fee ||
      live.deposit !== line.deposit ||
      JSON.stringify(live.ids) !== JSON.stringify(line.ids);
    return {
      ...line,
      stale,
      piece: product
        ? { ...product, image: line.set ? setPhoto(product) : product.image }
        : null,
    };
  });
  return {
    user,
    items,
    wishlist,
    orders: current?.orders ?? [],
    account,
    error,
    ready: !!current,
    saving,
    credentials: () =>
      user ? { accountId: user.id, version: version.current } : {},

    toggle: (id) =>
      change(
        cart,
        wishlist.includes(id)
          ? wishlist.filter((k) => k !== id)
          : [...wishlist, id],
      ),
    add(line) {
      if (cart.length >= 30) {
        fail('Your cart holds up to 30 selections.');
        return;
      }
      if (!cart.some((x) => sameSelection(x, line)))
        change([...cart, cartLine(line)], wishlist);
    },
    remove: (index) =>
      change(
        cart.filter((_, i) => i !== index),
        wishlist,
      ),
    async checkedOut() {
      if (!user) {
        change([], wishlist);
        return;
      }
      set({ ...current, cart: [] });
      version.current++;
      try {
        adopt(await request('account'));
      } catch {
        fail('Order saved. Refresh to see your order history.');
      }
    },
  };
}
