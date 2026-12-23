// Builds the backend-free preview for a files-only host (GitHub Pages).
//
//   node scripts/build-static.mjs https://<account>.github.io
//
// Needs public/data/catalog.json (node scripts/snapshot-api.mjs). After the
// normal build it adds the two files GitHub Pages needs: 404.html, so deep
// links such as /product/52 load the app instead of a 404 page, and
// .nojekyll, so nothing is filtered out of the upload.

import { execSync } from "node:child_process";
import { copyFileSync, existsSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const siteUrl = (process.argv[2] ?? "").replace(/\/+$/, "");
if (!/^https:\/\//.test(siteUrl)) {
  console.error("Usage: node scripts/build-static.mjs https://<account>.github.io");
  process.exit(1);
}
if (!existsSync(join(root, "public", "data", "catalog.json"))) {
  console.error("public/data/catalog.json is missing. Run: node scripts/snapshot-api.mjs");
  process.exit(1);
}

execSync("npm run build", { cwd: root, stdio: "inherit", env: { ...process.env, VITE_STATIC_DATA: "1", VITE_SITE_URL: siteUrl } });
copyFileSync(join(root, "dist", "index.html"), join(root, "dist", "404.html"));
writeFileSync(join(root, "dist", ".nojekyll"), "");
console.log(`[static] dist/ is ready for ${siteUrl}`);
