import { createFileRoute } from "@tanstack/react-router";
import { sql } from "../lib/db";
import { loadManagedGuides } from "../lib/guides-server";
import { ensureSeoTables } from "../lib/seo-tables";
import { categoryPath, productPath } from "../lib/catalog";
import { cityDeliveryList, cityDeliveryPath } from "../lib/city-delivery";

const SITE_URL = "https://nadeemtraders.com";

const STATIC_PATHS = [
  "/",
  "/shop",
  "/categories",
  "/price-list",
  "/guides",
  "/about",
  "/bulk-orders",
  "/brands",
  "/sell-with-us",
  "/contact",
  "/help",
  "/delivery-info",
  "/privacy-policy",
  "/terms-of-use",
  "/shipping-policy",
  "/refund-policy",
  "/cookie-policy",
];

const xmlEscape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const absolute = (u: string) => (u.startsWith("http") ? u : `${SITE_URL}${u.startsWith("/") ? "" : "/"}${u}`);
const usable = (u: unknown): u is string => typeof u === "string" && u.trim() !== "" && !u.startsWith("data:");

function formatLastmod(val: unknown): string | undefined {
  if (!val) return undefined;
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? undefined : val.toISOString().slice(0, 10);
  const str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10);
  const d = new Date(str);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString().slice(0, 10);
}

function urlEntry(path: string, images: string[] = [], lastmod?: string) {
  const mod = lastmod ? `<lastmod>${xmlEscape(lastmod)}</lastmod>` : "";
  const imgs = [...new Set(images.filter(usable).map(absolute))]
    .map((src) => `\n    <image:image><image:loc>${xmlEscape(src)}</image:loc></image:image>`)
    .join("");
  return `  <url><loc>${xmlEscape(`${SITE_URL}${path}`)}</loc>${mod}${imgs}${imgs ? "\n  " : ""}</url>`;
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const { readStoreSettings } = await import("../lib/admin");
        await ensureSeoTables();
        const todayPkt = new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10);
        const [categories, products, variants, settings, guides] = await Promise.all([
          sql`SELECT id, name, image_url FROM categories WHERE COALESCE(status, 'active') = 'active' ORDER BY position, id`,
          sql`SELECT p.id, p.name, p.image_url, p.updated_at FROM products p LEFT JOIN categories c ON c.id = p.category_id WHERE p.status = 'active' AND (c.id IS NULL OR COALESCE(c.status, 'active') = 'active') ORDER BY p.id`,
          sql`SELECT product_id, image_url FROM product_variants WHERE image_url IS NOT NULL AND COALESCE(status, 'active') = 'active' ORDER BY position, id`,
          readStoreSettings(),
          loadManagedGuides({ includeDrafts: false }),
        ]);
        const variantImages = new Map<number, string[]>();
        for (const v of variants) {
          const list = variantImages.get(Number(v.product_id)) ?? [];
          list.push(v.image_url);
          variantImages.set(Number(v.product_id), list);
        }
        const entries = [
          ...STATIC_PATHS.map((p) => urlEntry(p, [], p === "/price-list" ? todayPkt : undefined)),
          ...guides.map((g) => urlEntry(`/guides/${g.slug}`, [g.image], formatLastmod(g.updated))),
          ...cityDeliveryList(settings).map((c) => urlEntry(cityDeliveryPath(c))),
          ...categories.map((c) => urlEntry(categoryPath({ name: String(c.name) }), [c.image_url])),
          ...products.map((p) =>
            urlEntry(
              productPath({ id: Number(p.id), name: String(p.name) }),
              [p.image_url, ...(variantImages.get(Number(p.id)) ?? [])],
              formatLastmod(p.updated_at),
            ),
          ),
        ];
        return new Response(
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${entries.join("\n")}\n</urlset>\n`,
          {
            headers: {
              "Content-Type": "application/xml; charset=utf-8",
              "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
            },
          },
        );
      },
    },
  },
});
