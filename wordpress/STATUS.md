# WordPress backend — status (updated 2026-12-23)

## Where things stand (2026-12-23)

- **Free preview is live:** https://hardworkingstudent191-sketch.github.io
  (repo `hardworkingstudent191-sketch.github.io`, GitHub Pages, `noindex`).
  It runs with no backend: the catalogue is a JSON snapshot. The owner cannot
  edit it; that needs the Hostinger launch below.
- **Catalogue:** 78 products. 27 men's wash & wear, 19 women's shop photos,
  32 women's styled suits (SKUs BC-W001..032, AI-styled preview images, all
  filed under Embroidered, Rs 6,000-7,000 with Rs 500-1,000 off).
- **Waiting on the owner:** Hostinger access (logged in under a Chrome profile
  the Claude extension cannot see), the domain, real address / hours / social
  links, real fabric type and metres for the 32 suits, own photos for banners.

### Owner's control panel (Google Sheet, live since 2026-12-25)

The owner has no hosting account, so the free GitHub Pages site is the live
site and a Google Sheet is the admin: "Baig Cloth — Website Control Panel",
id `1C_D3PLCo8UnVkMbUk_XX_iSBAcofzVpWesufNqwyIVU` (shared: anyone with the link
can view). Tabs `Products` (one row per SKU: price, sale price, stock, show,
featured, colour, photo link, description; a new SKU adds a product) and
`Settings` (announcement, WhatsApp, address, hours, socials). The site reads
both as CSV at load (`frontend/src/lib/sheet.ts`), caches them for 3 minutes
and falls back to the built-in catalogue if the sheet cannot be read. The id
and site URL live in `frontend/preview.config.json`; rebuild with
`node scripts/build-static.mjs`. Banners and collections are still changed in
code. The WordPress route below remains available if hosting is bought later.

### Launch on Hostinger (once there is access)

1. hPanel -> install WordPress on `cms.<domain>`.
2. Build the release: `py -3.12 wordpress/scripts/package_release.py --api-url
   https://cms.<domain>/wp-json/baig/v1 --site-url https://<domain>`. It writes
   the plugin zip, the catalogue and the built storefront to `wordpress/dist/`.
3. wp-admin -> Plugins -> upload `baig-cloth-headless.zip`, activate.
   Settings -> Permalinks -> Post name -> Save.
4. Products -> Import catalog -> upload the catalogue file, then press
   **Add starter content** on the same page (three slides, three collections;
   never adds reviews). Do NOT run `wp baig seed-demo` on the live site: it
   adds invented reviews and Instagram posts for local development.
5. Products -> Storefront settings: storefront origin = `https://<domain>`.
6. Upload the contents of `wordpress/dist/storefront/` to the domain's
   `public_html`.
7. Check `/wp-json/baig/v1/home`, the home page, a product page and a WhatsApp
   link on a phone. Strong admin password, auto-updates on.

### Updating the free preview

Boot the launch rehearsal (`wordpress/dev/blueprint.launch.json`, same command
as local dev), then in `frontend/`: `node scripts/snapshot-api.mjs`,
`node scripts/build-static.mjs https://hardworkingstudent191-sketch.github.io`,
and push `dist/` (minus `.htaccess`) to the Pages repo.

---

_Older notes follow._

## Storefront v2 (branch `storefront-v2`, 2026-10-14)

The owner asked for a brand-new, mobile-first "editorial luxury" storefront
(`frontend/`, React 19 + Vite 7 + Tailwind v4, motion/GSAP/Lenis/Embla) and
the plugin grew to **v2.0.0** to feed it. WhatsApp-only ordering (multi-item
bag composes one message). Verified 2026-10-14 against a fresh Playground
boot: `parity_check.py` = FULL PARITY on the v1 contract, all v2 endpoints
(`/site /slides /collections /testimonials /instagram /facets /home`) live
with seed content, 20 routes show no horizontal overflow at 375px and 1280px,
videos play (phones get the 720p file), `tsc` clean, production build OK
(~216 KB gzip JS on the home route; `dist/` is ~50 MB, mostly media).

- Placeholder photos/videos come from Pexels/Unsplash via
  `frontend/media/placeholders.json` -> `node scripts/fetch-media.mjs`.
  Replace with real photography before launch (drop files in `media/raw/`).
- Local dev: boot Playground (see below), put
  `VITE_API_URL=http://127.0.0.1:9400/wp-json/baig/v1` in untracked
  `frontend/.env.local`, `npm run dev`. Playground serves ONE request at a
  time (2-4 s each), so pages look slow locally; real PHP hosting won't.
- Not done: quick view / "complete the look" / Urdu toggle (ideas from
  `docs/v2/research-raw.json`), real-device QA, replacing placeholder media,
  owner content (store address/hours/socials are placeholder defaults), deploy.


The backend works and is verified against a live WordPress. What remains is
deployment-side and device QA — see "Not done" below.

## Done and verified

- **Plugin complete** (`plugins/baig-cloth-headless/`): product CPT + category
  taxonomy (gender / sort order term meta), details + gallery metaboxes,
  public REST API at `/wp-json/baig/v1`, CORS, idempotent importer (admin
  page + `wp baig import`), settings page.
- **Full API parity with FastAPI** — `migration/parity_check.py` reports
  FULL PARITY across 6 categories + 46 products: every filter (gender,
  category_id, on_sale, featured, search), pagination windows, single
  reads, input-validation status codes (422s), and the 404 shape.
  Two deliberate, documented allowances: timestamps compare at whole-second
  precision (WordPress dates have no microseconds) and tie order inside a
  group of identical `created_at` is ignored (single-statement inserts have
  no defined order, even in FastAPI).
- **Browser-verified** (storefront at desktop + phone width against the
  WordPress API, and wp-admin): catalog renders with correct sale pricing;
  product list/category table/settings page/gallery widget work; a product
  published in wp-admin appears in the API with the exact contract shape,
  first in newest-first order.
- **Review findings fixed and tested live:** category-delete guard (blocks
  a category with products, still deletes an empty one); `search[]=x` and
  other array params now 422 instead of a fatal; price gate (a priceless
  publish becomes a draft with a warning and stays out of the public API);
  sale price >= price switches "On sale" off with a warning; plain-permalink
  warning on the settings page; Quick Edit/Bulk Edit category checkboxes
  disabled (a product must have exactly one category).
- **Frontend fixes this work needed (both in `frontend/vite.config.ts`,
  verified in real build output):** CSP `connect-src` uses the API URL's
  *origin* (a path like `/wp-json/baig/v1` would block every API call);
  CSP `img-src` includes the API origin (Media Library photos are served
  from the WordPress host and were silently blocked).

## Release packaging (done 2026-10-07)

`py -3.12 wordpress/scripts/package_release.py --api-url https://<cms>/wp-json/baig/v1 --site-url https://<domain>`
writes `wordpress/dist/` (gitignored): `baig-cloth-headless.zip` (upload in
WordPress → Plugins → Upload), `storefront/` (upload its contents to the
storefront's public_html), `catalog-export.json`, `RELEASE.txt`. Verified: a
fresh WordPress that installs ONLY the zip (no source folder), activates it,
imports the catalog and passes all 43 parity checks; the built storefront has
no dev URLs, a correct CSP/canonical/sitemap, and ships `.htaccess`.

## Second review pass (done 2026-10-07)

Three independent reviewers re-checked the plugin (PHP correctness, WP
gotchas + security) and the frontend integration; every claim was verified
against the code before acting. Fixed and live-tested: non-ASCII image URLs
(wp_slash), scheduled-publish gate bypass, category required to publish +
explicit blank dropdown default, protocol-relative image URLs, same-name
category slugs, Enter-in-URL-box submit, CORS origin normalization + Vary,
importer price validation; storefront request races, stale-id pruning, admin
routes off for WordPress, trailing-slash API URLs, and a production-build
guard against localhost/http API URLs. Known, accepted: returning visitors'
saved ids from the old Postgres database can map to different WordPress
products (the site was never launched, so there are no such visitors).

## Dev setup (offline-safe)

Run from **PowerShell, not Git Bash** (MSYS mangles the mount colon). CLI
3.1.56 and WordPress core are cached locally.

```
npx @wp-playground/cli@3.1.56 server --port 9400 --blueprint ./wordpress/dev/blueprint.json --mount ./wordpress/plugins/baig-cloth-headless:/wordpress/wp-content/plugins/baig-cloth-headless --mount ./wordpress/migration:/wordpress/wp-content/migration
```

- API: `http://127.0.0.1:9400/wp-json/baig/v1`. wp-admin login: user `admin`,
  password = the `wp user update` step in `dev/blueprint.json` (throwaway;
  the site is rebuilt on every boot).
- Auto-login is **off on purpose**: Playground answers cookie-less requests
  with a 302 lacking CORS headers, which blocks the storefront's cross-origin
  fetches (see `wordpress/README.md`).
- Parity check needs FastAPI on :8000 too (`backend/.venv/Scripts/python.exe
  -m uvicorn app.main:app --port 8000`), then
  `py -3.12 wordpress/migration/parity_check.py`.
- `frontend/.env.local` (untracked) points the dev storefront at :9400;
  delete it to go back to FastAPI.

## Not done

1. **Real Hostinger deploy** per `wordpress/README.md`: install WordPress on
   a subdomain, upload the plugin zip, Post-name permalinks, import
   `migration/catalog-export.json`, set storefront origin, build the
   frontend with `VITE_API_URL=https://<cms>/wp-json/baig/v1` and
   `VITE_SITE_URL`, upload `dist/`. Needs the owner's Hostinger access and
   final domain. Test the API against the *deployed* site afterwards
   (re-run `parity_check.py` with `--wp https://<cms>/wp-json/baig/v1`).
2. **Real-device QA** (iPhone + Android): the biggest untested risk.
3. **Content pass:** confirm all 46 products' photos/prices; have the
   policies copy reviewed (legal-adjacent, written in-house).
4. **Production hardening checklist:** strong WordPress admin password,
   auto-updates on, consider restricting CORS to the storefront origin,
   backups (Hostinger daily backups / a plugin).
5. Still-unverified review lenses from the interrupted automated review
   (usage limit): generic PHP-correctness and WP-gotcha sweeps. The live
   run, parity check and browser QA above cover the realistic failure
   modes; a final targeted re-review is optional.
6. Launch track: `docs/todo.md` phases 5-7 (Search Console sitemap,
   WhatsApp link-preview check, soft launch).
