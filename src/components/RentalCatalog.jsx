import { useShop } from '../useShop';
import { useLayoutEffect, useRef } from 'react';
import './catalogue.css';
import { CalendarDays, ChevronDown, Heart } from 'lucide-react';
import {
  cardPhoto,
  CATEGORIES,
  RENTAL_TIERS,
  checkPieceAvailability,
  formatDKK,
  formatShortDate,
  productPath,
} from '../data/catalog';

function Filter({ label, value, options, change }) {
  return (
    <label className="select-wrap">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        <option value="All">{label}</option>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <ChevronDown size={14} />
    </label>
  );
}
export default function RentalCatalog({
  items,
  entries,
  sub,
  setSub,
  wishlistOnly,

  selectedOccasion,
  setSelectedOccasion,
  selectedCategory,
  onSelectCategory,
  eventDate,
  onOpenDateModal,
  rentalTier,
  setRentalTier,
  onlyAvailable,
  setOnlyAvailable,
  wishlist,
  onToggleWishlist,
  onOpenInspector,
  onResetFilters,
}) {
  const { products, settings } = useShop();
  const categories = useRef(null);
  useLayoutEffect(() => {
    const row = categories.current;
    const active = row.querySelector('[aria-pressed="true"]');
    if (active)
      row.scrollLeft =
        active.offsetLeft - (row.clientWidth - active.offsetWidth) / 2;
  }, [selectedCategory]);
  const filtered =
    sub !== 'All' ||
    wishlistOnly ||
    selectedOccasion !== 'All' ||
    selectedCategory !== 'all' ||
    onlyAvailable;
  return (
    <section id="catalog" className="page-block">
      <div className="section-heading">
        <div>
          <div className="label">
            Aabharana Closet &nbsp; / &nbsp; Rent or buy
          </div>
          <h1>
            {wishlistOnly ? (
              'Your wishlist'
            ) : (
              <>
                Jewellery <em>catalogue</em>
              </>
            )}
          </h1>
        </div>
        <div className="dates">
          <button onClick={onOpenDateModal}>
            <CalendarDays size={17} />
            {formatShortDate(eventDate) || 'Choose date'}
            <ChevronDown size={14} />
          </button>
          {RENTAL_TIERS.map((t) => (
            <button
              key={t.id}
              aria-pressed={rentalTier === t.id}
              onClick={() => setRentalTier(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      {settings.demo && (
        <p className="demo-note">Sample DKK prices · Test orders only</p>
      )}
      <div className="category-nav" ref={categories}>
        {[
          CATEGORIES[0],
          { id: 'combos', label: 'Combo sets' },
          ...CATEGORIES.slice(1).filter((c) =>
            products.some((p) => p.category === c.id),
          ),
        ].map((c) => (
          <button
            key={c.id}
            aria-pressed={selectedCategory === c.id}

            onClick={() => onSelectCategory(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>
      <div className="sort-row">
        <Filter
          label="All subcategories"
          value={sub}
          options={[...new Set(entries.map((p) => p.subcategory))]}
          change={setSub}
        />

        <Filter
          label="All occasions"
          value={selectedOccasion}
          options={[...new Set(entries.flatMap((p) => p.occasion))]}
          change={setSelectedOccasion}
        />
        <label>
          <input
            type="checkbox"
            checked={onlyAvailable}
            onChange={(e) => setOnlyAvailable(e.target.checked)}
          />{' '}
          Available only
        </label>
        {filtered && (
          <button className="under" onClick={onResetFilters}>
            Reset
          </button>
        )}
        <span aria-live="polite">
          {items.length} {items.length === 1 ? 'piece' : 'pieces'}
        </span>
      </div>
      {items.length === 0 ? (
        <div className="no-results">
          <h3>
            {wishlistOnly && !wishlist.length
              ? 'Your wishlist is empty'
              : 'No pieces match these filters'}
          </h3>
          <button className="under" onClick={onResetFilters}>
            View all jewellery
          </button>
        </div>
      ) : (
        <div className="products">
          {items.map((piece, i) => {
            const availability = checkPieceAvailability(
              piece,
              eventDate,
              rentalTier,
            );

            const saved = wishlist.includes(piece.id);
            return (
              <article key={piece.id}>
                <a
                  href={productPath(piece)}
                  className="product"
                  onClick={(e) => {
                    if (!e.ctrlKey && !e.metaKey) {
                      e.preventDefault();
                      onOpenInspector(piece);
                    }
                  }}
                >
                  <div className="editorial-photo">
                    <img
                      loading={i < 4 ? 'eager' : 'lazy'}
                      src={cardPhoto(piece.image)}
                      alt={piece.name}
                    />
                    {eventDate &&
                      !(piece.setOpen ?? availability.available) && (
                        <span className="reserved">Reserved</span>
                      )}
                  </div>
                  <p className="product-type">
                    {piece.craft}{' '}
                    {piece.members.length > 0 && !piece.completeSet && (
                      <span> &middot; Set available</span>
                    )}
                  </p>
                  <h3>{piece.name}</h3>
                </a>
                <div className="modes">
                  <button onClick={() => onOpenInspector(piece)}>
                    Rent <strong>{formatDKK(piece.rates[rentalTier])}</strong>
                  </button>
                  <button onClick={() => onOpenInspector(piece, 'buy')}>
                    Buy <strong>{formatDKK(piece.sale)}</strong>
                  </button>
                </div>
                <button
                  className="save"
                  aria-pressed={saved}
                  aria-label={saved ? 'Remove from saved' : 'Save piece'}
                  onClick={() => onToggleWishlist(piece.id)}
                >
                  <Heart size={18} fill={saved ? 'currentColor' : 'none'} />
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
