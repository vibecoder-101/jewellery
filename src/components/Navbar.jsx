import { useEffect, useState } from 'react';
import {
  CalendarDays,
  ChevronDown,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import { LotusCrest } from './OrnamentMarks';
import { formatShortDate } from '../data/catalog';

export default function Navbar({
  eventDate,
  onOpenDateModal,
  onOpenConsultation,
  onOpenBag,
  onOpenSearch,
  onNavFilter,
  bagCount,
  wishlistCount,
}) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 32);
    const escape = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    update();
    window.addEventListener('scroll', update);
    window.addEventListener('keydown', escape);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('keydown', escape);
    };
  }, []);
  function browse(filter) {
    onNavFilter(filter);
    requestAnimationFrame(() =>
      document.getElementById('catalog').scrollIntoView(),
    );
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
      <header
        className={'mast ' + (scrolled || open ? 'solid' : '')}
        onClick={() => setOpen(false)}
      >
        <nav>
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
          <a className="wide" href="#edits">
            Collections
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
        <a href="#top" className="wordmark">
          <LotusCrest className="crest" />
          Aabharana Closet
        </a>
        <nav>
          <button className="wide date" onClick={onOpenDateModal}>
            <CalendarDays size={18} />{' '}
            {formatShortDate(eventDate) || 'Event date'}{' '}
            <ChevronDown size={13} />
          </button>
          <button
            className="wide"
            aria-label="Search jewellery"
            onClick={onOpenSearch}
          >
            <Search />
          </button>
          <button
            aria-label={'Wishlist, ' + wishlistCount + ' saved'}
            onClick={() => browse('wishlist')}
          >
            <Heart />
            {wishlistCount > 0 && <i />}
          </button>
          <button
            aria-label={'Shopping bag, ' + bagCount + ' pieces'}
            onClick={onOpenBag}
          >
            <ShoppingBag />
            {bagCount > 0 && <i />}
          </button>
        </nav>
        {open && (
          <div className="house-menu">
            <button onClick={() => browse('all')}>All jewellery</button>
            {['North & Deccan', 'South Heritage', 'Contemporary'].map(
              (region) => (
                <button key={region} onClick={() => browse(region)}>
                  {region}
                </button>
              ),
            )}
            <hr />
            <a href="#new-arrivals">New arrivals</a>
            <a href="#bestsellers">Bestsellers</a>
            <a href="#reviews">Customer reviews</a>
            <a href="#contact">Contact us</a>
            <a href="#terms">Terms & conditions</a>
            <a href="#craft-flow">Explore in 3D</a>
            <a href="#edits">Collections</a>
            <a href="#heritage">About us</a>
            <a href="#process">How it works</a>
            <button onClick={onOpenDateModal}>
              Event date · {formatShortDate(eventDate)}
            </button>
            <button onClick={onOpenConsultation}>Private styling</button>
          </div>
        )}
      </header>
    </>
  );
}
