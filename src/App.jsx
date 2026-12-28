import React, { useState, useMemo } from 'react';
import { suites } from './components/pairings';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import ScrollShowcase3D from './components/ScrollShowcase3D';
import CategoryStripAndEdits from './components/CategoryStripAndEdits';
import RentalCatalog from './components/RentalCatalog';
import HeritageAndProcess from './components/HeritageAndProcess';
import ProductPage from './components/ProductPage';
import useStoreNavigation from './useStoreNavigation';
import RentalBagDrawer from './components/RentalBagDrawer';
import {
  EventDateModal,
  ConsultationModal,
  SearchOverlay,
} from './components/UtilityModals';
import {
  comboListings,
  checkPieceAvailability,
  addDays,
  today,
} from './data/catalog';
import { useShop } from './useShop';
import { Highlights } from './components/StoreInfo';
export default function App() {
  const { products, settings } = useShop();
  const [sub, setSub] = useState('All');
  const {
    catalogue,
    category: selectedCategory,
    piece,
    mode,
    openPiece,
    followLink,
    browse,
  } = useStoreNavigation(products);
  const showModels = suites.every((s) =>
    products.some((p) => p.id === s.main && p.model),
  );
  const HERO_SLIDES = [
    null,
    products.find((p) => p.id === suites[0].main),
    products.find((p) => p.id === suites[1].main),
  ];
  const [heroSlideIdx, setHeroSlideIdx] = useState(0);

  // Rental-first global booking state
  const [eventDate, setEventDate] = useState(() => addDays(today(), 1));
  const [rentalTier, setRentalTier] = useState(1);
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  // Filters
  const [selectedOccasion, setSelectedOccasion] = useState('All');
  const showWishlistOnly = selectedCategory === 'wishlist';

  // User state
  const [wishlist, setWishlist] = useState([]);
  const [bagItems, setBagItems] = useState([]);

  // Modals & Drawers
  const [dateModalOpen, setDateModalOpen] = useState(false);
  const [consultationOpen, setConsultationOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const entries = useMemo(
    () =>
      selectedCategory === 'combos'
        ? comboListings(products, eventDate, rentalTier)
        : products.filter((item) =>
            showWishlistOnly
              ? wishlist.includes(item.id)
              : selectedCategory === 'all' ||
                item.category === selectedCategory,
          ),
    [
      products,
      eventDate,
      rentalTier,
      selectedCategory,
      wishlist,
      showWishlistOnly,
    ],
  );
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
          checkPieceAvailability(item, eventDate, rentalTier).available
        ))
          return false;
      }
      return true;
    });
  }, [entries, sub, selectedOccasion, onlyAvailable, eventDate, rentalTier]);

  const handleToggleWishlist = (id) => {
    setWishlist((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleAddToBag = (entry) => {
    setBagItems((prev) => [...prev, entry]);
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
      onClick={(event) => followLink(event, handleResetFilters)}
    >
      <Navbar
        showModels={showModels}
        eventDate={eventDate}
        onOpenDateModal={() => setDateModalOpen(true)}
        onOpenConsultation={() => setConsultationOpen(true)}
        onOpenBag={() => setBagOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        onNavFilter={handleNavFilter}
        bagCount={bagItems.length}
        wishlistCount={wishlist.length}
      />

      {piece ? (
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
          saved={wishlist.includes(piece.id)}
          onSave={() => handleToggleWishlist(piece.id)}
        />
      ) : (
        <main className={catalogue ? 'catalogue-page' : undefined}>
          {!catalogue ? (
            <>
              {' '}
              <HeroSection
                heroPiece={HERO_SLIDES[heroSlideIdx]}
                heroImage={settings.hero}
                showModels={showModels}
                slidesEnabled={!!(HERO_SLIDES[1] && HERO_SLIDES[2])}
                onBrowse={handleResetFilters}
                activeSlideIndex={HERO_SLIDES[heroSlideIdx] ? heroSlideIdx : 0}
                onSelectHeroSlide={setHeroSlideIdx}
                onOpenInspector={openPiece}
              />
              {showModels && <ScrollShowcase3D onOpenInspector={openPiece} />}
              <CategoryStripAndEdits onApplyEditFilter={handleNavFilter} />
              <Highlights />
              <a className="catalogue-link" href="/catalogue">
                Explore the catalogue
              </a>{' '}
            </>
          ) : (
            <RentalCatalog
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
            showModels={showModels}
            footerOnly={catalogue}
            onFilterRegion={handleNavFilter}
            onOpenConsultation={() => setConsultationOpen(true)}
          />
        </main>
      )}

      {/* Luxury Rental Bag Drawer */}
      <RentalBagDrawer
        isOpen={bagOpen}
        onBrowse={handleResetFilters}
        items={bagItems}
        onClose={() => setBagOpen(false)}
        onRemoveItem={(idx) =>
          setBagItems((prev) => prev.filter((_, i) => i !== idx))
        }
        onClearBag={() => setBagItems([])}
      />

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
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectPiece={(piece) => openPiece(piece)}
      />
    </div>
  );
}
