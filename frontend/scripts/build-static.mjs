// Builds the backend-free preview for a files-only host (GitHub Pages).
//
//   node scripts/build-static.mjs [site-url] [google-sheet-id]
//
// Both default to preview.config.json. The sheet is the owner's control panel
// (src/lib/sheet.ts); leave it empty to ship the built-in catalog only.
//
// Needs public/data/catalog.json (node scripts/snapshot-api.mjs). After the
// normal build it adds the two files GitHub Pages needs: 404.html, so deep
// links such as /product/52 load the app instead of a 404 page, and
// .nojekyll, so nothing is filtered out of the upload.

import { execSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
// Defaults live in preview.config.json so the usual rebuild needs no arguments.
const config = JSON.parse(readFileSync(join(root, "preview.config.json"), "utf8"));
const siteUrl = (process.argv[2] ?? config.siteUrl ?? "").replace(/\/+$/, "");
const sheetId = process.argv[3] ?? config.sheetId ?? "";
if (!/^https:\/\//.test(siteUrl)) {
  console.error("Usage: node scripts/build-static.mjs https://<account>.github.io");
  process.exit(1);
}
if (!existsSync(join(root, "public", "data", "catalog.json"))) {
  console.error("public/data/catalog.json is missing. Run: node scripts/snapshot-api.mjs");
  process.exit(1);
}

execSync("npm run build", { cwd: root, stdio: "inherit", env: { ...process.env, VITE_STATIC_DATA: "1", VITE_SITE_URL: siteUrl, VITE_SHEET_ID: sheetId } });
copyFileSync(join(root, "dist", "index.html"), join(root, "dist", "404.html"));

// 404.html makes deep links work in a browser, but the server still answers
// "404", and WhatsApp and other link-preview bots give up on that. Writing a
// copy of the page at every known address makes those links answer "200".
const catalog = JSON.parse(readFileSync(join(root, "public", "data", "catalog.json"), "utf8"));
const slug = (s) => s.toLowerCase().replace(/&/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const routes = [
  ...["women", "men", "sale", "new", "collections", "lookbook", "about", "store", "policies", "size-guide", "fabric-care", "find", "saved", "bag", "search"],
  ...catalog.categories.map((c) => `${c.gender}/${slug(c.name)}`),
  ...catalog.collections.map((c) => `collections/${c.slug}`),
  ...catalog.products.map((p) => `product/${p.id}`),
];
for (const route of routes) {
  mkdirSync(join(root, "dist", route), { recursive: true });
  copyFileSync(join(root, "dist", "index.html"), join(root, "dist", route, "index.html"));
}
console.log(`[static] ${routes.length} addresses written as real pages`);
writeFileSync(join(root, "dist", ".nojekyll"), "");
console.log(`[static] dist/ is ready for ${siteUrl}`);
