import React, { useState, useMemo } from 'react';
import { hasPairing } from './components/pairings';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import CategoryStripAndEdits from './components/CategoryStripAndEdits';
import RentalCatalog from './components/RentalCatalog';
import HeritageAndProcess from './components/HeritageAndProcess';
import ProductPage from './components/ProductPage';
import useStoreNavigation from './useStoreNavigation';
import RentalBagDrawer from './components/RentalBagDrawer';
import AccountPage from './components/AccountPage';
import { useCustomer } from './useCustomer';
import './customer.css';
import {
  EventDateModal,
  ConsultationModal,
  SearchOverlay,
} from './components/UtilityModals';
import {
  shoppingGroups,
  buyOnly,
  available,
  checkPieceAvailability,
  addDays,
  today,
} from './data/catalog';
import { useShop } from './useShop';
import { Highlights } from './components/StoreInfo';

// Touch browsers can defer :active until release. Implicit pointer capture
// delivers up/cancel to the original target, including when a swipe scrolls.
function reflectTouch(event) {
  if (!event.isPrimary || event.pointerType !== 'touch') return;
  event.target
    .closest('button:enabled, a[href]')
    ?.toggleAttribute('data-touch-press', event.type === 'pointerdown');
}

export default function App() {
  const { products, settings } = useShop();
  const [sub, setSub] = useState('All');
  const {
    catalogue,
    path,
    navigate,
    category: selectedCategory,
    piece,
    mode,
    openPiece,
    followLink,
    browse,
  } = useStoreNavigation(products);
  const picks = products.filter((p) => p.bestseller);
  const featured = picks.length ? picks : products.filter(hasPairing);
  // Rental-first global booking state
  const [eventDate, setEventDate] = useState(() =>
    addDays(today(settings.timeZone), 1),
  );
  const [rentalTier, setRentalTier] = useState(1);
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  // Filters
  const [selectedOccasion, setSelectedOccasion] = useState('All');
  const showWishlistOnly = selectedCategory === 'wishlist';

  // User state
  const customer = useCustomer(products, settings.demo, settings.timeZone);
  const { wishlist, items: bagItems, toggle: handleToggleWishlist } = customer;
  const cartPage = path === '/cart';
  const profile = path === '/account';

  // Modals & Drawers
  const [dateModalOpen, setDateModalOpen] = useState(false);
  const [consultationOpen, setConsultationOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const groups = useMemo(
    () => shoppingGroups(products, eventDate, rentalTier, settings.categories),
    [products, eventDate, rentalTier, settings.categories],
  );
  const entries = useMemo(() => {
    if (showWishlistOnly)
      return products.filter((item) => wishlist.includes(item.id));
    if (selectedCategory === 'all') return products;
    return (
      groups.find((group) => group.id === selectedCategory)?.items ??
      products.filter((item) => item.category === selectedCategory)
    );
  }, [products, groups, selectedCategory, wishlist, showWishlistOnly]);
  const filteredItems = useMemo(() => {
    return entries.filter((item) => {
      if (sub !== 'All' && item.subcategory !== sub) return false;

      if (
        selectedOccasion !== 'All' &&
        !item.occasion.includes(selectedOccasion)
      )
        return false;
      if (onlyAvailable && eventDate) {
        if (!(
          item.setOpen ??
          (buyOnly(item)
            ? available(item, 'buy', '', 1)
            : checkPieceAvailability(item, eventDate, rentalTier).available)
        ))
          return false;
      }
      return true;
    });
  }, [entries, sub, selectedOccasion, onlyAvailable, eventDate, rentalTier]);

  const handleAddToBag = (entry) => {
    customer.add(entry);
    setBagOpen(true);
  };

  const handleNavFilter = (filter = 'all') => {
    setSelectedOccasion('All');
    setOnlyAvailable(false);
    setSub('All');
    browse(filter);
  };
  const handleResetFilters = () => handleNavFilter();
  return (
    <div
      className="house"
      onPointerDown={reflectTouch}
      onPointerUp={reflectTouch}
      onPointerCancel={reflectTouch}
      onClick={(event) => followLink(event, handleResetFilters)}
    >
      <Navbar
        groups={groups}
        hideDate={buyOnly(piece) || selectedCategory === 'black-beads'}
        showSpotlight={featured.length > 0}
        eventDate={eventDate}
        onOpenDateModal={() => setDateModalOpen(true)}
        onOpenConsultation={() => setConsultationOpen(true)}
        onOpenBag={() => navigate('/cart')}
        onOpenSearch={() => setSearchOpen(true)}
        onNavFilter={handleNavFilter}
        bagCount={bagItems.length}
        wishlistCount={wishlist.length}
      />

      {customer.error && (
        <div className="client-error" role="alert">
          {customer.error}{' '}
          <button className="under" onClick={() => location.reload()}>
            Reload
          </button>
        </div>
      )}
      {profile ? (
        <AccountPage key={customer.user?.id || 'guest'} customer={customer} />
      ) : cartPage ? null : piece ? (
        <ProductPage
          key={piece.id + location.search}
          piece={piece}
          initialMode={mode}
          initialSet={
            new URLSearchParams(location.search).get('set') === '1' &&
            piece.members.length > 0
          }
          eventDate={eventDate}
          setEventDate={setEventDate}
          rentalTier={rentalTier}
          setRentalTier={setRentalTier}
          onSelectPiece={openPiece}
          onAddToBag={handleAddToBag}
          accountReady={customer.ready}
          saved={wishlist.includes(piece.id)}
          onSave={() => handleToggleWishlist(piece.id)}
        />
      ) : path.startsWith('/product/') ? (
        <main className="client-page">
          <div className="client-shell">
            <h1>This piece is unavailable</h1>
            <a className="under" href="/catalogue">
              Browse jewellery
            </a>
          </div>
        </main>
      ) : (
        <main className={catalogue ? 'catalogue-page' : undefined}>
          {!catalogue ? (
            <>
              <HeroSection
                heroImage={settings.hero}
                onBrowse={handleResetFilters}
              />
              <CategoryStripAndEdits
                groups={groups}
                onApplyEditFilter={handleNavFilter}
              />
              <Highlights featured={featured} />
            </>
          ) : (
            <RentalCatalog
              groups={groups}
              entries={entries}
              sub={sub}
              setSub={setSub}
              onSelectCategory={handleNavFilter}
              items={filteredItems}
              wishlistOnly={showWishlistOnly}
              selectedOccasion={selectedOccasion}
              setSelectedOccasion={setSelectedOccasion}
              selectedCategory={selectedCategory}
              eventDate={eventDate}
              onOpenDateModal={() => setDateModalOpen(true)}
              rentalTier={rentalTier}
              setRentalTier={setRentalTier}
              onlyAvailable={onlyAvailable}
              setOnlyAvailable={setOnlyAvailable}
              wishlist={wishlist}
              onToggleWishlist={handleToggleWishlist}
              onOpenInspector={openPiece}
              onResetFilters={handleResetFilters}
            />
          )}

          <HeritageAndProcess
            groups={groups}
            showSpotlight={featured.length > 0}
            footerOnly={catalogue}
            onFilterRegion={handleNavFilter}
            onOpenConsultation={() => setConsultationOpen(true)}
          />
        </main>
      )}

      {/* Luxury Rental Bag Drawer */}
      <RentalBagDrawer
        key={
          (cartPage ? 'page' : 'drawer') +
          (customer.user?.id || 'guest') +
          settings.demo
        }
        page={cartPage}
        customer={customer}
        isOpen={cartPage || bagOpen}
        onBrowse={handleResetFilters}
        items={bagItems}
        onClose={() => {
          setBagOpen(false);
          if (cartPage) handleResetFilters();
        }}
        onRemoveItem={customer.remove}
        onClearBag={customer.checkedOut}
      />
      {(cartPage || profile || path.startsWith('/product/')) && (
        <HeritageAndProcess
          groups={groups}
          footerOnly
          showSpotlight={featured.length > 0}
          onFilterRegion={handleNavFilter}
          onOpenConsultation={() => setConsultationOpen(true)}
        />
      )}

      {/* Event Date Picker Modal */}
      <EventDateModal
        isOpen={dateModalOpen}
        eventDate={eventDate}
        setEventDate={setEventDate}
        rentalTier={rentalTier}
        setRentalTier={setRentalTier}
        onClose={() => setDateModalOpen(false)}
      />

      {/* Private Bridal Styling Modal */}
      <ConsultationModal
        isOpen={consultationOpen}
        onClose={() => setConsultationOpen(false)}
      />

      {/* Instant Collection Search Overlay */}
      <SearchOverlay
        groups={groups}
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectPiece={(piece) => openPiece(piece)}
      />
    </div>
  );
}
