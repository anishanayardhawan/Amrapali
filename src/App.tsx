import { useEffect, useState } from 'react';
import {
  Clock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  ShoppingBag,
} from 'lucide-react';
import { BagDrawer } from './components/bag/BagDrawer';
import { CatalogueSection } from './components/catalogue/CatalogueSection';
import { ProductDetailModal } from './components/catalogue/ProductDetailModal';
import { ConciergeDrawer } from './components/concierge/ConciergeDrawer';
import { CelebrityLookbook } from './components/editorial/CelebrityLookbook';
import { PatronPortal } from './components/orders/PatronPortal';
import { JaipurShowroomSection } from './components/showroom/JaipurShowroomSection';
import { NecklaceStudio } from './components/studio/NecklaceStudio';
import { useBag } from './context/BagContext';
import { AMRAPALI_SHOWROOM } from './data/brand';
import { CATALOGUE_PRODUCTS } from './data/catalogue';
import type { CelebrityLook } from './data/celebrityLookbook';
import { HERO_STUDIO_PIECE } from './data/studioPieces';
import { usePatronFirebase } from './hooks/usePatronFirebase';
import type { CatalogueProduct, ReshamDoriLength } from './types/catalogue';
import type { GoldFinishId, StudioPiece } from './types/studio';

function buildCustomGlbPiece(filename: string): StudioPiece {
  const baseName = filename.replace(/\.glb$/i, '');
  const displayTitle = baseName
    .split(/[-_]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

  return {
    id: `glb-${baseName}`,
    name: displayTitle || filename,
    collection: 'Studio Upload Archive',
    category: 'Bridal',
    glbPath: `/models/${filename}`,
    proceduralVariant: 'rani-haar',
    goldPurity: 'BIS 916 (22K)',
    goldWeightGrams: 75.0,
    summary: `Custom 3D GLB asset loaded directly from public/models/${filename}.`,
    callouts: HERO_STUDIO_PIECE.callouts,
  };
}

export function App() {
  const [extraStudioPieces, setExtraStudioPieces] = useState<StudioPiece[]>([]);
  const [studioPieceId, setStudioPieceId] = useState<string>(HERO_STUDIO_PIECE.id);
  const [studioFinish, setStudioFinish] = useState<GoldFinishId>('antique');
  const [selectedProduct, setSelectedProduct] = useState<CatalogueProduct | null>(null);
  const [conciergeOpen, setConciergeOpen] = useState<boolean>(false);

  const { totalQuantity, openDrawer, addItem } = useBag();
  const patron = usePatronFirebase();

  useEffect(() => {
    let cancelled = false;
    fetch('/api/models')
      .then((res) => (res.ok ? res.json() : { models: [] }))
      .then((data: { models?: string[] }) => {
        if (cancelled || !Array.isArray(data.models)) return;
        const discovered = data.models
          .filter((file) => `/models/${file}` !== HERO_STUDIO_PIECE.glbPath)
          .map(buildCustomGlbPiece);
        setExtraStudioPieces(discovered);
      })
      .catch(() => {
        // Ignore when running purely static build without backend
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleOpenInStudio = (product: CatalogueProduct, finish?: GoldFinishId) => {
    setStudioPieceId(HERO_STUDIO_PIECE.id);
    setStudioFinish(finish ?? product.defaultFinish);
    setSelectedProduct(null);
    document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleOpenProductById = (catalogueProductId: string) => {
    const match = CATALOGUE_PRODUCTS.find((p) => p.id === catalogueProductId);
    if (match) {
      setSelectedProduct(match);
    }
  };

  const handleSelectCelebrityLook = (look: CelebrityLook) => {
    handleOpenProductById(look.catalogueProductId);
  };

  const handleAddToBag = (
    product: CatalogueProduct,
    finish: GoldFinishId,
    doriLength: ReshamDoriLength,
  ) => {
    addItem(product, finish, doriLength);
  };

  return (
    <div className="min-h-screen bg-[#2B0912] text-[#FAF5EE] flex flex-col">
      {/* Minimal Editorial Top Header (no address or verbose copy) */}
      <header className="sticky top-0 z-30 border-b border-[#D4A64A]/20 bg-[#1B050B]">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 h-16 flex items-center justify-between">
          <div className="flex items-baseline gap-3">
            <span className="font-display text-2xl sm:text-3xl tracking-[0.14em] uppercase font-semibold text-[#FAF5EE]">
              Amrapali
            </span>
            <span className="text-[11px] tracking-[0.22em] uppercase text-[#D4A64A] font-medium">
              Jaipur
            </span>
          </div>

          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-8 text-xs tracking-[0.16em] uppercase text-[#DECDB8]"
          >
            <a href="#celebrity-muses" className="hover:text-[#D4A64A] transition-colors">
              Muses
            </a>
            <a href="#studio" className="hover:text-[#D4A64A] transition-colors">
              3D Hero
            </a>
            <a href="#catalogue" className="hover:text-[#D4A64A] transition-colors">
              Collections
            </a>
            <a href="#patron" className="hover:text-[#D4A64A] transition-colors">
              Orders
            </a>
            <a href="#showroom" className="hover:text-[#D4A64A] transition-colors">
              Consultation
            </a>
          </nav>

          <div className="flex items-center gap-3 text-xs tracking-[0.14em] uppercase">
            <button
              type="button"
              onClick={() => setConciergeOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 border border-[#D4A64A]/35 px-3 py-2 text-[#FAF5EE] hover:border-[#D4A64A] hover:text-[#D4A64A] cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#D4A64A]" />
              <span>Concierge</span>
            </button>
            <button
              type="button"
              onClick={openDrawer}
              className="inline-flex items-center gap-2 bg-[#D4A64A] text-[#1B050B] px-3.5 py-2 font-mono-tabular font-semibold hover:bg-[#FAF5EE] cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Bag ({totalQuantity})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content: 1. Visual Hook -> 2. 3D Hero Trust -> 3. Shop Collections -> 4. Orders & Consultation -> 5. Absolute Bottom Address */}
      <main className="flex-1">
        {/* 1. Opening Visual Hook: Horizontal Scrolling Celebrity Muses */}
        <CelebrityLookbook onSelectLook={handleSelectCelebrityLook} />

        {/* 2. Hero 3D Inspection for Trust + Companion Archival Images */}
        <section id="studio" className="max-w-7xl mx-auto px-6 lg:px-10 py-14 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs tracking-[0.2em] uppercase text-[#D4A64A] font-semibold">
                Hero 3D Inspection
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#FAF5EE] mt-1">
                Inspect Craftsmanship in Three Dimensions
              </h2>
            </div>
            <p className="text-xs text-[#B59E8C]">
              Press{' '}
              <kbd className="font-mono-tabular border border-[#D4A64A]/35 px-1.5 py-0.5 text-[#FAF5EE]">
                H
              </kbd>{' '}
              to toggle studio controls.
            </p>
          </div>

          <NecklaceStudio
            selectedPieceId={studioPieceId}
            onSelectPiece={setStudioPieceId}
            selectedFinish={studioFinish}
            onFinishChange={setStudioFinish}
            extraPieces={extraStudioPieces}
            onOpenCatalogueProduct={handleOpenProductById}
          />
        </section>

        {/* 3. Compilation of Collections to Shop */}
        <CatalogueSection
          onSelectProduct={setSelectedProduct}
          onInspectInStudio={(product) => handleOpenInStudio(product)}
        />

        {/* 4. Patron Orders & Delivery Vault */}
        <PatronPortal
          isFirebaseConfigured={patron.isFirebaseConfigured}
          user={patron.user}
          authLoading={patron.authLoading}
          authError={patron.authError}
          profile={patron.profile}
          orders={patron.orders}
          consultations={patron.consultations}
          onSignIn={patron.signInWithGoogle}
          onSignOut={patron.signOutUser}
          onSaveProfile={patron.saveDeliveryProfile}
          onCancelOrder={patron.cancelOrder}
          onCancelConsultation={patron.cancelConsultation}
        />

        {/* 5. Showroom Map & Bespoke Bridal Consultation */}
        <JaipurShowroomSection
          user={patron.user}
          isFirebaseConfigured={patron.isFirebaseConfigured}
          savedProfile={patron.profile}
          onSignIn={patron.signInWithGoogle}
          onBookConsultation={patron.bookConsultation}
        />
      </main>

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onOpenInStudio={handleOpenInStudio}
        onAddToBag={handleAddToBag}
      />

      {/* Slide-Over Insured Bag & Checkout Drawer */}
      <BagDrawer
        user={patron.user}
        isFirebaseConfigured={patron.isFirebaseConfigured}
        savedProfile={patron.profile}
        onSignIn={patron.signInWithGoogle}
        onPlaceOrder={patron.placeOrder}
      />

      {/* Bottom-Right Corner Bot + Bespoke Bridal Consultation Shortcut */}
      <ConciergeDrawer
        isOpen={conciergeOpen}
        onOpen={() => setConciergeOpen(true)}
        onClose={() => setConciergeOpen(false)}
      />

      {/* Absolute Bottom Verified Showroom Address Footer */}
      <footer className="border-t border-[#D4A64A]/25 bg-[#1B050B] text-[#FAF5EE] pb-20">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-10 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-[#DECDB8]">
          <div className="space-y-2">
            <p className="font-display text-xl text-[#D4A64A] tracking-[0.12em] uppercase">
              {AMRAPALI_SHOWROOM.storeName}
            </p>
            <p className="flex items-start gap-2 leading-relaxed">
              <MapPin className="w-4 h-4 text-[#D4A64A] shrink-0 mt-0.5" />
              <span>{AMRAPALI_SHOWROOM.address}</span>
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] tracking-[0.18em] uppercase text-[#D4A64A] font-semibold">
              Showroom Hours
            </p>
            <p className="flex items-start gap-2">
              <Clock className="w-4 h-4 text-[#D4A64A] shrink-0 mt-0.5" />
              <span>
                {AMRAPALI_SHOWROOM.hours}
                <br />
                <span className="text-[#B59E8C]">{AMRAPALI_SHOWROOM.holidays}</span>
              </span>
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] tracking-[0.18em] uppercase text-[#D4A64A] font-semibold">
              Private Concierge Desk
            </p>
            <p className="flex items-center gap-2 font-mono-tabular text-[#FAF5EE]">
              <Phone className="w-3.5 h-3.5 text-[#D4A64A]" />
              <span>{AMRAPALI_SHOWROOM.phone}</span>
            </p>
            <p className="flex items-center gap-2">
              <Mail className="w-3.5 h-3.5 text-[#D4A64A]" />
              <a
                href={`mailto:${AMRAPALI_SHOWROOM.email}`}
                className="text-[#D4A64A] underline underline-offset-4 hover:text-[#FAF5EE]"
              >
                {AMRAPALI_SHOWROOM.email}
              </a>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
