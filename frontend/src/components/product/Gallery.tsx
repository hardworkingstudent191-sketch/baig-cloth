import { useEffect, useRef, useState, type MouseEvent } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { AnimatePresence, motion } from "motion/react";
import { X, ChevronLeft, ChevronRight, Maximize2 } from "lucide-react";
import { imageSource } from "../../lib/images";
import type { ProductImage } from "../../lib/types";
import Badge from "../ui/Badge";

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatches(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [query]);
  return matches;
}

function originFrom(e: { clientX: number; clientY: number }, el: HTMLElement): string {
  const r = el.getBoundingClientRect();
  const x = Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100));
  const y = Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100));
  return `${x}% ${y}%`;
}

/**
 * Product gallery. Phones: one swipeable 4:5 image at a time with a
 * counter; desktop: a two-column stack of large images. Tapping opens the
 * lightbox (swipe, arrows, double-tap to zoom).
 */
export default function Gallery({ images, name, badges }: { images: ProductImage[]; name: string; badges?: React.ReactNode }) {
  const [ref, embla] = useEmblaCarousel({ loop: images.length > 1, align: "start" });
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState<number | null>(null);
  // Only the layout that is actually visible loads eagerly; lazy images in the hidden one are never fetched.
  const isDesktop = useMediaQuery("(min-width: 768px)");

  useEffect(() => {
    if (!embla) return;
    const onSelect = () => setIndex(embla.selectedScrollSnap());
    embla.on("select", onSelect);
    return () => {
      embla.off("select", onSelect);
    };
  }, [embla]);

  if (images.length === 0) {
    return <div className="aspect-[4/5] bg-bone rounded-card grid place-items-center text-muted text-sm">Photos coming soon</div>;
  }

  return (
    <>
      {/* Phone: carousel */}
      <div className="md:hidden relative -mx-[var(--page-gutter)]">
        <div ref={ref} className="overflow-hidden">
          <div className="flex">
            {images.map((img, i) => {
              const src = imageSource(img, 1000, `${name} — photo ${i + 1}`);
              return (
                <button key={i} type="button" onClick={() => setLightbox(i)} className="min-w-0 flex-[0_0_100%] aspect-[4/5] bg-bone" aria-label="Open photo">
                  <img src={src.src} srcSet={src.srcSet} sizes="100vw" width={src.width} height={src.height} alt={src.alt} loading={!isDesktop && i === 0 ? "eager" : "lazy"} fetchPriority={!isDesktop && i === 0 ? "high" : "auto"} decoding="async" className="h-full w-full object-cover" />
                </button>
              );
            })}
          </div>
        </div>
        <div className="absolute left-4 top-4 flex flex-col gap-1">{badges}</div>
        {images.length > 1 && (
          <span className="absolute right-3 bottom-3 rounded-pill bg-ink/70 text-ivory text-[12px] px-2 py-1 tabular-nums">{index + 1} / {images.length}</span>
        )}
      </div>

      {/* Desktop: stacked */}
      <div className="hidden md:grid grid-cols-2 gap-3">
        {images.map((img, i) => {
          const src = imageSource(img, 1000, `${name} — photo ${i + 1}`);
          const single = images.length === 1;
          return (
            <button key={i} type="button" onClick={() => setLightbox(i)} className={`group relative aspect-[4/5] overflow-hidden rounded-card bg-bone ${single ? "col-span-2 justify-self-center h-[min(80vh,860px)]" : i === 0 && images.length % 2 === 1 ? "col-span-2 max-h-[80vh]" : ""}`} aria-label="Open photo">
              <img src={src.src} srcSet={src.srcSet} sizes="(min-width: 1280px) 45vw, 50vw" width={src.width} height={src.height} alt={src.alt} loading={isDesktop && i < 2 ? "eager" : "lazy"} fetchPriority={isDesktop && i === 0 ? "high" : "auto"} decoding="async" className="h-full w-full object-cover transition-transform duration-[1200ms] [transition-timing-function:var(--ease-out-expo)] group-hover:scale-[1.03]" />
              {i === 0 && <div className="absolute left-4 top-4 flex flex-col gap-1">{badges}</div>}
              <span className="absolute right-3 bottom-3 grid h-9 w-9 place-items-center rounded-full bg-ivory/90 text-charcoal opacity-0 group-hover:opacity-100 transition-opacity"><Maximize2 size={16} /></span>
            </button>
          );
        })}
      </div>

      <AnimatePresence>{lightbox !== null && <Lightbox images={images} name={name} start={lightbox} onClose={() => setLightbox(null)} />}</AnimatePresence>
    </>
  );
}

function Lightbox({ images, name, start, onClose }: { images: ProductImage[]; name: string; start: number; onClose: () => void }) {
  const zoomedRef = useRef(false);
  const [ref, embla] = useEmblaCarousel({ loop: images.length > 1, startIndex: start, watchDrag: () => !zoomedRef.current });
  const [index, setIndex] = useState(start);
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  useEffect(() => {
    zoomedRef.current = zoomed;
  }, [zoomed]);

  useEffect(() => {
    if (!embla) return;
    const onSelect = () => {
      setIndex(embla.selectedScrollSnap());
      setZoomed(false);
    };
    embla.on("select", onSelect);
    return () => {
      embla.off("select", onSelect);
    };
  }, [embla]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") embla?.scrollNext();
      if (e.key === "ArrowLeft") embla?.scrollPrev();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [embla, onClose]);

  // Always measured against the slide, never the scaled <img> (its rect is transformed).
  function toggleZoomAt(e: MouseEvent, slide: HTMLElement | null) {
    if (!zoomed && slide) setOrigin(originFrom(e, slide));
    setZoomed(!zoomed);
  }

  return (
    <motion.div className="fixed inset-0 z-[60] bg-ink text-ivory flex flex-col" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} role="dialog" aria-modal="true" aria-label={`${name} photos`} data-lenis-prevent>
      <div className="flex items-center justify-between px-4 h-14 shrink-0">
        <span className="text-sm tabular-nums text-ivory/70">{index + 1} / {images.length}</span>
        <button type="button" onClick={onClose} className="-mr-2.5 grid h-11 w-11 place-items-center" aria-label="Close"><X size={24} strokeWidth={1.5} /></button>
      </div>
      <div ref={ref} className="flex-1 overflow-hidden">
        <div className="flex h-full">
          {images.map((img, i) => {
            const src = imageSource(img, 1600, `${name} — photo ${i + 1}`);
            return (
              <div
                key={i}
                className="min-w-0 flex-[0_0_100%] h-full grid place-items-center overflow-hidden"
                style={{ touchAction: zoomed ? "none" : undefined }}
                onDoubleClick={(e) => toggleZoomAt(e, e.currentTarget)}
                onPointerMove={(e) => {
                  if (zoomed && i === index && (e.pointerType === "mouse" || e.pointerType === "touch" || e.buttons === 1)) setOrigin(originFrom(e, e.currentTarget));
                }}
              >
                <img src={src.src} srcSet={src.srcSet} sizes="100vw" alt={src.alt} className={`max-h-full max-w-full object-contain transition-transform duration-300 ${zoomed && i === index ? "scale-[2.2] cursor-zoom-out" : "cursor-zoom-in"}`} style={{ transformOrigin: i === index ? origin : undefined }} onClick={(e) => i === index && window.matchMedia("(pointer: fine)").matches && toggleZoomAt(e, e.currentTarget.parentElement)} draggable={false} />
              </div>
            );
          })}
        </div>
      </div>
      {images.length > 1 && (
        <>
          <button type="button" onClick={() => embla?.scrollPrev()} className="hidden md:grid absolute left-4 top-1/2 -translate-y-1/2 h-12 w-12 place-items-center rounded-full bg-ivory/10 hover:bg-ivory/20" aria-label="Previous photo"><ChevronLeft /></button>
          <button type="button" onClick={() => embla?.scrollNext()} className="hidden md:grid absolute right-4 top-1/2 -translate-y-1/2 h-12 w-12 place-items-center rounded-full bg-ivory/10 hover:bg-ivory/20" aria-label="Next photo"><ChevronRight /></button>
        </>
      )}
      <p className="text-center text-xs text-ivory/50 pb-4 md:hidden">Swipe · double-tap to zoom · drag to look around</p>
    </motion.div>
  );
}

export { Badge };
