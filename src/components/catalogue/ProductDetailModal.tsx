import { useEffect, useState } from 'react';
import { Box, Check, ShieldCheck, ShoppingBag, Sparkles, X } from 'lucide-react';
import { GOLD_FINISH_PRESETS } from '../../data/studioPieces';
import type { CatalogueProduct, ReshamDoriLength } from '../../types/catalogue';
import type { GoldFinishId } from '../../types/studio';
import { computePriceBreakdown, formatINR } from '../../utils/currency';
import { PieceIllustration } from './PieceIllustration';

interface ProductDetailModalProps {
  product: CatalogueProduct | null;
  onClose: () => void;
  onOpenInStudio: (product: CatalogueProduct, finish: GoldFinishId) => void;
  onAddToBag?: (
    product: CatalogueProduct,
    finish: GoldFinishId,
    doriLength: ReshamDoriLength,
  ) => void;
}

export function ProductDetailModal({
  product,
  onClose,
  onOpenInStudio,
  onAddToBag,
}: ProductDetailModalProps) {
  const [selectedFinish, setSelectedFinish] = useState<GoldFinishId>('antique');
  const [selectedDoriLength, setSelectedDoriLength] = useState<ReshamDoriLength>(
    '18" Classic Princess Drape',
  );
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    if (!product) return;
    setSelectedFinish(product.defaultFinish);
    setSelectedDoriLength(product.defaultDoriLength);
    setAddedFeedback(false);
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const breakdown = computePriceBreakdown(product.pricing);

  const handleReserveClick = () => {
    onAddToBag?.(product, selectedFinish, selectedDoriLength);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 2200);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#100307]/85 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl bg-[#2B0912] border border-[#D4A64A]/45 max-h-[92vh] overflow-y-auto text-[#FAF5EE]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="sticky top-0 z-10 bg-[#1B050B] border-b border-[#D4A64A]/25 px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs tracking-[0.16em] uppercase">
            <span className="text-[#D4A64A] font-semibold">{product.category}</span>
            <span className="text-[#FAF5EE]/30">/</span>
            <span className="font-mono-tabular text-[#DECDB8]">{product.sku}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product detail modal"
            className="p-2 border border-[#D4A64A]/30 text-[#FAF5EE] hover:border-[#D4A64A] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Two-Column Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Column: Image, Specs & Care Guide */}
          <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-[#D4A64A]/20 bg-[#1B050B] p-6 space-y-6">
            <div className="bg-[#3B0E1A] border border-[#D4A64A]/20 aspect-[4/3] overflow-hidden">
              {product.imagePath ? (
                <img
                  src={product.imagePath}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <PieceIllustration motif={product.motif} className="w-full h-full p-4" />
              )}
            </div>

            {product.is3DHero && (
              <button
                type="button"
                onClick={() => onOpenInStudio(product, selectedFinish)}
                className="w-full inline-flex items-center justify-center gap-2.5 bg-[#14452F] text-[#FAF5EE] border border-[#D4A64A]/40 px-5 py-3.5 text-xs tracking-[0.16em] uppercase font-semibold hover:bg-[#D4A64A] hover:text-[#1B050B] transition-colors cursor-pointer"
              >
                <Box className="w-4 h-4" />
                <span>Inspect Hero Piece in 3D Studio</span>
              </button>
            )}

            {/* Hallmarking & Weight Specs */}
            <div className="border border-[#D4A64A]/20 bg-[#2B0912] p-4 space-y-2.5 text-xs">
              <div className="flex items-center gap-2 text-[#D4A64A] font-semibold tracking-[0.14em] uppercase pb-1 border-b border-[#D4A64A]/15">
                <ShieldCheck className="w-4 h-4" />
                <span>Hallmark &amp; Provenance</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#B59E8C]">Purity Standard</span>
                <span className="font-mono-tabular font-medium text-[#FAF5EE]">{product.purity}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#B59E8C]">Net 22K Gold Weight</span>
                <span className="font-mono-tabular font-medium text-[#FAF5EE]">
                  {product.goldWeightGrams.toFixed(2)} g
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#B59E8C]">Gemstone &amp; Polki Weight</span>
                <span className="font-mono-tabular font-medium text-[#FAF5EE]">
                  {product.gemstoneCarats.toFixed(1)} ct
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[#B59E8C]">Atelier Origin</span>
                <span className="text-right text-[#FAF5EE]">{product.craftOrigin}</span>
              </div>
            </div>

            {/* Care Guide */}
            <div className="space-y-2.5">
              <p className="text-[11px] tracking-[0.18em] uppercase font-semibold text-[#D4A64A]">
                Jaipur Enamel &amp; Kundan Care Guide
              </p>
              <ul className="space-y-2 text-xs text-[#DECDB8] leading-relaxed">
                {product.careGuide.map((tip) => (
                  <li key={tip} className="flex items-start gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-[#D4A64A] shrink-0 mt-0.5" />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right Column: Title, Configuration & Transparent INR Breakdown */}
          <div className="lg:col-span-7 p-6 sm:p-8 space-y-6">
            <div className="space-y-2">
              <p className="text-xs tracking-[0.18em] uppercase text-[#D4A64A]">
                {product.collection}
              </p>
              <h2 id="pdp-title" className="font-display text-3xl sm:text-4xl font-medium text-[#FAF5EE]">
                {product.name}
              </h2>
              <p className="text-sm text-[#DECDB8] leading-relaxed pt-1">
                {product.description}
              </p>
            </div>

            {/* Metal Finish Selector */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="tracking-[0.16em] uppercase font-semibold text-[#FAF5EE]">
                  22K Gold Finish
                </span>
                <span className="text-[#DECDB8]">
                  {GOLD_FINISH_PRESETS[selectedFinish].label}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(['antique', 'bright', 'geru'] as GoldFinishId[]).map((finishId) => {
                  const preset = GOLD_FINISH_PRESETS[finishId];
                  const active = selectedFinish === finishId;
                  return (
                    <button
                      key={finishId}
                      type="button"
                      onClick={() => setSelectedFinish(finishId)}
                      className={`flex items-center gap-2.5 p-3 border text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#D4A64A] bg-[#3B0E1A]'
                          : 'border-[#D4A64A]/20 bg-[#1B050B] hover:border-[#D4A64A]/60'
                      }`}
                    >
                      <span
                        className="w-4 h-4 shrink-0 border border-[#FAF5EE]/35"
                        style={{ backgroundColor: preset.colorHex }}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-medium text-[#FAF5EE]">
                        {preset.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Resham Dori Length Selector */}
            <div className="space-y-2.5">
              <label
                htmlFor="dori-length-select"
                className="block text-xs tracking-[0.16em] uppercase font-semibold text-[#FAF5EE]"
              >
                Resham Dori Length &amp; Fit
              </label>
              <select
                id="dori-length-select"
                value={selectedDoriLength}
                onChange={(e) => setSelectedDoriLength(e.target.value as ReshamDoriLength)}
                className="w-full bg-[#1B050B] border border-[#D4A64A]/25 px-4 py-3 text-sm text-[#FAF5EE] focus:outline-none focus:border-[#D4A64A] cursor-pointer"
              >
                {product.availableDoriLengths.map((length) => (
                  <option key={length} value={length}>
                    {length}
                  </option>
                ))}
              </select>
            </div>

            {/* Transparent INR Breakdown */}
            <div className="border border-[#D4A64A]/30 bg-[#1B050B] p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-[#D4A64A]/15 pb-2.5">
                <span className="text-xs tracking-[0.18em] uppercase font-semibold text-[#D4A64A]">
                  Transparent INR Breakdown
                </span>
                <span className="font-mono-tabular text-[11px] text-[#B59E8C]">
                  BIS 916 Certified
                </span>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#DECDB8]">
                    22K Gold Value ({product.goldWeightGrams.toFixed(2)} g)
                  </span>
                  <span className="font-mono-tabular text-[#FAF5EE]">
                    {formatINR(breakdown.goldValue)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#DECDB8]">
                    Polki, Gemstones &amp; Pearls ({product.gemstoneCarats.toFixed(1)} ct)
                  </span>
                  <span className="font-mono-tabular text-[#FAF5EE]">
                    {formatINR(breakdown.gemstoneValue)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#DECDB8]">Jaipur Craftsmanship Charge</span>
                  <span className="font-mono-tabular text-[#FAF5EE]">
                    {formatINR(breakdown.craftsmanshipCharge)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#D4A64A]/15 pt-2">
                  <span className="text-[#DECDB8]">Taxable Subtotal</span>
                  <span className="font-mono-tabular text-[#FAF5EE]">
                    {formatINR(breakdown.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#DECDB8]">GST (3% Jewellery Standard)</span>
                  <span className="font-mono-tabular text-[#FAF5EE]">
                    {formatINR(breakdown.gstAmount)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#D4A64A]/30 pt-3 text-base font-semibold text-[#FAF5EE]">
                  <span>Total Insured Valuation</span>
                  <span className="font-mono-tabular text-lg text-[#D4A64A]">
                    {formatINR(breakdown.total)}
                  </span>
                </div>
              </div>
            </div>

            {/* Action Row */}
            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <button
                type="button"
                onClick={handleReserveClick}
                className="flex-1 inline-flex items-center justify-center gap-2.5 bg-[#D4A64A] text-[#1B050B] px-6 py-4 text-xs tracking-[0.18em] uppercase font-semibold hover:bg-[#FAF5EE] transition-colors cursor-pointer"
              >
                {addedFeedback ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Added to Insured Bag</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>Add to Insured Bag</span>
                  </>
                )}
              </button>

              {product.is3DHero && (
                <button
                  type="button"
                  onClick={() => onOpenInStudio(product, selectedFinish)}
                  className="inline-flex items-center justify-center gap-2 border border-[#D4A64A]/45 px-5 py-4 text-xs tracking-[0.16em] uppercase font-medium text-[#FAF5EE] hover:border-[#D4A64A] hover:text-[#D4A64A] transition-colors cursor-pointer"
                >
                  <Box className="w-4 h-4" />
                  <span>3D Hero</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
