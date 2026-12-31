import { useState, useLayoutEffect } from 'react';
import { productPath, productDetails } from './data/catalog';

function current() {
  return {
    path: location.pathname.replace(/^\/catalogue\/$/, '/catalogue'),
    completeSet: new URLSearchParams(location.search).get('set') === '1',
    category: new URLSearchParams(location.search).get('collection') || 'all',
    anchor: location.hash.slice(1),
    ...history.state,
  };
}

export default function useStoreNavigation(products) {
  const [page, update] = useState(current);
  const piece = products.find((p) => productPath(p) === page.path);
  const completeSet = page.completeSet && !!piece?.members.length;
  function selectSet(selected) {
    const url = new URL(location.href);
    if (selected) url.searchParams.set('set', '1');
    else url.searchParams.delete('set');
    history.replaceState(history.state, '', url);
    update(current());
  }
  function navigate(url, mode = 'rent') {
    history.replaceState({ ...history.state, scroll: window.scrollY }, '');
    history.pushState({ mode }, '', url);
    update(current());
  }
  function openPiece(item, mode) {
    navigate(productPath(item), mode);
  }
  function browse(category = 'all') {
    navigate(
      '/catalogue' +
        (typeof category === 'string' && category !== 'all'
          ? '?collection=' + encodeURIComponent(category)
          : ''),
    );
  }
  function followLink(event, resetCatalogue) {
    if (
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const link = event.target.closest('a');
    const url = link?.getAttribute('href');
    if (url === '/account' || url === '/cart') {
      event.preventDefault();
      navigate(url);
    } else if (url === '#catalog' || url === '/catalogue') {
      event.preventDefault();
      resetCatalogue();
    } else if (url?.startsWith('#') && page.path !== '/') {
      event.preventDefault();
      navigate('/' + url);
    } else if (url?.startsWith('#')) {
      const target = document.getElementById(url.slice(1));
      if (!target) return;
      // Native hash navigation also fires popstate, which would run instant
      // history restoration halfway through the browser's smooth scroll.
      event.preventDefault();
      if (location.hash !== url) {
        history.replaceState({ ...history.state, scroll: window.scrollY }, '');
        history.pushState(null, '', url);
      }
      target.scrollIntoView({ block: 'start', behavior: 'auto' });
    } else if (url?.startsWith('/product/')) {
      event.preventDefault();
      navigate(url);
    }
  }
  useLayoutEffect(() => {
    const previous = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    const pop = () => update(current());
    window.addEventListener('popstate', pop);
    return () => {
      history.scrollRestoration = previous;
      window.removeEventListener('popstate', pop);
    };
  }, []);
  useLayoutEffect(() => {
    const target = document.getElementById(page.anchor);
    if (page.scroll != null || !target)
      window.scrollTo({ top: page.scroll || 0, behavior: 'instant' });
    else target.scrollIntoView({ behavior: 'instant' });
    if (page.path.startsWith('/product/'))
      document.querySelector('.piece-page h1')?.focus({ preventScroll: true });
  }, [page.path, page.anchor, page.scroll, page.category]);
  useLayoutEffect(() => {
    const details = piece && productDetails(products, piece, completeSet);
    document.title =
      page.path === '/account'
        ? 'My account | Aabharana Closet'
        : page.path === '/cart'
          ? 'My cart | Aabharana Closet'
          : piece
            ? details.name + ' | Indian jewellery in the USA | Aabharana Closet'
            : page.path === '/catalogue'
              ? 'Jewellery Catalogue | Aabharana Closet'
              : 'Aabharana Closet | Indian Jewellery Rental & Sales in the USA';
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical)
      canonical.href =
        location.origin + (details ? productPath(details) : page.path);
    const schema = document.querySelector('script[type="application/ld+json"]');
    if (schema && JSON.parse(schema.textContent).name !== details?.name)
      schema.remove();
    document.querySelector('meta[name="description"]').content = piece
      ? details.story.slice(0, 160)
      : 'Rent or buy Indian bridal jewellery in the USA. Browse necklaces, jhumkas and complete wedding sets with one-day rentals.';
  }, [piece, page.path, products, completeSet]);
  return {
    path: page.path,
    navigate,
    catalogue: page.path === '/catalogue',
    category: page.category,
    piece,
    completeSet,
    selectSet,
    mode: page.mode || 'rent',
    openPiece,
    followLink,
    browse,
  };
}
