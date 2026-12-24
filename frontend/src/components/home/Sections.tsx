import { useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import useEmblaCarousel from "embla-carousel-react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowRight, ArrowUpRight, MessageCircle, Search as SearchIcon, PackageCheck, Star, Instagram, MapPin, Clock } from "lucide-react";
import type { Category, Collection, HomeData, InstagramPost, Product, SiteSettings, Testimonial } from "../../lib/types";
import { api } from "../../lib/api";
import { useFetch } from "../../lib/useFetch";
import { slugify } from "../../lib/format";
import { primaryImage } from "../../lib/images";
import { images as media } from "../../generated/media";
import { EASE } from "../../lib/motion";
import { whatsappUrl, generalEnquiryMessage } from "../../lib/whatsapp";
import Reveal from "../ui/Reveal";
import SectionHeading from "../ui/SectionHeading";
import { ButtonAnchor, ButtonLink } from "../ui/Button";
import { ProductRail } from "../product/ProductGrid";
import { CollectionCard } from "../../pages/CollectionsPage";
import Price from "../ui/Price";
import Img from "../ui/Img";

/* ------------------------------------------------------------------ */
/* Marquee: a slow ticker of what we sell — editorial texture, zero cost */
/* ------------------------------------------------------------------ */
export function Marquee({ items }: { items: string[] }) {
  const row = [...items, ...items];
  return (
    <div className="border-y border-line bg-ivory py-3.5 overflow-hidden" aria-hidden="true">
      <div className="flex w-max animate-[marquee_40s_linear_infinite] motion-reduce:animate-none">
        {row.map((t, i) => (
          <span key={i} className="eyebrow text-charcoal/70 px-6 flex items-center gap-6">
            {t}<span className="h-1 w-1 rounded-full bg-sand" />
          </span>
        ))}
      </div>
      <style>{`@keyframes marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}`}</style>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Shop by: two portrait tiles                                          */
/* ------------------------------------------------------------------ */
export function ShopBy({ counts, featured }: { counts: HomeData["counts"]; featured: Product[] }) {
  const tile = (gender: "women" | "men") => {
    const placeholder = media[`tile-${gender}`];
    const fallback = featured.find((p) => (gender === "women" ? p.pieces === 3 : p.pieces !== 3));
    const img = placeholder ? { src: placeholder.src, srcSet: placeholder.srcSet, alt: placeholder.alt } : fallback ? primaryImage(fallback.images, fallback.image_urls, 1000, "") : null;
    return { img, label: gender === "women" ? "Women" : "Men", sub: gender === "women" ? "Lawn · Embroidered" : "Wash & Wear", count: counts[gender] };
  };
  const tiles = [tile("women"), tile("men")] as const;
  return (
    <section className="gutter pt-14 md:pt-24">
      <ul className="grid grid-cols-2 gap-3 md:gap-6">
        {tiles.map((t, i) => (
          <Reveal key={t.label} as="li" delay={i * 0.1}>
            <Link to={`/${t.label.toLowerCase()}`} className="group relative block aspect-[3/4] md:aspect-[4/5] overflow-hidden rounded-card bg-bone">
              {t.img && <Img src={t.img.src} srcSet={t.img.srcSet} sizes="50vw" alt={t.img.alt} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-[1400ms] [transition-timing-function:var(--ease-out-expo)] group-hover:scale-[1.05]" />}
              <div className="absolute inset-0 bg-gradient-to-t from-ink/65 via-ink/0 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-4 md:p-7 text-ivory">
                <p className="eyebrow text-ivory/70 mb-1">{t.count} pieces</p>
                <h3 className="font-display text-[1.8rem] md:text-4xl leading-none flex items-end gap-2">{t.label}<ArrowUpRight size={22} className="mb-1 transition-transform duration-500 group-hover:translate-x-1 group-hover:-translate-y-1" /></h3>
                <p className="hidden md:block mt-1.5 text-sm text-ivory/80">{t.sub}</p>
              </div>
            </Link>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Gender stage: full-bleed photo banner (big label + "Shop now" pill),  */
/* then that gender's product rail — the Al Janat-style shop-by-gender    */
/* ------------------------------------------------------------------ */
export function GenderStage({ gender, products, count }: { gender: "women" | "men"; products: Product[]; count: number }) {
  const label = gender === "women" ? "Women" : "Men";
  if (gender === "women") return <WomenStage products={products} count={count} />;
  const m = media["hero-men"] ?? media[`tile-${gender}`];
  const img = m ? { src: m.src, srcSet: m.srcSet, alt: m.alt } : products[0] ? primaryImage(products[0].images, products[0].image_urls, 1400, "") : null;
  return (
    <section className="pt-14 md:pt-24">
      <Reveal>
        <Link to={`/${gender}`} className="group relative block h-[68svh] min-h-[420px] md:h-[78vh] overflow-hidden bg-bone">
          {img && <Img src={img.src} srcSet={img.srcSet} sizes="100vw" alt={img.alt} loading="lazy" decoding="async" className="drift absolute inset-0 h-full w-full object-cover object-[50%_30%]" />}
          <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/10 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-4 pb-10 md:pb-14 text-ivory text-center">
            <h2 className="font-display uppercase tracking-[0.05em] text-[3.2rem] md:text-[6rem] leading-none">{label}</h2>
            <p className="eyebrow text-ivory/80">{count} pieces</p>
            <span className="inline-flex h-11 items-center rounded-pill bg-ivory px-7 text-sm font-medium text-charcoal transition-transform duration-300 group-hover:-translate-y-0.5">Shop now</span>
          </div>
        </Link>
      </Reveal>
      {products.length > 0 && (
        <div className="gutter pt-10 md:pt-14">
          <SectionHeading title={`${label}'s unstitched`} link={`/${gender}`} linkLabel="View all" />
          <ProductRail products={products} />
          <div className="mt-6 sm:hidden"><ButtonLink to={`/${gender}`} variant="secondary" className="w-full">View all {label.toLowerCase()}</ButtonLink></div>
        </div>
      )}
    </section>
  );
}

/**
 * Women's stage: a deep navy band with the styled suits standing in a row.
 * The figures are transparent cutouts, so they sit straight on the band.
 */
function WomenStage({ products, count }: { products: Product[]; count: number }) {
  return (
    <section className="pt-14 md:pt-24">
      <Reveal>
        <Link to="/women" className="group relative grid overflow-hidden bg-navy-deep text-ivory md:grid-cols-12 md:items-end">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_70%_at_68%_45%,rgb(211_180_124/0.20),transparent_70%)]" />
          <div className="relative gutter pt-12 pb-6 md:col-span-5 md:self-center md:py-20 md:pr-0">
            <p className="eyebrow text-gold-soft mb-4 flex items-center gap-3"><span className="h-px w-6 bg-gold-soft/70" aria-hidden="true" />Women · {count} pieces</p>
            <h2 className="font-display t-display text-balance">The <em>festive</em> edit</h2>
            <p className="mt-4 max-w-md text-[15px] md:text-base text-ivory/75 text-pretty">Embroidered three-piece suits, each design in several colours. Sold unstitched; the pictures show a suggested stitched look.</p>
            <span className="mt-7 inline-flex h-12 items-center gap-2 rounded-pill bg-ivory px-7 text-sm font-medium text-charcoal transition-transform duration-300 group-hover:-translate-y-0.5">Shop women <ArrowRight size={16} /></span>
          </div>
          <picture className="relative block md:col-span-7">
            <source media="(min-width: 768px)" srcSet="/media/women-edit-wide.webp" />
            <img src="/media/women-edit-narrow.webp" alt="Models wearing stitched versions of the embroidered suits, in turquoise, ivory and magenta" loading="lazy" decoding="async" className="mx-auto h-auto w-full max-w-[560px] md:max-w-none origin-bottom transition-transform duration-[1600ms] [transition-timing-function:var(--ease-out-expo)] group-hover:scale-[1.02]" />
          </picture>
        </Link>
      </Reveal>
      {products.length > 0 && (
        <div className="gutter pt-10 md:pt-14">
          <SectionHeading eyebrow="One of each design" title="Women's" accent="unstitched" link="/women" linkLabel="View all" />
          <ProductRail products={products} />
          <div className="mt-6 sm:hidden"><ButtonLink to="/women" variant="secondary" className="w-full">View all women</ButtonLink></div>
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Collections rail                                                      */
/* ------------------------------------------------------------------ */
export function CollectionsRail({ collections }: { collections: Collection[] }) {
  if (collections.length === 0) return null;
  return (
    <section className="gutter pt-16 md:pt-28">
      <SectionHeading eyebrow="Curated" title="The" accent="collections" link="/collections" />
      <ul className="flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-[var(--page-gutter)] px-[var(--page-gutter)] scroll-px-[var(--page-gutter)] md:mx-0 md:px-0 md:scroll-px-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible *:w-[78vw] sm:*:w-[48vw] md:*:w-auto *:shrink-0 *:snap-start">
        {collections.map((c, i) => <CollectionCard key={c.id} c={c} index={i} />)}
      </ul>
      <div className="mt-6 sm:hidden"><ButtonLink to="/collections" variant="secondary" className="w-full">See all collections</ButtonLink></div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Product rail section wrapper                                          */
/* ------------------------------------------------------------------ */
export function RailSection({ eyebrow, title, accent, link, products }: { eyebrow: string; title: string; accent?: string; link?: string; products: Product[] }) {
  if (products.length === 0) return null;
  return (
    <section className="gutter pt-16 md:pt-28">
      <SectionHeading eyebrow={eyebrow} title={title} accent={accent} link={link} />
      <ProductRail products={products} />
      {link && <div className="mt-6 sm:hidden"><ButtonLink to={link} variant="secondary" className="w-full">See all</ButtonLink></div>}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Colour wall: the wash & wear family, tap a swatch to see the fabric   */
/* ------------------------------------------------------------------ */
export function ColourWall({ products }: { products: Product[] }) {
  const [active, setActive] = useState(0);
  if (products.length < 6) return null;
  const current = products[active];
  const img = current ? primaryImage(current.images, current.image_urls, 1000, current.name) : null;
  return (
    <section className="mt-16 md:mt-28 bg-charcoal text-ivory">
      <div className="gutter py-14 md:py-24 grid gap-8 md:grid-cols-12 md:gap-12 items-center">
        <div className="md:col-span-5 order-2 md:order-1">
          <Reveal>
            <p className="eyebrow text-ivory/60 mb-3">Men · Wash & Wear</p>
            <h2 className="font-display text-[2.2rem] md:text-[3.2rem] leading-[1.12] text-balance">One suit. <br className="hidden md:block" />{products.length} colours.</h2>
            <p className="mt-4 text-ivory/70 text-[15px] md:text-base max-w-md text-pretty">Crease-resistant wash & wear that's ready for the tailor. Tap a colour to see the shade.</p>
          </Reveal>
          <ul className="mt-7 grid grid-cols-7 sm:grid-cols-9 md:grid-cols-7 gap-2" aria-label="Colours">
            {products.map((p, i) => (
              <li key={p.id}>
                <button type="button" onClick={() => setActive(i)} aria-pressed={i === active} aria-label={p.color || p.name} title={p.color || p.name} className={`relative aspect-square w-full rounded-full border-2 transition-transform duration-300 active:scale-90 ${i === active ? "border-ivory scale-110" : "border-transparent hover:scale-105"}`}>
                  <span className="absolute inset-[3px] rounded-full" style={{ background: p.color_hex || "#999" }} />
                </button>
              </li>
            ))}
          </ul>
          {/* Stacked on phones so the WhatsApp button (bottom-right) never covers the CTA. */}
          <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <AnimatePresence mode="wait">
              <motion.div key={current?.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }}>
                <p className="font-display text-xl">{current?.color || current?.name}</p>
                {current && <Price product={current} className="text-ivory/80" />}
              </motion.div>
            </AnimatePresence>
            {current && (
              <Link to={`/product/${current.id}`} className="group inline-flex h-12 sm:h-11 items-center justify-center gap-2 rounded-pill bg-ivory text-charcoal px-5 text-sm font-medium w-full sm:w-auto mr-0 sm:mr-20">
                View this colour <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
              </Link>
            )}
          </div>
        </div>
        <div className="md:col-span-7 order-1 md:order-2">
          <div className="relative aspect-[4/5] md:aspect-[4/5] max-h-[70vh] overflow-hidden rounded-card bg-ink/40">
            <AnimatePresence mode="sync">
              {img && (
                <motion.img key={current.id} src={img.src} srcSet={img.srcSet} sizes="(min-width: 768px) 55vw, 100vw" alt={img.alt} className="absolute inset-0 h-full w-full object-cover" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.7, ease: EASE.outExpo }} />
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Shop by fabric: one picture tile per category that has pieces. The    */
/* fullest shelf gets the tall tile; the rest stack beside it.           */
/* ------------------------------------------------------------------ */
function ShelfTile({ category, big }: { category: Category; big: boolean }) {
  const { data } = useFetch((signal) => api.products({ category_id: category.id, limit: 1 }, signal), `fabric-tile-${category.id}`);
  const p = data?.items[0];
  const img = p ? primaryImage(p.images, p.image_urls, 1000, "") : null;
  return (
    <Link to={`/${category.gender}/${slugify(category.name)}`} className={`group relative block overflow-hidden rounded-card bg-bone ${big ? "aspect-[4/5] md:aspect-auto md:h-full md:min-h-[520px]" : "aspect-[4/5] md:aspect-[16/10]"}`}>
      {img && <img src={img.src} srcSet={img.srcSet} sizes={big ? "(min-width: 768px) 58vw, 100vw" : "(min-width: 768px) 40vw, 50vw"} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover object-top transition-transform duration-[1400ms] [transition-timing-function:var(--ease-out-expo)] group-hover:scale-[1.05]" />}
      <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/10 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-4 md:p-7 text-ivory">
        <p className="eyebrow text-ivory/75 mb-1.5">{category.gender === "men" ? "Men" : "Women"} · {category.count} {category.count === 1 ? "piece" : "pieces"}</p>
        <h3 className={`font-display leading-none flex items-end gap-2 ${big ? "text-[2.2rem] md:text-[3.4rem]" : "text-[1.5rem] md:text-[2.2rem]"}`}>{category.name}<ArrowUpRight size={big ? 26 : 20} className="mb-1 shrink-0 transition-transform duration-500 group-hover:translate-x-1 group-hover:-translate-y-1" /></h3>
      </div>
    </Link>
  );
}

export function FabricTiles() {
  const { data } = useFetch((signal) => api.categories(undefined, signal), "home-fabric-tiles");
  const cats = (data ?? []).filter((c) => (c.count ?? 0) > 0).sort((a, b) => (b.count ?? 0) - (a.count ?? 0));
  if (cats.length < 2) return null;
  return (
    <section className="gutter pt-14 md:pt-24">
      <SectionHeading eyebrow="Browse" title="Shop by" accent="fabric" />
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-12 md:gap-6">
        {cats.map((c, i) => (
          <li key={c.id} className={`reveal ${i === 0 ? "col-span-2 md:col-span-7 md:row-span-2" : "md:col-span-5"}`} style={{ "--i": i === 0 ? 0 : 1 } as CSSProperties}><ShelfTile category={c} big={i === 0} /></li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* The colour rail: every wash & wear shade as draped cloth, on two      */
/* shelves that glide in opposite directions                             */
/* ------------------------------------------------------------------ */
export function ThaanRail({ products }: { products: Product[] }) {
  if (products.length < 6) return null;
  const half = Math.ceil(products.length / 2);
  const shelves = [products.slice(0, half), products.slice(half)];
  const sample = products[0];
  const metres = sample.piece_details[0]?.meters;
  return (
    <section className="pt-14 md:pt-24">
      <div className="gutter mb-8 grid gap-5 md:mb-12 md:grid-cols-12 md:items-end">
        <Reveal className="md:col-span-7">
          <p className="eyebrow text-gold mb-3 flex items-center gap-3"><span className="h-px w-6 bg-gold/60" aria-hidden="true" />Men · Wash &amp; Wear</p>
          <h2 className="font-display t-display text-balance">One suit, <em>{products.length} colours</em></h2>
        </Reveal>
        <Reveal className="md:col-span-5 md:pb-2">
          <p className="max-w-md text-[15px] md:text-base text-muted text-pretty">Crease-resistant wash &amp; wear{metres ? `, ${metres} metres to a suit` : ""}. Pick a shade to see it closer.</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Price product={sample} size="lg" />
            <Link to="/men/wash-wear" className="group inline-flex items-center gap-1.5 text-sm font-medium underline decoration-gold/60 underline-offset-[6px]">See all {products.length} colours <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" /></Link>
          </div>
        </Reveal>
      </div>
      <div className="space-y-3 md:space-y-5">
        {shelves.map((shelf, r) => (
          <div key={r} className="thaan-row">
            <ul className={`thaan-track ${r === 1 ? "thaan-reverse" : ""}`}>
              {[...shelf, ...shelf].map((p, i) => {
                const copy = i >= shelf.length; // second pass only fills the loop on wide screens
                const img = primaryImage(p.images, p.image_urls, 400, p.name);
                return (
                  <li key={`${p.id}-${i}`} aria-hidden={copy || undefined} className={copy ? "hidden md:block" : undefined}>
                    <Link to={`/product/${p.id}`} tabIndex={copy ? -1 : undefined} className="group block w-[40vw] max-w-[180px] md:w-[200px] md:max-w-none">
                      <div className="aspect-[4/5] overflow-hidden rounded-card bg-bone">
                        {img && <img src={img.src} srcSet={img.srcSet} sizes="(min-width: 768px) 200px, 40vw" alt={copy ? "" : `${p.color || p.name} wash & wear fabric`} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.07]" />}
                      </div>
                      <p className="mt-2.5 flex items-center gap-2 text-[14px]"><span className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-charcoal/10" style={{ backgroundColor: p.color_hex }} aria-hidden="true" />{p.color || p.name}</p>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Fabric finder invitation                                              */
/* ------------------------------------------------------------------ */
export function FinderBanner() {
  return (
    <section className="gutter pt-16 md:pt-28">
      <Reveal className="grid items-center gap-6 rounded-card bg-bone px-6 py-10 md:grid-cols-12 md:px-14 md:py-14">
        <div className="md:col-span-8">
          <p className="eyebrow text-gold mb-3">Not sure what to pick?</p>
          <h2 className="font-display t-title text-balance">Find your fabric in <em>three questions</em></h2>
          <p className="mt-3 max-w-xl text-[15px] md:text-base text-muted text-pretty">Tell us who it's for, the fabric you like and your budget, and see only the pieces that fit.</p>
        </div>
        <div className="md:col-span-4 md:justify-self-end">
          <ButtonLink to="/find" size="lg" className="w-full md:w-auto">Help me choose <ArrowRight size={18} /></ButtonLink>
        </div>
      </Reveal>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* How it works                                                          */
/* ------------------------------------------------------------------ */
export function HowItWorks({ site }: { site: SiteSettings }) {
  const steps = [
    { icon: SearchIcon, title: "Browse", body: "Find pieces you like. Save them, or add a few to your bag." },
    { icon: MessageCircle, title: "WhatsApp us", body: "One tap sends your pieces to us. Ask for close-ups, colours, metres — a real person answers." },
    { icon: PackageCheck, title: "Confirm", body: site.delivery_note || "We confirm availability, price and delivery with you on WhatsApp before anything is sent." },
  ];
  return (
    <section className="gutter pt-16 md:pt-28">
      <SectionHeading eyebrow="No account, no checkout" title="How ordering" accent="works" align="center" />
      <ol className="grid gap-6 md:grid-cols-3 md:gap-8">
        {steps.map((s, i) => (
          <Reveal key={s.title} as="li" delay={i * 0.1} className="relative rounded-card border border-line p-6 md:p-8 bg-white/50">
            <span className="font-display text-5xl text-sand leading-none absolute right-5 top-4">0{i + 1}</span>
            <s.icon size={26} strokeWidth={1.3} className="text-gold mb-5" />
            <h3 className="font-display text-2xl mb-2">{s.title}</h3>
            <p className="text-sm md:text-[15px] text-muted text-pretty leading-relaxed">{s.body}</p>
          </Reveal>
        ))}
      </ol>
      <Reveal className="mt-8 flex justify-center">
        <ButtonAnchor href={whatsappUrl(site.whatsapp, generalEnquiryMessage())} target="_blank" rel="noopener noreferrer" variant="whatsapp" size="lg"><MessageCircle size={18} /> Start a chat</ButtonAnchor>
      </Reveal>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Sale strip                                                            */
/* ------------------------------------------------------------------ */
export function SaleStrip({ sale }: { sale: HomeData["sale"] }) {
  if (sale.count === 0) return null;
  return (
    <section className="gutter pt-16 md:pt-28">
      <Reveal className="rounded-card bg-navy-deep text-ivory p-6 md:p-10 grid gap-6 md:grid-cols-12 items-center">
        <div className="md:col-span-5">
          <p className="eyebrow text-gold-soft mb-2">Sale</p>
          <h2 className="font-display text-3xl md:text-4xl leading-tight">{sale.count} {sale.count === 1 ? "piece" : "pieces"} on sale</h2>
          <ButtonLink to="/sale" className="mt-5 !bg-ivory !text-charcoal hover:!bg-bone">See the sale <ArrowRight size={16} /></ButtonLink>
        </div>
        <ul className="md:col-span-7 grid grid-cols-4 gap-2 md:gap-3">
          {sale.preview.map((p) => {
            const src = primaryImage(p.images, p.image_urls, 400, p.name);
            return (
              <li key={p.id}>
                <Link to={`/product/${p.id}`} className="block aspect-[4/5] overflow-hidden rounded-card bg-bone">
                  {src ? <img src={src.src} srcSet={src.srcSet} sizes="20vw" alt={src.alt} loading="lazy" className="h-full w-full object-cover hover:scale-105 transition-transform duration-700" /> : <span className="sr-only">{p.name}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </Reveal>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Testimonials carousel                                                 */
/* ------------------------------------------------------------------ */
export function Testimonials({ items }: { items: Testimonial[] }) {
  const [ref, embla] = useEmblaCarousel({ loop: items.length > 1, align: "start" });
  if (items.length === 0) return null;
  return (
    <section className="gutter pt-16 md:pt-28">
      <SectionHeading eyebrow="From our customers" title="Kind words" />
      <div ref={ref} className="overflow-hidden -mx-[var(--page-gutter)] px-[var(--page-gutter)]">
        <ul className="flex gap-4 md:gap-6">
          {items.map((t) => (
            <li key={t.id} className="min-w-0 flex-[0_0_86%] sm:flex-[0_0_60%] md:flex-[0_0_46%] lg:flex-[0_0_32%]">
              <figure className="h-full rounded-card border border-line p-6 md:p-8 flex flex-col bg-white/50">
                <div className="flex gap-0.5 text-gold mb-4" aria-label={`${t.rating} out of 5`}>
                  {Array.from({ length: 5 }).map((_, i) => <Star key={i} size={14} className={i < t.rating ? "fill-current" : "opacity-25"} />)}
                </div>
                <blockquote className="font-display text-[1.35rem] md:text-2xl leading-snug text-pretty flex-1">“{t.quote}”</blockquote>
                <figcaption className="mt-6 flex items-center gap-3 text-sm">
                  {t.photo ? <Img src={t.photo} alt="" className="h-10 w-10 rounded-full object-cover" loading="lazy" /> : <span className="h-10 w-10 rounded-full bg-bone grid place-items-center font-display">{t.name.charAt(0)}</span>}
                  <span><span className="font-medium">{t.name}</span>{t.city && <span className="text-muted"> · {t.city}</span>}{t.source && <span className="block text-xs text-muted">via {t.source}</span>}</span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
      {items.length > 1 && (
        <div className="mt-5 flex gap-2">
          <button type="button" onClick={() => embla?.scrollPrev()} className="h-10 w-10 rounded-full border border-line grid place-items-center hover:bg-bone" aria-label="Previous"><ArrowRight size={16} className="rotate-180" /></button>
          <button type="button" onClick={() => embla?.scrollNext()} className="h-10 w-10 rounded-full border border-line grid place-items-center hover:bg-bone" aria-label="Next"><ArrowRight size={16} /></button>
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Instagram grid                                                        */
/* ------------------------------------------------------------------ */
export function InstagramGrid({ posts, handle }: { posts: InstagramPost[]; handle?: string }) {
  if (posts.length === 0) return null;
  return (
    <section className="gutter pt-16 md:pt-28">
      <SectionHeading eyebrow="Instagram" title="Follow along" link={handle} linkLabel="Open Instagram" />
      <ul className="grid grid-cols-2 sm:grid-cols-4 gap-2 md:gap-3">
        {posts.slice(0, 8).map((p, i) => (
          <Reveal key={p.id} as="li" delay={(i % 4) * 0.06}>
            <a href={p.link || handle || "#"} target="_blank" rel="noopener noreferrer" className="group relative block aspect-square overflow-hidden rounded-card bg-bone" aria-label={p.caption || "Instagram post"}>
              {p.image && <Img src={p.image} alt={p.caption} loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-[1200ms] [transition-timing-function:var(--ease-out-expo)] group-hover:scale-[1.06]" />}
              <span className="absolute inset-0 grid place-items-center bg-ink/0 group-hover:bg-ink/30 transition-colors text-ivory opacity-0 group-hover:opacity-100"><Instagram size={24} /></span>
            </a>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Store block                                                           */
/* ------------------------------------------------------------------ */
export function StoreBlock({ site }: { site: SiteSettings }) {
  const still = media["store-front"];
  const hasHours = site.hours.length > 0;
  const hasPin = site.map.lat != null && site.map.lng != null;
  const addressText = site.address.filter(Boolean).join(", ");
  return (
    <section className="gutter pt-16 md:pt-28">
      <Reveal className="grid gap-0 md:grid-cols-12 rounded-card overflow-hidden border border-line">
        <div className="md:col-span-5 aspect-[16/10] md:aspect-auto bg-bone">
          {still ? <Img src={still.src} srcSet={still.srcSet} sizes="(min-width: 768px) 40vw, 100vw" alt={still.alt} loading="lazy" className="h-full w-full object-cover" /> : <div className="h-full w-full bg-gradient-to-br from-bone to-sand" />}
        </div>
        <div className="md:col-span-7 p-6 md:p-10">
          <p className="eyebrow text-muted mb-2">Visit us in {site.city}</p>
          <h2 className="font-display text-3xl md:text-4xl leading-tight mb-5">Come and feel the fabric</h2>
          <div className="grid gap-4 sm:grid-cols-2 text-[15px]">
            {addressText && <p className="flex gap-2.5"><MapPin size={18} className="shrink-0 mt-0.5" strokeWidth={1.5} /><span>{addressText}</span></p>}
            {hasHours && (
              <div className="flex gap-2.5"><Clock size={18} className="shrink-0 mt-0.5" strokeWidth={1.5} /><ul>{site.hours.map((h, i) => <li key={i}>{h.hours ? <><span className="text-muted">{h.days}</span> {h.hours}</> : h.days}</li>)}</ul></div>
            )}
          </div>
          {!hasHours && !hasPin && <p className="text-[15px] text-muted mt-3">Message us on WhatsApp for the exact location and timings.</p>}
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink to="/store" variant="secondary">{hasPin && hasHours ? "Directions & hours" : hasPin ? "Get directions" : hasHours ? "Shop details & hours" : "Shop details"}</ButtonLink>
            <ButtonAnchor href={whatsappUrl(site.whatsapp, generalEnquiryMessage())} target="_blank" rel="noopener noreferrer" variant="whatsapp"><MessageCircle size={18} /> WhatsApp</ButtonAnchor>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
