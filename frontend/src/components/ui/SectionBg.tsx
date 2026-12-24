import { useEffect, useRef, type CSSProperties } from "react";

/**
 * A moving backdrop behind a section, drawn from that section's subject:
 *
 *   weave   crossing warp and weft threads           (shop by fabric)
 *   wash    two soft pools of the cloth's own colours (the colour rail)
 *   glint   zari-like sparks                          (the festive band)
 *   tape    a tailor's tape sliding along the edges   (help me choose)
 *   folds   broad soft bands, like folded cloth       (collections)
 *   sweep   a slow pass of warm light                 (featured pieces)
 *   stripes diagonal ticking                          (sale)
 *   stitch  a running stitch joining the steps        (how ordering works)
 *   rings   a location ping                           (find us)
 *
 * Everything moves by transform only, and the animation is paused while the
 * section is off screen, so an idle page costs nothing. The styles live in
 * index.css (.sbg-*). Put it first inside a `relative isolate` container.
 */
export type BgKind = "weave" | "wash" | "glint" | "tape" | "folds" | "sweep" | "stripes" | "stitch" | "rings";

export default function SectionBg({ kind, style }: { kind: BgKind; style?: CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      el.setAttribute("data-live", "");
      return;
    }
    const io = new IntersectionObserver(([entry]) => el.toggleAttribute("data-live", entry.isIntersecting), { rootMargin: "160px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} aria-hidden="true" className={`sbg sbg-${kind}`} style={style}>
      {kind === "stitch" && (
        <svg viewBox="0 0 2400 300" preserveAspectRatio="none">
          {/* two identical waves, so sliding the drawing by half its width loops without a seam */}
          <path d="M0 150 C 150 30, 450 30, 600 150 S 1050 270, 1200 150 S 1650 30, 1800 150 S 2250 270, 2400 150" fill="none" vectorEffect="non-scaling-stroke" />
        </svg>
      )}
      {kind === "glint" && <b />}
      {kind === "rings" && (
        <>
          <i />
          <i />
          <i />
        </>
      )}
    </div>
  );
}
