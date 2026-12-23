import { useEffect, useRef, useState } from "react";
import { type ApiError, api, toApiError } from "./api";
import type { Product, ProductFilters } from "./types";

export interface FetchState<T> {
  data: T | null;
  loading: boolean;
  error: ApiError | null;
  /** True when the error was a definite 404 (not a network failure). */
  notFound: boolean;
  reload: () => void;
}

export interface FetchOptions {
  /** Keep showing the last payload while a new key loads (lists whose key changes as items are removed). */
  keepPrevious?: boolean;
  /**
   * Reuse a recent result for the same key across mounts, so Back renders instantly.
   * Opt-in because the cache is shared by key: only use it with a key no other fetcher uses.
   */
  cache?: boolean;
}

/** In-memory only: a full page load always fetches fresh, and the TTL bounds how stale a price can be. */
const CACHE_TTL = 5 * 60_000;
const fetchCache = new Map<string, { data: unknown; at: number }>();

function freshEntry<E extends { at: number }>(entry: E | undefined): E | undefined {
  return entry && Date.now() - entry.at < CACHE_TTL ? entry : undefined;
}

/**
 * Fetch-on-mount with cancellation: when `key` changes (or the component
 * unmounts) the in-flight request is aborted, so a slow response for the
 * previous key can never overwrite the current one. Results are stored with
 * the key they belong to, so a payload is never returned under a different key.
 */
export function useFetch<T>(fetcher: (signal: AbortSignal) => Promise<T>, key: string, enabled = true, opts: FetchOptions = {}): FetchState<T> {
  const [state, setState] = useState<{ key: string | null; data: T | null; error: ApiError | null }>({ key: null, data: null, error: null });
  const [loading, setLoading] = useState(enabled);
  const [tick, setTick] = useState(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const { keepPrevious = false, cache = false } = opts;

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    const hit = cache ? freshEntry(fetchCache.get(key)) : undefined;
    if (hit) {
      setState({ key, data: hit.data as T, error: null });
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    fetcherRef
      .current(controller.signal)
      .then((d) => {
        if (controller.signal.aborted) return;
        if (cache) fetchCache.set(key, { data: d, at: Date.now() });
        setState({ key, data: d, error: null });
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setState((s) => ({ key, data: s.key === key || keepPrevious ? s.data : null, error: toApiError(err) }));
        setLoading(false);
      });
    return () => controller.abort();
    // `key` stands in for the fetcher's inputs; the fetcher closure itself is fresh every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled, tick]);

  // Derived during render, so the first render under a new key already hides the old key's payload.
  const settled = state.key === key;
  const hit = !settled && enabled && cache ? freshEntry(fetchCache.get(key)) : undefined;
  const data = settled ? state.data : hit ? (hit.data as T) : keepPrevious ? state.data : null;
  const error = settled ? state.error : null;

  return {
    data,
    loading: enabled && !hit && (loading || !settled),
    error,
    notFound: error?.status === 404,
    reload: () => {
      fetchCache.delete(key);
      setState((s) => ({ ...s, error: null }));
      setTick((t) => t + 1);
    },
  };
}

export const PAGE_SIZE = 24;

export interface PagedProducts {
  products: Product[];
  total: number | null;
  loading: boolean;
  loadingMore: boolean;
  /** First page failed; nothing to show. */
  error: ApiError | null;
  /** "Load more" failed; the products already loaded stay and `loadMore` retries the same offset. */
  loadMoreError: ApiError | null;
  hasMore: boolean;
  loadMore: () => void;
  reload: () => void;
}

interface ProductsPage {
  products: Product[];
  total: number | null;
  hasMore: boolean;
}

const EMPTY_PAGE: ProductsPage = { products: [], total: null, hasMore: false };
/** Keyed by the filters, including pages added with "load more", so Back restores the full list and scroll position. */
const productsCache = new Map<string, ProductsPage & { at: number }>();

/** Paginated product listing with "load more"; superseded responses are dropped. */
export function useProducts(filters: ProductFilters, enabled = true): PagedProducts {
  const key = JSON.stringify(filters);
  const [state, setState] = useState<ProductsPage & { key: string | null; error: ApiError | null }>(() => {
    const cached = enabled ? freshEntry(productsCache.get(key)) : undefined;
    return cached ? { key, products: cached.products, total: cached.total, hasMore: cached.hasMore, error: null } : { key: null, ...EMPTY_PAGE, error: null };
  });
  const [loading, setLoading] = useState(enabled && state.key !== key);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<ApiError | null>(null);
  const [tick, setTick] = useState(0);
  const generation = useRef(0);

  useEffect(() => {
    const gen = ++generation.current;
    setLoadingMore(false);
    setLoadMoreError(null);
    if (!enabled) {
      setLoading(false);
      return;
    }
    // No background refetch on a hit: replacing the list with page one would drop the
    // "load more" pages and collapse the page under a restored scroll position.
    const cached = freshEntry(productsCache.get(key));
    if (cached) {
      setState({ key, products: cached.products, total: cached.total, hasMore: cached.hasMore, error: null });
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    api
      .products({ ...filters, limit: PAGE_SIZE, offset: 0 }, controller.signal)
      .then((r) => {
        if (gen !== generation.current) return;
        const page: ProductsPage = {
          products: r.items,
          total: r.total,
          hasMore: r.total !== null ? r.items.length < r.total : r.items.length === PAGE_SIZE,
        };
        productsCache.set(key, { ...page, at: Date.now() });
        setState({ key, ...page, error: null });
        setLoading(false);
      })
      .catch((err) => {
        if (gen !== generation.current || controller.signal.aborted) return;
        setState({ key, ...EMPTY_PAGE, error: toApiError(err) });
        setLoading(false);
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled, tick]);

  // Derived during render, so a filter change never shows the previous filter's products.
  const settled = state.key === key;
  const hit = enabled && !settled ? freshEntry(productsCache.get(key)) : undefined;
  const view: ProductsPage = !enabled ? EMPTY_PAGE : settled ? state : hit ?? EMPTY_PAGE;

  function loadMore() {
    const gen = generation.current;
    const loaded = view.products;
    setLoadingMore(true);
    setLoadMoreError(null);
    api
      .products({ ...filters, limit: PAGE_SIZE, offset: loaded.length })
      .then((r) => {
        if (gen !== generation.current) return;
        const products = [...loaded, ...r.items];
        const page: ProductsPage = {
          products,
          total: r.total ?? view.total,
          hasMore: r.total !== null ? products.length < r.total : r.items.length === PAGE_SIZE,
        };
        productsCache.set(key, { ...page, at: Date.now() });
        setState({ key, ...page, error: null });
      })
      .catch((err) => {
        if (gen === generation.current) setLoadMoreError(toApiError(err));
      })
      .finally(() => {
        if (gen === generation.current) setLoadingMore(false);
      });
  }

  return {
    products: view.products,
    total: view.total,
    loading: enabled && !hit && (loading || !settled),
    loadingMore,
    error: enabled && settled ? state.error : null,
    loadMoreError,
    hasMore: view.hasMore,
    loadMore,
    reload: () => {
      productsCache.delete(key);
      setTick((t) => t + 1);
    },
  };
}
