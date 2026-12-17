import { useMemo, useState } from 'react';
import { ArrowUpRight, Search, SlidersHorizontal, X } from 'lucide-react';
import { CATALOGUE_CATEGORIES, CATALOGUE_PRODUCTS } from '../../data/catalogue';
import type { CatalogueCategory, CatalogueProduct } from '../../types/catalogue';
import { computePriceBreakdown, formatINR } from '../../utils/currency';
import { PieceIllustration } from './PieceIllustration';

interface CatalogueSectionProps {
  onSelectProduct: (product: CatalogueProduct) => void;
  onInspectInStudio: (product: CatalogueProduct) => void;
}

export function CatalogueSection({
  onSelectProduct,
  onInspectInStudio,
}: CatalogueSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<CatalogueCategory>('All');
  const [selectedCollection, setSelectedCollection] = useState<string>('All Collections');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const collections = useMemo(() => {
    const unique = Array.from(new Set(CATALOGUE_PRODUCTS.map((p) => p.collection)));
    return ['All Collections', ...unique];
  }, []);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CATALOGUE_PRODUCTS.filter((product) => {
      if (selectedCategory !== 'All' && product.category !== selectedCategory) {
        return false;
      }
      if (
        selectedCollection !== 'All Collections' &&
        product.collection !== selectedCollection
      ) {
        return false;
      }
      if (!q) return true;

      return (
        product.name.toLowerCase().includes(q) ||
        product.sku.toLowerCase().includes(q) ||
        product.collection.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q) ||
        product.gemstoneSummary.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, selectedCollection, searchQuery]);

  const hasActiveFilters =
    selectedCategory !== 'All' ||
    selectedCollection !== 'All Collections' ||
    searchQuery.trim().length > 0;

  return (
    <section id="catalogue" className="border-t border-[#D4A64A]/20 bg-[#2B0912]">
      <div className="max-w-7xl mx-auto px-6 lg:px-10 py-14 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#D4A64A]/20 pb-6">
          <div>
            <p className="text-xs tracking-[0.2em] uppercase text-[#D4A64A] font-semibold">
              Jaipur Heritage Archive
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#FAF5EE] mt-1">
              Heritage Catalogue &amp; Valuation
            </h2>
          </div>
          <p className="text-xs text-[#DECDB8] max-w-md">
            BIS 916 hallmarked in Jaipur with itemized gold, gemstone, craftsmanship, and 3% GST.
          </p>
        </div>

        {/* Category Tabs + Search & Collection Controls */}
        <div className="space-y-4">
          <div
            className="flex flex-wrap items-center gap-2"
            role="tablist"
            aria-label="Jewellery categories"
          >
            {CATALOGUE_CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-4 py-2 text-xs tracking-[0.14em] uppercase border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#D4A64A] text-[#1B050B] border-[#D4A64A] font-semibold'
                      : 'bg-[#1B050B] text-[#DECDB8] border-[#D4A64A]/25 hover:border-[#D4A64A] hover:text-[#FAF5EE]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div className="md:col-span-6 relative">
              <Search className="w-4 h-4 text-[#B59E8C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search polki, meenakari, emerald, SKU..."
                aria-label="Search heritage catalogue"
                className="w-full bg-[#1B050B] border border-[#D4A64A]/25 pl-10 pr-4 py-2.5 text-sm text-[#FAF5EE] placeholder:text-[#B59E8C] focus:outline-none focus:border-[#D4A64A]"
              />
            </div>

            <div className="md:col-span-4 relative flex items-center">
              <SlidersHorizontal className="w-4 h-4 text-[#B59E8C] absolute left-3.5 pointer-events-none" />
              <select
                value={selectedCollection}
                onChange={(e) => setSelectedCollection(e.target.value)}
                aria-label="Filter by collection"
                className="w-full bg-[#1B050B] border border-[#D4A64A]/25 pl-10 pr-4 py-2.5 text-sm text-[#FAF5EE] focus:outline-none focus:border-[#D4A64A] cursor-pointer"
              >
                {collections.map((collection) => (
                  <option key={collection} value={collection}>
                    {collection}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2 flex items-center justify-between md:justify-end gap-3 text-xs">
              <span className="font-mono-tabular text-[#DECDB8]">
                {filteredProducts.length}{' '}
                {filteredProducts.length === 1 ? 'Piece' : 'Pieces'}
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('All');
                    setSelectedCollection('All Collections');
                    setSearchQuery('');
                  }}
                  className="inline-flex items-center gap-1 text-[#D4A64A] hover:text-[#FAF5EE] uppercase tracking-[0.12em] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="border border-[#D4A64A]/25 bg-[#1B050B] p-12 text-center space-y-3">
            <p className="font-display text-2xl text-[#FAF5EE]">
              No heirloom pieces match the current filter
            </p>
            <p className="text-sm text-[#DECDB8]">
              Reset your search or switch category to explore the full Jaipur archive.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => {
              const breakdown = computePriceBreakdown(product.pricing);
              return (
                <article
                  key={product.id}
                  className="border border-[#D4A64A]/25 bg-[#1B050B] flex flex-col justify-between group hover:border-[#D4A64A] transition-colors"
                >
                  <div>
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="w-full block bg-[#3B0E1A] border-b border-[#D4A64A]/15 cursor-pointer text-left"
                    >
                      <div className="px-4 py-2.5 flex items-center justify-between text-[11px] font-mono-tabular text-[#DECDB8] bg-[#1B050B]/70 border-b border-[#D4A64A]/15">
                        <span>{product.sku}</span>
                        <span className="text-[#D4A64A] font-medium">
                          {product.goldWeightGrams.toFixed(1)} g · BIS 916
                        </span>
                      </div>
                      <div className="aspect-[4/3] w-full overflow-hidden">
                        {product.imagePath ? (
                          <img
                            src={product.imagePath}
                            alt={product.name}
                            loading="lazy"
                            className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <PieceIllustration
                            motif={product.motif}
                            className="w-full h-full p-4"
                          />
                        )}
                      </div>
                    </button>

                    <div className="p-5 space-y-2">
                      <div className="flex items-center justify-between text-[11px] tracking-[0.14em] uppercase text-[#D4A64A] font-semibold">
                        <span>{product.category}</span>
                        <span className="text-[#B59E8C] font-normal">
                          {product.is3DHero ? 'Interactive 3D Hero' : product.collection}
                        </span>
                      </div>
                      <h3 className="font-display text-2xl font-medium text-[#FAF5EE] leading-snug">
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="text-left hover:text-[#D4A64A] transition-colors cursor-pointer"
                        >
                          {product.name}
                        </button>
                      </h3>
                      <p className="text-xs text-[#DECDB8] leading-relaxed line-clamp-2">
                        {product.gemstoneSummary}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 border-t border-[#D4A64A]/15 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[10px] tracking-[0.16em] uppercase text-[#B59E8C]">
                        Incl. 3% GST
                      </p>
                      <p className="font-mono-tabular text-base font-semibold text-[#FAF5EE]">
                        {formatINR(breakdown.total)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {product.is3DHero && (
                        <button
                          type="button"
                          onClick={() => onInspectInStudio(product)}
                          title="Inspect Hero Piece in 3D Studio"
                          className="border border-[#D4A64A]/40 px-3 py-2 text-[11px] tracking-[0.12em] uppercase text-[#D4A64A] hover:bg-[#D4A64A] hover:text-[#1B050B] transition-colors cursor-pointer"
                        >
                          3D Hero
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="inline-flex items-center gap-1.5 bg-[#D4A64A] text-[#1B050B] px-4 py-2 text-[11px] tracking-[0.14em] uppercase font-semibold hover:bg-[#FAF5EE] transition-colors cursor-pointer"
                      >
                        <span>Details</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
