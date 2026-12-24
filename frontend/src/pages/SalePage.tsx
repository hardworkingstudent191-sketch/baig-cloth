import { useSearchParams } from "react-router-dom";
import { usePageMeta } from "../lib/usePageMeta";
import PageHeader from "../components/ui/PageHeader";
import Listing, { SortSelect, parseSort } from "../components/product/Listing";
import { ButtonLink } from "../components/ui/Button";

export default function SalePage() {
  const [params, setParams] = useSearchParams();
  const sort = parseSort(params.get("sort"));
  usePageMeta({ title: "Sale", description: "Unstitched fabric at reduced prices at Baig Cloth, ordered over WhatsApp." });
  return (
    <div className="pb-8">
      <PageHeader bg="sweep" crumbs={[{ label: "Sale" }]} eyebrow="Reduced prices" title="Sale" intro="The price you see on a piece is always the current one." />
      <div className="gutter">
        <Listing
          filters={{ on_sale: true, sort }}
          emptyTitle="Nothing on sale right now"
          emptyBody="Message us on WhatsApp to ask about current prices, or browse the full range."
          emptyAction={<ButtonLink to="/new" variant="secondary">See what's new</ButtonLink>}
          toolbar={(total) => (
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted">{total === null ? "" : `${total} ${total === 1 ? "piece" : "pieces"} on sale`}</p>
              <SortSelect value={sort} onChange={(s) => setParams(s === "newest" ? {} : { sort: s }, { replace: true })} />
            </div>
          )}
        />
      </div>
    </div>
  );
}
