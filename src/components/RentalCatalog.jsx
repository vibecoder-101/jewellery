import { useShop } from '../useShop';
import { motion } from 'framer-motion';
import { CalendarDays, ChevronDown, Heart } from 'lucide-react';
import {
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
  sub,
  setSub,
  wishlistOnly,
  selectedRegion,
  setSelectedRegion,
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
  const filtered =
    sub !== 'All' ||
    wishlistOnly ||
    selectedRegion !== 'All' ||
    selectedOccasion !== 'All' ||
    selectedCategory !== 'all' ||
    onlyAvailable;
  return (
    <section id="catalog" className="page-block">
      <div className="section-heading">
        <div>
          <div className="label">Rent or buy · Denmark</div>
          <h2>{wishlistOnly ? 'Your wishlist' : 'The collection'}</h2>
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
      <div className="category-nav">
        {CATEGORIES.map((c) => (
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
          options={[
            ...new Set(
              products
                .filter(
                  (p) =>
                    selectedCategory === 'all' ||
                    p.category === selectedCategory,
                )
                .map((p) => p.subcategory),
            ),
          ]}
          change={setSub}
        />
        <Filter
          label="All regions"
          value={selectedRegion}
          options={['North & Deccan', 'South Heritage', 'Contemporary']}
          change={setSelectedRegion}
        />
        <Filter
          label="All occasions"
          value={selectedOccasion}
          options={['Muhurtham', 'Sangeet', 'Reception', 'Cocktail', 'Festive']}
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
              <motion.article
                key={piece.id}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: (i % 3) * 0.06 }}
              >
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
                    <img loading="lazy" src={piece.image} alt={piece.name} />
                    {eventDate && !availability.available && (
                      <span className="reserved">Reserved</span>
                    )}
                  </div>
                  <p className="product-type">
                    {piece.craft} · {piece.weightGrams} g
                  </p>
                  <h3>{piece.name}</h3>
                  <p className="price">
                    Rent {formatDKK(piece.rates[rentalTier])}{' '}
                    <span>
                      / {rentalTier} {rentalTier === 1 ? 'day' : 'days'}
                    </span>
                  </p>
                  <p className="price">Buy {formatDKK(piece.sale)}</p>
                  <p className="deposit">
                    Refundable deposit {formatDKK(piece.deposit)}
                  </p>
                </a>
                <div className="modes">
                  <button onClick={() => onOpenInspector(piece)}>Rent</button>
                  <button onClick={() => onOpenInspector(piece, 'buy')}>
                    Buy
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
              </motion.article>
            );
          })}
        </div>
      )}
    </section>
  );
}
