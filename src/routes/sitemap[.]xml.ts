import { createFileRoute } from "@tanstack/react-router";
import { sql } from "../lib/db";
import { GUIDES } from "../lib/guides";
import { categoryPath, productPath } from "../lib/catalog";
import { cityDeliveryList, cityDeliveryPath } from "../lib/city-delivery";

const SITE_URL = "https://nadeemtraders.com";

const STATIC_PATHS = [
  "/",
  "/shop",
  "/categories",
  "/price-list",
  "/guides",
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

function urlEntry(path: string, images: string[] = []) {
  const imgs = [...new Set(images.filter(usable).map(absolute))]
    .map((src) => `\n    <image:image><image:loc>${xmlEscape(src)}</image:loc></image:image>`)
    .join("");
  return `  <url><loc>${xmlEscape(`${SITE_URL}${path}`)}</loc>${imgs}${imgs ? "\n  " : ""}</url>`;
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const { readStoreSettings } = await import("../lib/admin");
        const [categories, products, variants, settings] = await Promise.all([
          sql`SELECT id, name, image_url FROM categories ORDER BY position, id`,
          sql`SELECT id, name, image_url FROM products WHERE status = 'active' ORDER BY id`,
          sql`SELECT product_id, image_url FROM product_variants WHERE image_url IS NOT NULL ORDER BY position, id`,
          readStoreSettings(),
        ]);
        const variantImages = new Map<number, string[]>();
        for (const v of variants) {
          const list = variantImages.get(Number(v.product_id)) ?? [];
          list.push(v.image_url);
          variantImages.set(Number(v.product_id), list);
        }
        const entries = [
          ...STATIC_PATHS.map((p) => urlEntry(p)),
          ...GUIDES.map((g) => urlEntry(`/guides/${g.slug}`, [g.image])),
          ...cityDeliveryList(settings).map((c) => urlEntry(cityDeliveryPath(c))),
          ...categories.map((c) => urlEntry(categoryPath({ name: String(c.name) }), [c.image_url])),
          ...products.map((p) => urlEntry(productPath({ id: Number(p.id), name: String(p.name) }), [p.image_url, ...(variantImages.get(Number(p.id)) ?? [])])),
        ];
        return new Response(
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${entries.join("\n")}\n</urlset>\n`,
          {
            headers: {
              "Content-Type": "application/xml; charset=utf-8",
              "Cache-Control": "public, max-age=3600",
            },
          },
        );
      },
    },
  },
});
