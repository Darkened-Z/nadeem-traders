import { createFileRoute } from "@tanstack/react-router";
import { sql } from "../lib/db";
import { cleanProductTitle, productPath } from "../lib/catalog";
import { findProductDescription } from "../lib/product-descriptions";

const SITE_URL = "https://nadeemtraders.com";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const abs = (u?: string | null) =>
  !u || u.startsWith("data:") ? "" : u.startsWith("http") ? u : `${SITE_URL}${u.startsWith("/") ? "" : "/"}${u}`;

type FeedItem = {
  id: string;
  title: string;
  description: string;
  link: string;
  image: string;
  price: number;
  inStock: boolean;
  category: string;
  shipping: number;
};

function itemXml(i: FeedItem) {
  const tag = (k: string, v: string) => `      <g:${k}>${esc(v)}</g:${k}>`;
  return [
    "    <item>",
    tag("id", i.id),
    tag("title", i.title),
    tag("description", i.description),
    tag("link", i.link),
    tag("image_link", i.image),
    tag("availability", i.inStock ? "in_stock" : "out_of_stock"),
    tag("price", `${i.price.toFixed(2)} PKR`),
    tag("brand", "Nadeem Traders"),
    tag("condition", "new"),
    tag("identifier_exists", "no"),
    tag("google_product_category", "Food, Beverages & Tobacco > Food Items"),
    ...(i.category ? [tag("product_type", i.category)] : []),
    `      <g:shipping><g:country>PK</g:country><g:service>Standard</g:service><g:price>${i.shipping.toFixed(2)} PKR</g:price></g:shipping>`,
    "    </item>",
  ].join("\n");
}

export const Route = createFileRoute("/merchant-feed.xml")({
  server: {
    handlers: {
      GET: async () => {
        const { readStoreSettings } = await import("../lib/admin");
        const { ensureSeoTables } = await import("../lib/seo-tables");
        await ensureSeoTables();
        const [products, variants, settings] = await Promise.all([
          sql`SELECT p.id, p.name, p.name_ur, p.price, p.weight, p.image_url, p.origin, p.description, p.stock, c.name AS category
              FROM products p LEFT JOIN categories c ON c.id = p.category_id
              WHERE p.status = 'active' AND (c.id IS NULL OR COALESCE(c.status, 'active') = 'active') ORDER BY p.id`,
          sql`SELECT id, product_id, name, price, weight, image_url FROM product_variants WHERE COALESCE(status, 'active') = 'active' ORDER BY position, id`,
          readStoreSettings(),
        ]);
        const fee = Math.max(0, Number(settings.delivery_fee) || 0);
        const threshold = Math.max(0, Number(settings.free_delivery_threshold) || 0);
        const shippingFor = (price: number) => (threshold > 0 && price >= threshold ? 0 : fee);

        const items: FeedItem[] = [];
        for (const p of products) {
          const name = cleanProductTitle(p.name) || String(p.name);
          const link = `${SITE_URL}${productPath({ id: Number(p.id), name: String(p.name) })}`;
          const written = findProductDescription(name);
          const own =
            String(p.description ?? "").replace(/\s+/g, " ").trim() ||
            (written ? `${written.tagline} ${written.description}` : "");
          const describe = (weight?: string | null) =>
            (own ||
              `${name}${p.name_ur ? ` (${p.name_ur})` : ""}${weight ? `, ${weight} pack` : ""}${p.origin ? `, origin ${p.origin}` : ""}. Fresh stock from Nadeem Traders, Faisalabad. Sealed food-grade packing, cash on delivery across Pakistan.`
            ).slice(0, 5000);
          const opts = variants.filter((v) => Number(v.product_id) === Number(p.id) && v.price != null);
          if (opts.length) {
            for (const v of opts) {
              const price = Number(v.price);
              const weight = v.weight ?? p.weight;
              items.push({
                id: `${p.id}-${v.id}`,
                title: `${name} ${v.name}${weight ? ` ${weight}` : ""}`.slice(0, 150),
                description: describe(weight),
                link,
                image: abs(v.image_url) || abs(p.image_url),
                price,
                inStock: p.stock !== false,
                category: String(p.category ?? ""),
                shipping: shippingFor(price),
              });
            }
          } else if (p.price != null) {
            const price = Number(p.price);
            items.push({
              id: String(p.id),
              title: `${name}${p.weight ? ` ${p.weight}` : ""}`.slice(0, 150),
              description: describe(p.weight),
              link,
              image: abs(p.image_url),
              price,
              inStock: p.stock !== false,
              category: String(p.category ?? ""),
              shipping: shippingFor(price),
            });
          }
        }

        const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>Nadeem Traders</title>
    <link>${SITE_URL}</link>
    <description>Dry fruits, spices and seeds from Faisalabad, delivered across Pakistan.</description>
${items.filter((i) => i.image).map(itemXml).join("\n")}
  </channel>
</rss>
`;
        return new Response(body, {
          headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400" },
        });
      },
    },
  },
});
