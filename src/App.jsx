import React, { useState, useMemo } from 'react';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import ScrollShowcase3D from './components/ScrollShowcase3D';
import CategoryStripAndEdits from './components/CategoryStripAndEdits';
import RentalCatalog from './components/RentalCatalog';
import HeritageAndProcess from './components/HeritageAndProcess';
import RentalInspectorModal from './components/RentalInspectorModal';
import RentalBagDrawer from './components/RentalBagDrawer';
import {
  EventDateModal,
  ConsultationModal,
  SearchOverlay,
} from './components/UtilityModals';
import {
  checkPieceAvailability,
  addDays,
  today,
  productPath,
} from './data/catalog';
import { useShop } from './useShop';
import { Highlights } from './components/StoreInfo';
export default function App() {
  const { products, settings } = useShop();
  const [sub, setSub] = useState('All');
  const [mode, setMode] = useState('rent');
  const [picked, pick] = useState(
    () => products.find((p) => productPath(p) === location.pathname)?.id,
  );
  const inspectedPiece = products.find((p) => p.id === picked);
  function setInspectedPiece(p, kind = 'rent') {
    setMode(kind);
    pick(p?.id);
    if (!p && location.pathname.startsWith('/product/'))
      history.replaceState(null, '', '/');
  }
  const HERO_SLIDES = [
    null,
    products.find((p) => p.id === 'ab-02'),
    products.find((p) => p.id === 'ab-03'),
  ];
  const [heroSlideIdx, setHeroSlideIdx] = useState(0);

  // Rental-first global booking state
  const [eventDate, setEventDate] = useState(() => addDays(today(), 1));
  const [rentalTier, setRentalTier] = useState(1);
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  // Filters
  const [selectedRegion, setSelectedRegion] = useState('All');
  const [selectedOccasion, setSelectedOccasion] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showWishlistOnly, setShowWishlistOnly] = useState(false);

  // User state
  const [wishlist, setWishlist] = useState([]);
  const [bagItems, setBagItems] = useState([]);

  // Modals & Drawers
  const [dateModalOpen, setDateModalOpen] = useState(false);
  const [consultationOpen, setConsultationOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const filteredItems = useMemo(() => {
    return products.filter((item) => {
      if (sub !== 'All' && item.subcategory !== sub) return false;
      if (showWishlistOnly && !wishlist.includes(item.id)) return false;
      if (selectedRegion !== 'All' && item.region !== selectedRegion)
        return false;
      if (
        selectedOccasion !== 'All' &&
        !item.occasion.includes(selectedOccasion)
      )
        return false;
      if (selectedCategory !== 'all' && item.category !== selectedCategory)
        return false;
      if (onlyAvailable && eventDate) {
        if (!checkPieceAvailability(item, eventDate, rentalTier).available)
          return false;
      }
      return true;
    });
  }, [
    products,
    sub,
    selectedRegion,
    selectedOccasion,
    selectedCategory,
    onlyAvailable,
    eventDate,
    rentalTier,
    showWishlistOnly,
    wishlist,
  ]);

  const handleToggleWishlist = (id) => {
    setWishlist((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleAddToBag = (entry) => {
    setBagItems((prev) => [...prev, entry]);
    setBagOpen(true);
  };

  const handleNavFilter = (filter) => {
    setShowWishlistOnly(filter === 'wishlist');
    setSelectedRegion(['all', 'wishlist'].includes(filter) ? 'All' : filter);
    setSelectedOccasion('All');
    setSelectedCategory('all');
    setOnlyAvailable(false);
    setSub('All');
  };

  const handleApplyEditFilter = (filterObj) => {
    setShowWishlistOnly(false);
    setOnlyAvailable(false);
    setSub('All');
    setSelectedCategory(filterObj.category || 'all');
    setSelectedRegion(filterObj.region || 'All');
    setSelectedOccasion(filterObj.occasion || 'All');
  };

  const handleResetFilters = () => {
    setSelectedRegion('All');
    setSelectedOccasion('All');
    setSelectedCategory('all');
    setOnlyAvailable(false);
    setSub('All');
    setShowWishlistOnly(false);
  };

  return (
    <div className="house">
      <Navbar
        eventDate={eventDate}
        onOpenDateModal={() => setDateModalOpen(true)}
        onOpenConsultation={() => setConsultationOpen(true)}
        onOpenBag={() => setBagOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        onNavFilter={handleNavFilter}
        bagCount={bagItems.length}
        wishlistCount={wishlist.length}
      />

      <main>
        <HeroSection
          heroPiece={HERO_SLIDES[heroSlideIdx]}
          heroImage={settings.hero}
          slidesEnabled={!!(HERO_SLIDES[1] && HERO_SLIDES[2])}
          onBrowse={() => {
            handleResetFilters();
            requestAnimationFrame(() =>
              document.getElementById('catalog').scrollIntoView(),
            );
          }}
          activeSlideIndex={HERO_SLIDES[heroSlideIdx] ? heroSlideIdx : 0}
          onSelectHeroSlide={setHeroSlideIdx}
          onOpenInspector={setInspectedPiece}
        />

        <ScrollShowcase3D onOpenInspector={setInspectedPiece} />

        <CategoryStripAndEdits onApplyEditFilter={handleApplyEditFilter} />
        <Highlights onOpen={setInspectedPiece} />
        <RentalCatalog
          sub={sub}
          setSub={setSub}
          onSelectCategory={(c) => {
            setSelectedCategory(c);
            setSub('All');
          }}
          items={filteredItems}
          wishlistOnly={showWishlistOnly}
          selectedRegion={selectedRegion}
          setSelectedRegion={setSelectedRegion}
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
          onOpenInspector={setInspectedPiece}
          onResetFilters={handleResetFilters}
        />

        <HeritageAndProcess
          onFilterRegion={handleNavFilter}
          onOpenConsultation={() => setConsultationOpen(true)}
        />
      </main>

      {/* Coupled 3D Viewer + Rental Booking Inspector Modal */}
      <RentalInspectorModal
        key={inspectedPiece?.id || 'closed'}
        piece={inspectedPiece}
        initialMode={mode}
        eventDate={eventDate}
        setEventDate={setEventDate}
        rentalTier={rentalTier}
        setRentalTier={setRentalTier}
        onClose={() => setInspectedPiece(null)}
        onSelectPiece={setInspectedPiece}
        onAddToBag={handleAddToBag}
      />

      {/* Luxury Rental Bag Drawer */}
      <RentalBagDrawer
        isOpen={bagOpen}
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
        onSelectPiece={(piece) => setInspectedPiece(piece)}
      />
    </div>
  );
}
