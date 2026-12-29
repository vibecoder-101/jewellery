import { useShop } from '../useShop';
import Brand from './Brand';
import { hasPairing } from './pairings';
import { useEffect, useState } from 'react';
import {
  CalendarDays,
  ChevronDown,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  UserRound,
  X,
} from 'lucide-react';
import { formatShortDate } from '../data/catalog';

export default function Navbar({
  groups,
  hideDate,
  showSpotlight,
  eventDate,
  onOpenDateModal,
  onOpenConsultation,
  onOpenBag,
  onOpenSearch,
  onNavFilter,
  bagCount,
  wishlistCount,
}) {
  const { products, settings } = useShop();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const escape = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', escape);
    return () => {
      window.removeEventListener('keydown', escape);
    };
  }, []);
  function browse(filter) {
    onNavFilter(filter);
  }
  return (
    <>
      {open && (
        <button
          className="fixed inset-0 bg-black/45 z-30"
          aria-label="Dismiss menu"
          onClick={() => setOpen(false)}
        />
      )}
      <header className="mast" onClick={() => setOpen(false)}>
        <Brand />
        <nav aria-label="Main navigation">
          <a href="#top" className="mast-home">
            Home
          </a>
          <button
            aria-expanded={open}
            aria-label="Jewellery menu"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(!open);
            }}
          >
            <span className="wide">
              Jewellery <ChevronDown size={14} />
            </span>
            <span className="compact">{open ? <X /> : <Menu />}</span>
          </button>
          <a className="wide" href="/catalogue">
            Catalogue
          </a>
          <a className="wide" href="#process">
            How it works
          </a>
          <button
            className="compact"
            aria-label="Search"
            onClick={onOpenSearch}
          >
            <Search />
          </button>
        </nav>
        <nav aria-label="Shopping">
          {!hideDate && (
            <button className="wide date" onClick={onOpenDateModal}>
              <CalendarDays size={18} />{' '}
              {formatShortDate(eventDate) || 'Event date'}{' '}
              <ChevronDown size={13} />
            </button>
          )}
          <button
            className="wide"
            aria-label="Search jewellery"
            onClick={onOpenSearch}
          >
            <Search />
          </button>
          <a href="/account" aria-label="My account">
            <UserRound />
          </a>
          <button
            aria-label={'Wishlist, ' + wishlistCount + ' saved'}
            onClick={() => browse('wishlist')}
          >
            <Heart />
            {wishlistCount > 0 && <i key={wishlistCount} aria-hidden="true" />}
          </button>
          <button
            aria-label={'Shopping bag, ' + bagCount + ' pieces'}
            onClick={onOpenBag}
          >
            <ShoppingBag />
            {bagCount > 0 && <i key={bagCount} aria-hidden="true" />}
          </button>
        </nav>
        {open && (
          <div className="house-menu">
            <div>
              <p className="label">Shop by category</p>
              <a href="/catalogue">Catalogue</a>
              {groups.map(({ id, label }) => (
                <button key={id} onClick={() => browse(id)}>
                  {label}
                </button>
              ))}
            </div>
            <div>
              <p className="label">Explore</p>
              {products.length > 0 && <a href="#new-arrivals">New arrivals</a>}
              {showSpotlight && <a href="#bestsellers">In the spotlight</a>}
              {products.some(hasPairing) && (
                <a href="#jewellery-3d">Explore in 3D</a>
              )}
              {settings.reviews.trim() && (
                <a href="#reviews">Customer reviews</a>
              )}
              {(settings.email || settings.whatsapp) && (
                <a href="#contact">Contact us</a>
              )}
              <a href="#terms">Terms & conditions</a>
              <a href="#heritage">About us</a>
              <a href="#process">How it works</a>
              {!hideDate && (
                <button onClick={onOpenDateModal}>
                  Event date · {formatShortDate(eventDate)}
                </button>
              )}
              <button onClick={onOpenConsultation}>Private styling</button>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
