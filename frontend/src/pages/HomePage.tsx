import { api } from "../lib/api";
import type { Product } from "../lib/types";
import { useFetch } from "../lib/useFetch";
import { usePageMeta } from "../lib/usePageMeta";
import { useJsonLd } from "../lib/useJsonLd";
import Hero from "../components/home/Hero";
import { Marquee, GenderStage, FinderBanner, FactStrip, FilmBand, LookMosaic, HomeFaq, FabricTiles, ThaanRail, KineticLine, CollectionsRail, RailSection, HowItWorks, SaleStrip, Testimonials, InstagramGrid, StoreBlock } from "../components/home/Sections";
import { Skeleton } from "../components/ui/Skeleton";
import ErrorState from "../components/ui/ErrorState";

/**
 * The homepage needs four requests: /home, the wash & wear family for the
 * colour wall, and the men's and women's rails. The hero never waits for
 * them; the sections below mount once all four have settled, so nothing is
 * inserted above content the visitor is already reading.
 */
export default function HomePage() {
  const { data, loading, error, reload } = useFetch((signal) => api.home(signal), "home");
  const { data: washWear, loading: washWearLoading } = useFetch((signal) => api.products({ fabric: "Wash & Wear", limit: 60, sort: "name" }, signal), "wash-wear");
  const { data: womenRail, loading: womenLoading } = useFetch((signal) => api.products({ gender: "women", limit: 60 }, signal), "home-women-designs");

  usePageMeta({
    title: "",
    description: "Hand-picked lawn, wash & wear and embroidered unstitched fabric for men and women in Faisalabad. Browse the collection and order over WhatsApp.",
  });
  useJsonLd(
    data
      ? {
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "Baig Cloth",
          url: window.location.origin,
          logo: `${window.location.origin}/icon-512.png`,
          sameAs: Object.values(data.site.social),
          contactPoint: { "@type": "ContactPoint", telephone: `+${data.site.whatsapp}`, contactType: "sales", areaServed: "PK", availableLanguage: ["en", "ur"] },
        }
      : null,
  );

  if (error && !data) {
    return (
      <div>
        <Hero slides={[]} />
        <div className="gutter py-16"><ErrorState message={error.message} onRetry={reload} /></div>
      </div>
    );
  }

  // One piece per design (colours live on the product page), so the rail shows range instead of eight shades of one suit.
  const onePerDesign = (items: Product[]) => {
    const seen = new Set<string>();
    return items.filter((p) => {
      if (!p.design_group) return true;
      if (seen.has(p.design_group)) return false;
      seen.add(p.design_group);
      return true;
    });
  };
  const womenShown = onePerDesign(womenRail?.items ?? []).slice(0, 8);
  const shownIds = new Set(womenShown.map((p) => p.id));
  const fresh = onePerDesign(data?.new_arrivals ?? []).filter((p) => !shownIds.has(p.id));

  const railIsNew = fresh.length > 0 && fresh.every((p) => p.is_new);

  return (
    <div>
      <Hero slides={data?.slides ?? []} loading={!data} />
      <Marquee items={["Wash & Wear", "Embroidered suits", "Lawn", "Festive edit", "Order on WhatsApp", "Unstitched fabric", "Faisalabad"]} />

      {loading || !data || washWearLoading || womenLoading ? (
        <div className="pt-14 md:pt-24" aria-busy="true">
          <Skeleton className="h-[68svh] min-h-[420px] md:h-[78vh] rounded-none" />
          <div className="gutter pt-10 md:pt-14" aria-hidden="true">
            <Skeleton className="h-8 w-48 mb-6 md:mb-10" />
            <div className="flex gap-3 overflow-hidden md:grid md:grid-cols-4 md:gap-6">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="w-[68vw] sm:w-[44vw] md:w-auto shrink-0">
                  <Skeleton className="aspect-[4/5] w-full" />
                  <Skeleton className="h-3.5 w-3/4 mt-3" />
                  <Skeleton className="h-3.5 w-1/3 mt-2" />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <>
          <FactStrip
            facts={[
              { value: String(data.counts.men + data.counts.women), label: "unstitched pieces in the shop" },
              { value: String(washWear?.items.length ?? 0), label: "colours of men's wash & wear" },
              { value: String(new Set((womenRail?.items ?? []).map((p) => p.design_group).filter(Boolean)).size), label: "embroidered designs for women" },
              { value: "1", label: "tap to order on WhatsApp" },
            ]}
          />
          <FabricTiles />
          <GenderStage gender="men" products={[]} count={data.counts.men} />
          <ThaanRail products={washWear?.items ?? []} />
          <GenderStage gender="women" products={womenShown} count={data.counts.women} />
          <FinderBanner />
          <KineticLine text="Cloth, cut to your measure · Wash & wear · Embroidered · Lawn · Cloth, cut to your measure" />
          <RailSection eyebrow={railIsNew ? "Just arrived" : "Latest"} title={railIsNew ? "New" : "Latest"} accent={railIsNew ? "in" : "pieces"} link="/new" products={fresh.length >= 4 ? fresh : []} />
          <CollectionsRail collections={data.collections} />
          <RailSection eyebrow="Our picks" title="Featured" accent="pieces" products={data.featured} bg="sweep" />
          <FilmBand site={data.site} />
          <SaleStrip sale={data.sale} />
          <HowItWorks site={data.site} />
          <Testimonials items={data.testimonials} />
          <InstagramGrid posts={data.instagram} handle={data.site.social.instagram} />
          <LookMosaic />
          <HomeFaq />
          <StoreBlock site={data.site} />
        </>
      )}
    </div>
  );
}
