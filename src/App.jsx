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
import { JEWELLERY_CATALOG, checkPieceAvailability } from './data/catalog';

// Featured specimens selectable in the hero 3D jharokha arch
const HERO_SLIDES = [
  JEWELLERY_CATALOG[0], // Padmavati Lotus Jadau (Front Polki ⇄ Back Meenakari!)
  JEWELLERY_CATALOG[1], // Deccan Meher Polki Choker
  JEWELLERY_CATALOG[2], // Thanjavur Lakshmi Kasulaperu Haram
];

export default function App() {
  const [heroSlideIdx, setHeroSlideIdx] = useState(0);

  // Rental-first global booking state
  const [eventDate, setEventDate] = useState('2027-01-14');
  const [rentalTier, setRentalTier] = useState(3);
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  // Filters
  const [selectedRegion, setSelectedRegion] = useState('All');
  const [selectedOccasion, setSelectedOccasion] = useState('All');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showWishlistOnly, setShowWishlistOnly] = useState(false);

  // User state
  const [wishlist, setWishlist] = useState(['ab-01']);
  const [bagItems, setBagItems] = useState([]);

  // Modals & Drawers
  const [inspectedPiece, setInspectedPiece] = useState(null);
  const [dateModalOpen, setDateModalOpen] = useState(false);
  const [consultationOpen, setConsultationOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const filteredItems = useMemo(() => {
    return JEWELLERY_CATALOG.filter((item) => {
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
  };

  const handleApplyEditFilter = (filterObj) => {
    setShowWishlistOnly(false);
    setOnlyAvailable(false);
    setSelectedCategory(filterObj.category || 'all');
    setSelectedRegion(filterObj.region || 'All');
    setSelectedOccasion(filterObj.occasion || 'All');
  };

  const handleResetFilters = () => {
    setSelectedRegion('All');
    setSelectedOccasion('All');
    setSelectedCategory('all');
    setOnlyAvailable(false);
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
          onBrowse={() => {
            handleResetFilters();
            requestAnimationFrame(() =>
              document.getElementById('catalog').scrollIntoView(),
            );
          }}
          activeSlideIndex={heroSlideIdx}
          onSelectHeroSlide={setHeroSlideIdx}
          onOpenInspector={setInspectedPiece}
        />

        <ScrollShowcase3D
          onOpenInspector={(piece) => setInspectedPiece(piece)}
        />

        <CategoryStripAndEdits onApplyEditFilter={handleApplyEditFilter} />
        <RentalCatalog
          onSelectCategory={setSelectedCategory}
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
          onOpenInspector={(piece) => setInspectedPiece(piece)}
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
        eventDate={eventDate}
        setEventDate={setEventDate}
        rentalTier={rentalTier}
        setRentalTier={setRentalTier}
        onClose={() => setInspectedPiece(null)}
        onSelectPiece={(next) => setInspectedPiece(next)}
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
