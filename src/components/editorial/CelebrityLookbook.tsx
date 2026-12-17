import { useRef } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { CELEBRITY_LOOKBOOK, type CelebrityLook } from '../../data/celebrityLookbook';

interface CelebrityLookbookProps {
  onSelectLook: (look: CelebrityLook) => void;
}

export function CelebrityLookbook({ onSelectLook }: CelebrityLookbookProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);

  const scrollTrack = (direction: 'left' | 'right') => {
    const el = trackRef.current;
    if (!el) return;
    const distance = direction === 'left' ? -380 : 380;
    el.scrollBy({ left: distance, behavior: 'smooth' });
  };

  return (
    <section
      id="celebrity-muses"
      className="border-b border-[#D4A64A]/20 bg-gradient-to-b from-[#3B0E1A] to-[#1B050B]"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-10 pt-8 pb-12 space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] tracking-[0.22em] uppercase text-[#D4A64A] font-semibold">
              Amrapali Jewels Jaipur
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-medium text-[#FAF5EE] mt-1">
              Worn on the Red Carpet &amp; Royal Stages
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollTrack('left')}
              aria-label="Scroll celebrity gallery left"
              className="p-2.5 border border-[#D4A64A]/35 bg-[#2B0912] text-[#FAF5EE] hover:border-[#D4A64A] hover:text-[#D4A64A] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollTrack('right')}
              aria-label="Scroll celebrity gallery right"
              className="p-2.5 border border-[#D4A64A]/35 bg-[#2B0912] text-[#FAF5EE] hover:border-[#D4A64A] hover:text-[#D4A64A] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          ref={trackRef}
          className="flex gap-5 overflow-x-auto snap-x snap-mandatory lookbook-scroll pb-4"
        >
          {CELEBRITY_LOOKBOOK.map((look) => (
            <article
              key={look.id}
              className="snap-start shrink-0 w-[265px] sm:w-[310px] border border-[#D4A64A]/25 bg-[#2B0912] group"
            >
              <button
                type="button"
                onClick={() => onSelectLook(look)}
                className="block w-full text-left cursor-pointer"
              >
                <div className="aspect-[3/4] w-full overflow-hidden bg-[#3B0E1A] border-b border-[#D4A64A]/20">
                  <img
                    src={look.imagePath}
                    alt={`${look.occasion} — ${look.jewelleryTitle}`}
                    className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-4 space-y-1">
                  <p className="text-[10px] tracking-[0.2em] uppercase text-[#D4A64A] font-semibold">
                    {look.occasion}
                  </p>
                  <h2 className="font-display text-xl font-medium text-[#FAF5EE] leading-snug">
                    {look.headline}
                  </h2>
                  <p className="text-xs text-[#DECDB8] flex items-center justify-between pt-1">
                    <span className="truncate pr-2">{look.jewelleryTitle}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#D4A64A] shrink-0" />
                  </p>
                </div>
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
