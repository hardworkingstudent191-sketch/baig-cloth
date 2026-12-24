import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { readFileSync } from "node:fs";
import path from "node:path";

const SITE_TITLE = "Baig Cloth — Unstitched Fabric for Men & Women";
const SITE_DESCRIPTION =
  "Hand-picked lawn, wash & wear and embroidered unstitched fabric for men and women in Faisalabad. Browse the collection and order over WhatsApp.";

/** Public routes listed in sitemap.xml; dynamic ones (/product/:id, /collections/:slug) come from the API and are found by crawling. */
const STATIC_ROUTES = ["/", "/women", "/men", "/sale", "/new", "/collections", "/lookbook", "/about", "/store", "/policies", "/size-guide", "/fabric-care"];

/**
 * Content-Security-Policy as a <meta> tag (static host: no server-side
 * headers). connect-src/img-src/media-src need the API ORIGIN only — a path
 * in a CSP source must match exactly, so a full /wp-json/baig/v1 URL would
 * block every call. img-src/media-src allow any https host: wp-admin lets
 * the owner paste image/video URLs from anywhere, and a per-host list would
 * silently blank those on the live site only (this tag is production-only).
 * The API origin is added explicitly only when it is not https (local
 * preview with VITE_ALLOW_LOCAL_API=1).
 */
function buildCsp(apiOrigin: string, sheet = false): string {
  const localApi = apiOrigin.startsWith("https:") ? "" : ` ${apiOrigin}`;
  return [
    `default-src 'self'`,
    `script-src 'self'`,
    `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`,
    `font-src 'self' https://fonts.gstatic.com`,
    `img-src 'self' data: blob: https:${localApi}`,
    `media-src 'self' blob: https:${localApi}`,
    `connect-src 'self'${apiOrigin === "https:" ? "" : ` ${apiOrigin}`}${sheet ? " https://docs.google.com" : ""}`,
    `frame-src https://www.google.com https://maps.google.com`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    ...(localApi ? [] : [`upgrade-insecure-requests`]),
  ].join("; ");
}

/**
 * Link-preview crawlers (WhatsApp, Facebook, Twitter, Telegram…) never run
 * JavaScript, so /product/{id} would show the site-wide card for every
 * product. The WordPress plugin serves a per-product card at
 * {wpRoot}/share/product/{id}; this .htaccess rule sends ONLY those crawlers
 * there (humans and Google keep the SPA). Written at build time because the
 * CMS root comes from VITE_API_URL.
 *
 * The UA tokens must be the preview BOTS only: the Snapchat and Pinterest
 * in-app browsers (real shoppers) also carry the app name. The share page
 * sends humans straight back to /product/{id}, so the Referer condition stops
 * any human-operated UA that still matches from bouncing forever.
 */
function buildHtaccess(template: string, wpRoot: string | null): string {
  let wpHost = "";
  if (wpRoot) {
    try {
      wpHost = new URL(wpRoot).host.replace(/\./g, "\\.");
    } catch {
      wpHost = "";
    }
  }
  const rule = wpRoot
    ? [
        "  # Per-product link previews: crawlers that build share cards are sent to",
        "  # the CMS share endpoint for that product (see wordpress/.../share.php).",
        "  RewriteCond %{HTTP_USER_AGENT} (facebookexternalhit|facebookcatalog|WhatsApp/|Twitterbot|LinkedInBot|Slackbot|TelegramBot|Discordbot|Pinterestbot|Pinterest/0\\.|Snap\\ URL\\ Preview|redditbot|SkypeUriPreview|Viber) [NC]",
        ...(wpHost ? [`  RewriteCond %{HTTP_REFERER} !^https?://${wpHost}/ [NC]`] : []),
        `  RewriteRule ^product/([0-9]+)/?$ ${wpRoot}/share/product/$1 [R=302,L]`,
        "",
      ].join("\n")
    : "";
  return template.replace("  # {{SHARE_REDIRECT}}\n", rule);
}

function siteMeta(siteUrl: string, apiOrigin: string, wpRoot: string | null, isProd: boolean, staticData = false): Plugin {
  return {
    name: "baig-cloth-site-meta",

    transformIndexHtml() {
      return [
        ...(isProd ? [{ tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: buildCsp(apiOrigin, staticData && !!process.env.VITE_SHEET_ID) }, injectTo: "head-prepend" as const }] : []),
        // The static preview is a stand-in for the real domain; keep it out of search results.
        ...(staticData ? [{ tag: "meta", attrs: { name: "robots", content: "noindex" }, injectTo: "head" as const }] : []),
        { tag: "link", attrs: { rel: "manifest", href: "/manifest.webmanifest" }, injectTo: "head" as const },
        { tag: "link", attrs: { rel: "apple-touch-icon", href: "/icon-192.png" }, injectTo: "head" as const },
        { tag: "link", attrs: { rel: "canonical", href: `${siteUrl}/` }, injectTo: "head" as const },
        ...(
          [
            ["og:type", "website"],
            ["og:site_name", "Baig Cloth"],
            ["og:title", SITE_TITLE],
            ["og:description", SITE_DESCRIPTION],
            ["og:url", `${siteUrl}/`],
            ["og:image", `${siteUrl}/og-image.jpg`],
            ["og:image:width", "1200"],
            ["og:image:height", "630"],
            ["og:image:alt", "Baig Cloth — unstitched fabric, chosen by hand."],
            ["og:locale", "en_PK"],
          ] as const
        ).map(([property, content]) => ({ tag: "meta", attrs: { property, content }, injectTo: "head" as const })),
        ...(
          [
            ["twitter:card", "summary_large_image"],
            ["twitter:title", SITE_TITLE],
            ["twitter:description", SITE_DESCRIPTION],
            ["twitter:image", `${siteUrl}/og-image.jpg`],
          ] as const
        ).map(([name, content]) => ({ tag: "meta", attrs: { name, content }, injectTo: "head" as const })),
      ];
    },

    generateBundle() {
      const today = new Date().toISOString().slice(0, 10);
      this.emitFile({
        type: "asset",
        fileName: "robots.txt",
        source: ["User-agent: *", "Allow: /", "", `Sitemap: ${siteUrl}/sitemap.xml`, ""].join("\n"),
      });
      this.emitFile({
        type: "asset",
        fileName: "sitemap.xml",
        source:
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
          STATIC_ROUTES.map(
            (route) =>
              `  <url>\n    <loc>${siteUrl}${route}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${route === "/" || route === "/sale" || route === "/new" ? "weekly" : "monthly"}</changefreq>\n    <priority>${route === "/" ? "1.0" : "0.8"}</priority>\n  </url>`,
          ).join("\n") +
          `\n</urlset>\n`,
      });
      const template = readFileSync(path.resolve(__dirname, "scripts/htaccess.template"), "utf8");
      this.emitFile({ type: "asset", fileName: ".htaccess", source: buildHtaccess(template, wpRoot) });
    },
  };
}

const isLocalHost = (h: string) => /^(localhost|127\.|\[::1\])/i.test(h);
const isPlaceholderHost = (h: string) => /(^|\.)(example\.(com|org|net)|yourdomain\.com)$/i.test(h);

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const siteUrl = (env.VITE_SITE_URL ?? "").replace(/\/$/, "");
  // Static preview: the catalog is a JSON file served with the site, so there is no API host at all.
  const staticData = env.VITE_STATIC_DATA === "1";
  const rawApiUrl = staticData ? "" : (env.VITE_API_URL ?? "http://localhost:8000");

  let apiOrigin: string;
  try {
    apiOrigin = staticData ? "https:" : new URL(rawApiUrl).origin;
  } catch {
    apiOrigin = rawApiUrl.replace(/\/$/, "");
  }
  // The WordPress root (for the share endpoint): the API URL minus /wp-json/…
  const wpRoot = rawApiUrl.includes("/wp-json/") ? rawApiUrl.replace(/\/wp-json\/.*$/, "") : null;

  // A production bundle pointing at localhost/http ships fine and then fails
  // for every visitor. Vite reads .env.local in production mode too, so a
  // leftover dev override would be baked in silently. Fail the build instead;
  // VITE_ALLOW_LOCAL_API=1 is the explicit escape hatch for `vite preview`.
  if (mode === "production" && env.VITE_ALLOW_LOCAL_API !== "1") {
    let local = false;
    try {
      const u = new URL(rawApiUrl);
      local = u.protocol !== "https:" || isLocalHost(u.hostname) || isPlaceholderHost(u.hostname);
    } catch {
      local = true;
    }
    if (local && !staticData) {
      throw new Error(
        `\n[baig-cloth] Refusing to build for production with VITE_API_URL="${rawApiUrl}".\n` +
          `It must be the real https API URL (e.g. https://cms.yourdomain.com/wp-json/baig/v1).\n` +
          `Check frontend/.env AND frontend/.env.local (Vite reads both in production mode).\n` +
          `For a local \`vite preview\` smoke test, set VITE_ALLOW_LOCAL_API=1.\n`,
      );
    }

    let badSite = false;
    try {
      const u = new URL(siteUrl);
      badSite = u.protocol !== "https:" || isLocalHost(u.hostname) || isPlaceholderHost(u.hostname);
    } catch {
      badSite = true;
    }
    if (badSite) {
      throw new Error(
        `\n[baig-cloth] Refusing to build for production with VITE_SITE_URL="${env.VITE_SITE_URL ?? ""}".\n` +
          `It must be the real https origin of the storefront (not a placeholder domain): it is\n` +
          `baked into the canonical link, Open Graph tags, robots.txt and sitemap.xml.\n` +
          `Check frontend/.env AND frontend/.env.local (Vite reads both in production mode).\n` +
          `For a local \`vite preview\` smoke test, set VITE_ALLOW_LOCAL_API=1.\n`,
      );
    }
  }

  return {
    plugins: [react(), tailwindcss(), siteMeta(siteUrl || "https://example.com", apiOrigin, wpRoot, mode === "production", staticData)],
    build: {
      target: "es2022",
      cssMinify: "lightningcss",
      rollupOptions: {
        output: {
          manualChunks: {
            motion: ["motion", "gsap", "gsap/ScrollTrigger", "lenis"],
            carousel: ["embla-carousel-react", "embla-carousel-autoplay"],
          },
        },
      },
    },
  };
});
