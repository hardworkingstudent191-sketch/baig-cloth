import type { Category, Collection, Facets, Gender, HomeData, InstagramPost, Product, ProductFilters, SiteSettings, Slide, Testimonial } from "./types";
import { ApiError, type ListResult } from "./api";
import { applyProducts, applySettings, loadSheet } from "./sheet";

/**
 * The catalog API answered from one JSON file (public/data/catalog.json,
 * written by scripts/snapshot-api.mjs) instead of WordPress. Used only when
 * the site is built with VITE_STATIC_DATA=1, for hosts that serve files and
 * nothing else. Filtering mirrors the plugin's /products rules closely enough
 * for browsing; the plugin stays the reference.
 */
interface Snapshot {
  site: SiteSettings;
  slides: Slide[];
  categories: Category[];
  collections: (Collection & { product_ids: number[] })[];
  products: Product[];
  home: { collections: number[]; featured: number[]; new_arrivals: number[]; sale_preview: number[] };
}

let loading: Promise<Snapshot> | null = null;

/** The owner's sheet laid over the built-in catalog; everything derived from the products is recounted. */
function withSheet(db: Snapshot, sheet: Awaited<ReturnType<typeof loadSheet>>): Snapshot {
  if (!sheet) return db;
  const products = applyProducts(db.products, db.categories, sheet.products);
  const ids = new Set(products.map((p) => p.id));
  const first = (list: Product[], n: number) => list.slice(0, n).map((p) => p.id);
  return {
    ...db,
    site: applySettings(db.site, sheet.settings),
    products,
    categories: db.categories.map((c) => ({ ...c, count: products.filter((p) => p.category_id === c.id).length })),
    collections: db.collections.map((c) => {
      const product_ids = c.product_ids.filter((id) => ids.has(id));
      return { ...c, product_ids, count: product_ids.length };
    }),
    home: {
      collections: db.home.collections,
      featured: first(products.filter((p) => p.featured), 8),
      new_arrivals: first(products, 8),
      sale_preview: first(products.filter((p) => p.on_sale), 4),
    },
  };
}

function load(): Promise<Snapshot> {
  loading ??= Promise.all([
    fetch("/data/catalog.json", { headers: { Accept: "application/json" } }).then((res) => {
      if (!res.ok) throw new ApiError(res.status, "We couldn't load this just now. Please try again.");
      return res.json() as Promise<Snapshot>;
    }),
    loadSheet(),
  ])
    .then(([db, sheet]) => withSheet(db, sheet))
    .catch((err) => {
      loading = null; // let a retry fetch again
      throw err instanceof ApiError ? err : new ApiError(0, "Couldn't reach the shop. Check your connection and try again.");
    });
  return loading;
}

const price = (p: Product) => Number(p.on_sale && p.sale_price ? p.sale_price : p.price);
const fold = (s: string) => s.toLowerCase().replace(/&/g, " and ");

function filterProducts(db: Snapshot, f: ProductFilters): Product[] {
  const catById = new Map(db.categories.map((c) => [c.id, c]));
  const terms = f.search?.trim() ? fold(f.search).split(/\s+/).filter(Boolean) : [];
  const idOrder = f.ids ? new Map(f.ids.map((id, i) => [id, i])) : null;

  let items = db.products.filter((p) => {
    const cat = catById.get(p.category_id);
    if (idOrder && !idOrder.has(p.id)) return false;
    if (f.gender && cat?.gender !== f.gender) return false;
    if (f.category_id !== undefined && p.category_id !== f.category_id) return false;
    if (f.on_sale !== undefined && p.on_sale !== f.on_sale) return false;
    if (f.featured !== undefined && p.featured !== f.featured) return false;
    if (f.is_new !== undefined && p.is_new !== f.is_new) return false;
    if (f.fabric && p.fabric.toLowerCase() !== f.fabric.toLowerCase()) return false;
    if (f.color && p.color.toLowerCase() !== f.color.toLowerCase()) return false;
    if (f.collection && !p.collections.includes(f.collection)) return false;
    if (f.min_price !== undefined && price(p) < f.min_price) return false;
    if (f.max_price !== undefined && price(p) > f.max_price) return false;
    if (terms.length) {
      const hay = fold(`${p.name} ${p.fabric} ${p.color} ${cat?.name ?? ""}`);
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    return true;
  });

  if (idOrder && !f.sort) items.sort((a, b) => idOrder.get(a.id)! - idOrder.get(b.id)!);
  else if (f.sort === "price_asc") items = [...items].sort((a, b) => price(a) - price(b));
  else if (f.sort === "price_desc") items = [...items].sort((a, b) => price(b) - price(a));
  else if (f.sort === "name") items = [...items].sort((a, b) => a.name.localeCompare(b.name));
  // "newest" is the order the snapshot was saved in.
  return items;
}

const byIds = (db: Snapshot, ids: number[]) => {
  const map = new Map(db.products.map((p) => [p.id, p]));
  return ids.map((id) => map.get(id)).filter((p): p is Product => !!p);
};
const stripMembers = ({ product_ids: _ids, ...c }: Snapshot["collections"][number]): Collection => c;

export const staticApi = {
  async products(filters: ProductFilters = {}): Promise<ListResult<Product>> {
    const all = filterProducts(await load(), filters);
    const offset = filters.offset ?? 0;
    return { items: all.slice(offset, offset + (filters.limit ?? 100)), total: all.length };
  },
  async product(id: number): Promise<Product> {
    const found = (await load()).products.find((p) => p.id === id);
    if (!found) throw new ApiError(404, "We couldn't load this just now. Please try again.");
    return found;
  },
  async productsByIds(ids: number[]): Promise<Product[]> {
    return ids.length ? byIds(await load(), ids) : [];
  },
  async categories(gender?: Gender): Promise<Category[]> {
    const { categories } = await load();
    return gender ? categories.filter((c) => c.gender === gender) : categories;
  },
  async facets(params: { gender?: Gender; category_id?: number } = {}): Promise<Facets> {
    const db = await load();
    const items = filterProducts(db, params);
    const count = <K extends string>(keys: K[]) => keys.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<K, number>());
    const fabrics = [...count(items.map((p) => p.fabric).filter(Boolean))].map(([value, n]) => ({ value, count: n })).sort((a, b) => b.count - a.count);
    const hexByColor = new Map(items.filter((p) => p.color).map((p) => [p.color, p.color_hex]));
    const colors = [...count(items.map((p) => p.color).filter(Boolean))].map(([name, n]) => ({ name, hex: hexByColor.get(name) ?? "", count: n })).sort((a, b) => a.name.localeCompare(b.name));
    const slugCounts = count(items.flatMap((p) => p.collections));
    const collections = db.collections.filter((c) => slugCounts.has(c.slug)).map((c) => ({ slug: c.slug, name: c.name, count: slugCounts.get(c.slug)! }));
    const prices = items.map(price);
    return { fabrics, colors, collections, price: { min: prices.length ? Math.min(...prices) : 0, max: prices.length ? Math.max(...prices) : 0 } };
  },
  async home(): Promise<HomeData> {
    const db = await load();
    const genderOf = new Map(db.categories.map((c) => [c.id, c.gender]));
    const tally = (g: Gender) => db.products.filter((p) => genderOf.get(p.category_id) === g).length;
    return {
      site: db.site,
      slides: db.slides,
      collections: db.collections.filter((c) => db.home.collections.includes(c.id)).map(stripMembers),
      featured: byIds(db, db.home.featured),
      new_arrivals: byIds(db, db.home.new_arrivals),
      sale: { count: db.products.filter((p) => p.on_sale).length, preview: byIds(db, db.home.sale_preview) },
      counts: { women: tally("women"), men: tally("men") },
      testimonials: [],
      instagram: [],
    };
  },
  async site(): Promise<SiteSettings> {
    return (await load()).site;
  },
  async slides(): Promise<Slide[]> {
    return (await load()).slides;
  },
  async collections(): Promise<Collection[]> {
    return (await load()).collections.map(stripMembers);
  },
  async collection(slug: string): Promise<Collection & { products: Product[] }> {
    const db = await load();
    const found = db.collections.find((c) => c.slug === slug);
    if (!found) throw new ApiError(404, "We couldn't load this just now. Please try again.");
    return { ...stripMembers(found), products: byIds(db, found.product_ids) };
  },
  async testimonials(): Promise<Testimonial[]> {
    return [];
  },
  async instagram(): Promise<InstagramPost[]> {
    return [];
  },
};
