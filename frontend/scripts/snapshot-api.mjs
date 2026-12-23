// Saves the catalog API as one JSON file so the storefront can run with no
// backend (the free static preview). The live site talks to WordPress; this
// is only for hosts that serve files and nothing else.
//
//   node scripts/snapshot-api.mjs [api-base]
//
// api-base defaults to the local Playground. Customer reviews and Instagram
// posts are left out on purpose: locally those are demo-seed placeholders and
// must never be published as if they were real.

import { writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const BASE = (process.argv[2] ?? "http://127.0.0.1:9400/wp-json/baig/v1").replace(/\/+$/, "");
const OUT = join(dirname(fileURLToPath(import.meta.url)), "..", "public", "data", "catalog.json");

async function get(path) {
  const res = await fetch(`${BASE}${path}`, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`${res.status} for ${path}`);
  return res.json();
}

// One request at a time: the Playground serves a single request at once.
const products = [];
for (let offset = 0; ; offset += 200) {
  const page = await get(`/products?limit=200&offset=${offset}`);
  products.push(...page);
  if (page.length < 200) break;
}
const categories = await get("/categories");
const home = await get("/home");
const collections = [];
for (const c of await get("/collections")) {
  const full = await get(`/collections/${encodeURIComponent(c.slug)}`);
  const { products: members = [], ...rest } = full;
  collections.push({ ...rest, product_ids: members.map((p) => p.id) });
}

const ids = (list) => list.map((p) => p.id);
const snapshot = {
  generated_at: new Date().toISOString(),
  site: home.site,
  slides: home.slides,
  categories,
  collections,
  products,
  home: {
    collections: ids(home.collections),
    featured: ids(home.featured),
    new_arrivals: ids(home.new_arrivals),
    sale_preview: ids(home.sale.preview),
  },
};

await mkdir(dirname(OUT), { recursive: true });
await writeFile(OUT, JSON.stringify(snapshot));
console.log(`[snapshot] ${products.length} products, ${categories.length} categories, ${collections.length} collections, ${home.slides.length} slides -> public/data/catalog.json`);
