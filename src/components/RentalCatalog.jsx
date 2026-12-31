import PiecePhoto from './PiecePhoto';
import WishlistButton from './WishlistButton';
import { useShop } from '../useShop';
import { useState } from 'react';
import { RentalPeriodButtons } from './HouseDialog';
import './catalogue.css';
import {
  CalendarDays,
  CalendarClock,
  ChevronDown,
  Info,
  SlidersHorizontal,
} from 'lucide-react';
import {
  buyOnly,
  available,
  formatMoney,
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
  groups,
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
  const purchaseOnly =
    selectedCategory === 'black-beads' ||
    (entries.length > 0 && entries.every(buyOnly));
  const heading =
    groups.find((g) => g.id === selectedCategory)?.label ||
    settings.categories.find((c) => c.id === selectedCategory)?.label;
  const filterCount = [
    sub !== 'All',
    selectedOccasion !== 'All',
    onlyAvailable,
  ].filter(Boolean).length;
  const [filtersOpen, setFiltersOpen] = useState(filterCount > 0);
  const collections = settings.categories.filter(
    (c) =>
      !groups.some((g) => g.id === c.id) &&
      products.some((p) => p.category === c.id),
  );
  const subcategories = [...new Set(entries.map((p) => p.subcategory))];
  const filtered = filterCount > 0 || selectedCategory !== 'all';
  return (
    <section id="catalog" className="page-block">
      <div className="catalogue-heading">
        <h1>
          {wishlistOnly ? (
            'Your wishlist'
          ) : heading ? (
            <em>{heading}</em>
          ) : (
            <>
              Jewellery <em>catalogue</em>
            </>
          )}
        </h1>
        {settings.demo && (
          <p className="demo-note">
            <Info size={15} /> Sample {settings.currency} prices &middot; Test
            orders only
          </p>
        )}
      </div>
      <div
        className="catalogue-tools"
        role="group"
        aria-label={
          purchaseOnly
            ? 'Jewellery filters'
            : 'Rental dates and jewellery filters'
        }
      >
        {purchaseOnly ? (
          <div className="dates purchase-note">
            Modern Black Beads &middot; Single chains available for purchase
            only
          </div>
        ) : (
          <div className="dates">
            <div className="event-choice">
              <span>Event date</span>
              <button
                onClick={onOpenDateModal}
                aria-haspopup="dialog"
                aria-label={
                  'Event date, ' + (formatShortDate(eventDate) || 'Choose date')
                }
              >
                <CalendarDays size={17} />
                {formatShortDate(eventDate) || 'Choose date'}
                <ChevronDown size={14} />
              </button>
            </div>
            <div className="period-choice">
              <span>Rental period</span>
              <div role="group" aria-label="Rental period">
                <RentalPeriodButtons
                  rentalTier={rentalTier}
                  setRentalTier={setRentalTier}
                />
              </div>
            </div>
          </div>
        )}
        <div className="catalogue-browse">
          <label className="select-wrap">
            <select
              aria-label="Browse jewellery"
              value={selectedCategory}
              onChange={(e) => onSelectCategory(e.target.value)}
            >
              {wishlistOnly && <option value="wishlist">Your wishlist</option>}
              <option value="all">All jewellery</option>
              {groups.length > 0 && (
                <optgroup label="Shop by category">
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.label}
                    </option>
                  ))}
                </optgroup>
              )}
              {collections.length > 0 && (
                <optgroup label="Shop by collection">
                  {collections.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            <ChevronDown size={16} />
          </label>
          <span className="piece-count" aria-live="polite">
            {items.length} {items.length === 1 ? 'piece' : 'pieces'}
          </span>
          <button
            className="filter-toggle"
            aria-expanded={filtersOpen}
            aria-controls="catalogue-filters"
            onClick={() => setFiltersOpen((open) => !open)}
          >
            <SlidersHorizontal size={16} /> Filters
            {filterCount > 0 && ' (' + filterCount + ')'}
          </button>
        </div>
        <div id="catalogue-filters" data-expanded={filtersOpen}>
          <div className="sort-row">
            {(subcategories.length > 1 || sub !== 'All') && (
              <Filter
                label="All subcategories"
                value={sub}
                options={subcategories}
                change={setSub}
              />
            )}

            <Filter
              label="All occasions"
              value={selectedOccasion}
              options={[...new Set(entries.flatMap((p) => p.occasion))]}
              change={setSelectedOccasion}
            />
            {filtered && (
              <button className="under" onClick={onResetFilters}>
                Reset
              </button>
            )}
          </div>
          <label className="available-filter">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
            />
            Available only
          </label>
        </div>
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
            const saved = wishlist.includes(piece.id);
            const saleOnly = buyOnly(piece);
            const rent = saleOnly
              ? null
              : formatMoney(piece.rates[rentalTier], settings.currency);
            const buy = formatMoney(piece.sale, settings.currency);
            const reserved = !(
              piece.setOpen ??
              available(piece, saleOnly ? 'buy' : 'rent', eventDate, rentalTier)
            );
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
                  <PiecePhoto
                    src={piece.image}
                    alt={piece.name}
                    loading={i < 4 ? 'eager' : 'lazy'}
                    sizes="(max-width: 900px) 44vw, (max-width: 1100px) 29vw, min(22vw, 400px)"
                  />
                  <p className="product-type">
                    {reserved ? (
                      <strong>
                        <CalendarClock size={14} />{' '}
                        {saleOnly ? 'Unavailable' : 'Reserved'}
                      </strong>
                    ) : (
                      <>
                        {piece.completeSet && piece.setCategory
                          ? settings.categories.find(
                              (c) => c.id === piece.setCategory,
                            )?.label
                          : piece.craft}
                        {piece.members.length > 0 && !piece.completeSet && (
                          <span> &middot; Set available</span>
                        )}
                      </>
                    )}
                  </p>
                  <h3>{piece.name}</h3>
                </a>
                <div className="modes">
                  {!saleOnly && (
                    <button
                      aria-label={
                        'Rent ' +
                        piece.name +
                        ' for ' +
                        rentalTier +
                        (rentalTier === 1 ? ' day, ' : ' days, ') +
                        rent
                      }
                      onClick={() => onOpenInspector(piece)}
                    >
                      Rent <strong>{rent}</strong>
                    </button>
                  )}
                  <button
                    aria-label={'Buy ' + piece.name + ', ' + buy}
                    onClick={() => onOpenInspector(piece, 'buy')}
                  >
                    Buy <strong>{buy}</strong>
                  </button>
                </div>
                <WishlistButton
                  name={piece.name}
                  saved={saved}
                  onToggle={() => onToggleWishlist(piece.id)}
                />
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
