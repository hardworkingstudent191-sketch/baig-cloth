import type { CSSProperties } from "react";
import type { Product } from "../../lib/types";
import ProductCard from "./ProductCard";

/** 2 columns on phones, 3 from md, 4 from lg. */
export default function ProductGrid({ products, priorityCount = 4, columns = "grid-cols-2 md:grid-cols-3 lg:grid-cols-4" }: { products: Product[]; priorityCount?: number; columns?: string }) {
  return (
    <ul className={`grid ${columns} gap-x-3 gap-y-8 md:gap-x-6 md:gap-y-12`}>
      {products.map((p, i) => (
        <li key={p.id} className="reveal card-lift" style={{ "--i": i % 4 } as CSSProperties}>
          <ProductCard product={p} priority={i < priorityCount} />
        </li>
      ))}
    </ul>
  );
}
/** Horizontal rail for phones (snap-scroll), grid on desktop — used for "New in", related products, recently viewed. */
export function ProductRail({ products, priorityCount = 2 }: { products: Product[]; priorityCount?: number }) {
  return (
    <ul className="flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-[var(--page-gutter)] px-[var(--page-gutter)] scroll-px-[var(--page-gutter)] md:mx-0 md:px-0 md:scroll-px-0 md:grid md:grid-cols-4 md:gap-6 md:overflow-visible">
      {products.map((p, i) => (
        <li key={p.id} className="w-[68vw] sm:w-[44vw] md:w-auto shrink-0 snap-start">
          <ProductCard product={p} priority={i < priorityCount} sizes="(min-width: 768px) 25vw, 68vw" />
        </li>
      ))}
    </ul>
  );
}
