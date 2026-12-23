import { useEffect, useMemo, useState } from "react";
import { useShop } from "../lib/store";
import { api } from "../lib/api";
import { useFetch } from "../lib/useFetch";
import { usePageMeta } from "../lib/usePageMeta";
import PageHeader from "../components/ui/PageHeader";
import ProductGrid from "../components/product/ProductGrid";
import { ProductGridSkeleton } from "../components/ui/Skeleton";
import ErrorState, { EmptyState } from "../components/ui/ErrorState";
import { ButtonLink } from "../components/ui/Button";

export default function SavedPage() {
  const wishlist = useShop((s) => s.wishlist);
  const prune = useShop((s) => s.pruneMissing);
  const ids = useMemo(() => [...wishlist].reverse(), [wishlist]);
  // Refetch only when an id appears that has not been requested; removals just filter the loaded list.
  const [fetchIds, setFetchIds] = useState(ids);
  if (ids.some((id) => !fetchIds.includes(id))) setFetchIds(ids);
  const { data: result, loading, error, reload } = useFetch((signal) => api.productsByIds(fetchIds, signal).then((items) => ({ requested: fetchIds, items })), fetchIds.join(","), fetchIds.length > 0);
  const data = result ? result.items : null;
  const visible = useMemo(() => (data ? data.filter((p) => wishlist.includes(p.id)) : null), [data, wishlist]);
  usePageMeta({ title: "Saved", description: "Pieces you've saved at Baig Cloth, kept on this device.", noindex: true });

  useEffect(() => {
    if (!result || loading) return;
    const have = new Set(result.items.map((p) => p.id));
    const missing = result.requested.filter((id) => !have.has(id));
    if (missing.length) prune(missing);
  }, [result, loading, prune]);

  return (
    <div className="pb-8">
      <PageHeader crumbs={[{ label: "Saved" }]} eyebrow="On this device" title="Saved pieces" intro="Tap the heart on any piece to keep it here. Nothing is sent anywhere — it's just for you." />
      <div className="gutter">
        {ids.length === 0 ? (
          <EmptyState title="Nothing saved yet" body="Browse the collection and tap the heart on pieces you like." action={<ButtonLink to="/women" variant="secondary">Start browsing</ButtonLink>} />
        ) : loading && !data ? (
          <ProductGridSkeleton count={Math.min(8, ids.length)} />
        ) : error ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : visible && visible.length > 0 ? (
          <ProductGrid products={visible} />
        ) : (
          <EmptyState title="Those pieces are gone" body="Everything you'd saved has since left the catalog." />
        )}
      </div>
    </div>
  );
}
