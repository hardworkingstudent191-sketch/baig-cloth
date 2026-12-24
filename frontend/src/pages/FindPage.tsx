import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, Check, MessageCircle, RotateCcw } from "lucide-react";
import { api } from "../lib/api";
import { useFetch } from "../lib/useFetch";
import { useSite } from "../lib/site";
import { usePageMeta } from "../lib/usePageMeta";
import { whatsappUrl } from "../lib/whatsapp";
import { images as media } from "../generated/media";
import type { Gender } from "../lib/types";
import PageHeader from "../components/ui/PageHeader";
import Listing from "../components/product/Listing";
import Img from "../components/ui/Img";
import { ButtonAnchor } from "../components/ui/Button";

const BUDGETS = [
  { key: "low", label: "Under Rs 3,000", max: 2999 },
  { key: "mid", label: "Rs 3,000 to 5,000", min: 3000, max: 5000 },
  { key: "high", label: "Above Rs 5,000", min: 5001 },
  { key: "any", label: "No fixed budget" },
] as const;
type BudgetKey = (typeof BUDGETS)[number]["key"];

const chip = (active: boolean) =>
  `inline-flex min-h-12 items-center gap-2 rounded-pill border px-5 text-[15px] transition-colors ${active ? "bg-charcoal text-ivory border-charcoal" : "border-charcoal/30 hover:border-charcoal"}`;

/**
 * Three questions (who, fabric, budget) kept in the URL, then the matching
 * pieces. For a shopper who doesn't know fabric names it replaces scrolling
 * the whole catalog; the answers also pre-fill a WhatsApp message.
 */
export default function FindPage() {
  const site = useSite();
  const [params, setParams] = useSearchParams();
  const who = params.get("for") === "men" || params.get("for") === "women" ? (params.get("for") as Gender) : null;
  const fabric = params.get("fabric");
  const budget = BUDGETS.find((b) => b.key === params.get("budget")) ?? null;
  const step = !who ? 1 : fabric === null ? 2 : !budget ? 3 : 4;

  usePageMeta({ title: "Help me choose", description: "Answer three quick questions and see the Baig Cloth fabric that fits: who it is for, the fabric and your budget." });

  const { data: facets, loading: facetsLoading } = useFetch((signal) => api.facets({ gender: who ?? undefined }, signal), `find-facets-${who ?? "none"}`, !!who);

  function set(next: Record<string, string | null>) {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) {
      if (v === null) p.delete(k);
      else p.set(k, v);
    }
    setParams(p);
  }

  const whoLabel = who === "men" ? "men's" : "women's";
  const summary = [who ? (who === "men" ? "Men" : "Women") : null, fabric ? fabric : fabric === "" ? "Any fabric" : null, budget?.label ?? null].filter(Boolean) as string[];
  const waText = `Assalam o Alaikum! I'm looking for ${whoLabel} ${fabric || "unstitched"} fabric${budget && budget.key !== "any" ? `, budget ${budget.label.toLowerCase()}` : ""}. What do you suggest?`;

  return (
    <div className="pb-12">
      <PageHeader bg="tape" crumbs={[{ label: "Help me choose" }]} eyebrow="Three quick questions" title="Find your fabric" intro="Tell us who it's for, the fabric you like and your budget. We'll show the pieces that fit." />

      <div className="gutter">
        {/* Progress + answers so far */}
        <div className="mb-8 flex flex-wrap items-center gap-2">
          {[1, 2, 3].map((n) => (
            <span key={n} className={`grid h-8 w-8 place-items-center rounded-full text-sm ${step > n ? "bg-navy text-ivory" : step === n ? "bg-charcoal text-ivory" : "border border-line text-muted"}`}>
              {step > n ? <Check size={15} /> : n}
            </span>
          ))}
          {summary.map((s) => (
            <span key={s} className="rounded-pill bg-bone px-3 py-1.5 text-sm">{s}</span>
          ))}
          {step > 1 && (
            <button type="button" onClick={() => setParams({})} className="ml-auto inline-flex h-11 items-center gap-1.5 text-sm text-muted hover:text-charcoal">
              <RotateCcw size={15} /> Start over
            </button>
          )}
        </div>

        {step === 1 && (
          <section aria-labelledby="q1">
            <h2 id="q1" className="font-display text-2xl md:text-3xl mb-5">Who is it for?</h2>
            <ul className="grid grid-cols-2 gap-3 md:gap-6 max-w-3xl">
              {(["men", "women"] as const).map((g) => {
                const m = media[`tile-${g}`];
                return (
                  <li key={g}>
                    <button type="button" onClick={() => set({ for: g })} className="group relative block w-full aspect-[3/4] overflow-hidden rounded-card bg-bone text-left">
                      {m && <Img src={m.src} srcSet={m.srcSet} sizes="(min-width: 768px) 380px, 50vw" alt={m.alt} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]" />}
                      <span className="absolute inset-0 bg-gradient-to-t from-ink/70 to-transparent" />
                      <span className="absolute bottom-0 left-0 p-4 md:p-6 font-display text-3xl md:text-4xl text-ivory">{g === "men" ? "Men" : "Women"}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {step === 2 && (
          <section aria-labelledby="q2">
            <h2 id="q2" className="font-display text-2xl md:text-3xl mb-5">Which fabric?</h2>
            {facetsLoading && !facets ? (
              <p className="text-muted">Loading fabrics…</p>
            ) : (
              <ul className="flex flex-wrap gap-2.5">
                {(facets?.fabrics ?? []).map((f) => (
                  <li key={f.value}>
                    <button type="button" onClick={() => set({ fabric: f.value })} className={chip(false)}>
                      {f.value} <span className="text-sm opacity-60">{f.count}</span>
                    </button>
                  </li>
                ))}
                <li><button type="button" onClick={() => set({ fabric: "" })} className={chip(false)}>Not sure, show me everything</button></li>
              </ul>
            )}
            <BackLink onClick={() => set({ for: null, fabric: null, budget: null })} />
          </section>
        )}

        {step === 3 && (
          <section aria-labelledby="q3">
            <h2 id="q3" className="font-display text-2xl md:text-3xl mb-5">What's your budget per suit?</h2>
            <ul className="flex flex-wrap gap-2.5">
              {BUDGETS.map((b) => (
                <li key={b.key}><button type="button" onClick={() => set({ budget: b.key as BudgetKey })} className={chip(false)}>{b.label}</button></li>
              ))}
            </ul>
            <BackLink onClick={() => set({ fabric: null, budget: null })} />
          </section>
        )}

        {step === 4 && who && budget && (
          <section aria-labelledby="results">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <h2 id="results" className="font-display text-2xl md:text-3xl">Pieces that fit</h2>
              <ButtonAnchor href={whatsappUrl(site.whatsapp, waText)} target="_blank" rel="noopener noreferrer" variant="whatsapp">
                <MessageCircle size={18} /> Ask us to help choose
              </ButtonAnchor>
            </div>
            <Listing
              filters={{ gender: who, fabric: fabric || undefined, min_price: "min" in budget ? budget.min : undefined, max_price: "max" in budget ? budget.max : undefined, sort: "price_asc" }}
              emptyTitle="Nothing matches all three answers"
              emptyBody="Try a different budget or fabric, or message us on WhatsApp and we'll suggest something."
              emptyAction={<Link to={`/${who}`} className="underline">See all {whoLabel} fabric</Link>}
            />
            <BackLink onClick={() => set({ budget: null })} label="Change budget" />
          </section>
        )}
      </div>
    </div>
  );
}

function BackLink({ onClick, label = "Back" }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" onClick={onClick} className="mt-8 inline-flex h-11 items-center gap-1.5 text-sm text-muted hover:text-charcoal">
      <ArrowLeft size={15} /> {label}
    </button>
  );
}
