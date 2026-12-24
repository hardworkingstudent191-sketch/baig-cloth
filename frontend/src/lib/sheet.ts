import type { Category, Product, SiteSettings } from "./types";

/**
 * The owner's control panel: a Google Sheet (tabs "Products" and "Settings")
 * read as CSV. Whatever is typed there is laid over the built-in catalog when
 * the site loads, so prices, stock, photos, new pieces and shop details change
 * without a rebuild.
 *
 * The sheet is optional and never trusted to be well-formed: a missing sheet,
 * a slow network or a bad cell leaves the built-in value in place.
 */
const SHEET_ID = String(import.meta.env.VITE_SHEET_ID ?? "");
const CACHE_KEY = "bc-sheet-v1";
const CACHE_MS = 3 * 60 * 1000;
const TIMEOUT_MS = 5000;

type Row = Record<string, string>;
interface SheetData {
  products: Row[];
  settings: Row[];
}

/** RFC 4180 CSV: quoted fields, doubled quotes, commas and line breaks inside quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  if (cell !== "" || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

function toRows(csv: string): Row[] {
  const [head, ...body] = parseCsv(csv);
  if (!head) return [];
  const keys = head.map((h) => h.trim().toLowerCase());
  return body.map((cells) => Object.fromEntries(keys.map((k, i) => [k, (cells[i] ?? "").trim()])));
}

async function fetchTab(tab: string, signal: AbortSignal): Promise<Row[]> {
  const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(tab)}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`sheet ${res.status}`);
  return toRows(await res.text());
}

/** Both tabs, or null when there is no sheet or it could not be read in time. Cached for a few minutes per visit. */
export async function loadSheet(): Promise<SheetData | null> {
  if (!SHEET_ID) return null;
  try {
    const cached = JSON.parse(sessionStorage.getItem(CACHE_KEY) ?? "null") as { at: number; data: SheetData } | null;
    if (cached && Date.now() - cached.at < CACHE_MS) return cached.data;
  } catch {
    /* private mode or a corrupt entry: just fetch */
  }
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const [products, settings] = await Promise.all([fetchTab("Products", controller.signal), fetchTab("Settings", controller.signal)]);
    const data = { products, settings };
    try {
      sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data }));
    } catch {
      /* storage full or blocked */
    }
    return data;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

const yes = (v: string, fallback: boolean) => (v === "" ? fallback : /^(y|yes|true|1)$/i.test(v));
const money = (v: string) => {
  const n = Number(v.replace(/[^\d.]/g, ""));
  return v !== "" && Number.isFinite(n) && n > 0 ? n.toFixed(2) : null;
};
const isLink = (v: string) => /^https:\/\/\S+$/i.test(v);

/** A stable id for a sheet-only product, so its link survives rows being sorted or moved. */
function idFromSku(sku: string): number {
  let h = 0;
  for (const ch of sku.toLowerCase()) h = (h * 31 + ch.charCodeAt(0)) % 9000000;
  return 1000000 + h;
}

/** Lays the Products tab over the catalog: edits by SKU, hides, and adds rows with a new SKU. */
export function applyProducts(products: Product[], categories: Category[], rows: Row[]): Product[] {
  if (rows.length === 0) return products;
  const bySku = new Map(products.map((p) => [p.sku.toLowerCase(), p]));
  const findCategory = (r: Row) => categories.find((c) => c.name.toLowerCase() === r["category"]?.toLowerCase() && (!r["for"] || c.gender === r["for"].toLowerCase()));
  const hidden = new Set<number>();
  const added: Product[] = [];

  rows.forEach((r) => {
    const sku = r["sku"];
    if (!sku) return;
    const show = yes(r["show on site"] ?? "", true);
    const price = money(r["price"] ?? "");
    const sale = money(r["sale price"] ?? "");
    const category = findCategory(r);
    const existing = bySku.get(sku.toLowerCase());

    if (!existing) {
      // A new piece needs the basics; a half-filled row is ignored until it has them.
      if (!show || !r["name"] || !price || !category) return;
      const photo = isLink(r["photo link"] ?? "") ? r["photo link"] : "";
      added.push({
        id: idFromSku(sku),
        name: r["name"],
        category_id: category.id,
        description: r["description"] ?? "",
        price,
        sale_price: sale && Number(sale) < Number(price) ? sale : null,
        on_sale: !!sale && Number(sale) < Number(price),
        sale_ends_at: null,
        in_stock: yes(r["in stock"] ?? "", true),
        image_urls: photo ? [photo] : [],
        featured: yes(r["featured"] ?? "", false),
        created_at: new Date().toISOString(),
        sku,
        fabric: category.name,
        pieces: null,
        piece_details: [],
        color: r["colour"] ?? "",
        color_hex: "",
        design_group: "",
        variants: [],
        care: "",
        details: [],
        is_new: true,
        collections: [],
        images: photo ? [{ url: photo }] : [],
      });
      return;
    }

    if (!show) {
      hidden.add(existing.id);
      return;
    }
    if (r["name"]) existing.name = r["name"];
    if (price) existing.price = price;
    const onSale = !!sale && Number(sale) < Number(existing.price);
    existing.on_sale = onSale;
    existing.sale_price = onSale ? sale : null;
    existing.in_stock = yes(r["in stock"] ?? "", existing.in_stock);
    existing.featured = yes(r["featured"] ?? "", existing.featured);
    if (r["colour"]) existing.color = r["colour"];
    if (r["description"]) existing.description = r["description"];
    if (category) existing.category_id = category.id;
    if (isLink(r["photo link"] ?? "")) {
      existing.image_urls = [r["photo link"]];
      existing.images = [{ url: r["photo link"] }];
    }
  });

  const kept = [...added, ...products.filter((p) => !hidden.has(p.id))];
  const stock = new Map(kept.map((p) => [p.id, p.in_stock]));
  for (const p of kept) p.variants = p.variants.filter((v) => stock.has(v.id)).map((v) => ({ ...v, in_stock: stock.get(v.id)! }));
  return kept;
}

/** Lays the Settings tab over the shop details. An empty cell keeps the built-in value, except the announcement, which it hides. */
export function applySettings(site: SiteSettings, rows: Row[]): SiteSettings {
  if (rows.length === 0) return site;
  const get = (name: string) => rows.find((r) => r["setting"]?.toLowerCase() === name)?.["value"] ?? null;
  const next: SiteSettings = { ...site, map: { ...site.map }, social: { ...(Array.isArray(site.social) ? {} : site.social) } };

  const announcement = get("announcement");
  if (announcement !== null) next.announcement = announcement ? { text: announcement, url: site.announcement?.url ?? "/policies" } : null;
  const whatsapp = (get("whatsapp number") ?? "").replace(/\D/g, "");
  if (whatsapp.length >= 10) next.whatsapp = whatsapp;
  const text = (key: string, apply: (v: string) => void) => {
    const v = get(key);
    if (v) apply(v);
  };
  text("phone shown", (v) => (next.phone_display = v));
  text("address", (v) => (next.address = v.split(/\s*;\s*/).filter(Boolean)));
  text("city", (v) => (next.city = v));
  text("opening hours", (v) => (next.hours = v.split(/\s*;\s*/).filter(Boolean).map((line) => ({ days: line, hours: "" }))));
  text("map link", (v) => isLink(v) && (next.map.url = v));
  text("delivery note", (v) => (next.delivery_note = v));
  text("about us", (v) => (next.about_story = v));
  for (const network of ["instagram", "facebook", "tiktok"] as const) text(network, (v) => isLink(v) && (next.social[network] = v));
  return next;
}
