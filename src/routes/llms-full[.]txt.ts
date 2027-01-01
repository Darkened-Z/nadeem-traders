import { createFileRoute } from "@tanstack/react-router";
import { sql } from "../lib/db";
import {
  CATALOG_CATEGORIES,
  CATALOG_PRODUCTS,
  cleanProductTitle,
  pricePerKg,
  productOptions,
  productPath,
} from "../lib/catalog";
import { cityDeliveryList, cityDeliveryPath, feeLabel } from "../lib/city-delivery";
import { loadManagedGuides } from "../lib/guides-server";
import { SITE_URL } from "../lib/structured-data";

type CatalogRow = {
  id: number;
  name: string;
  name_ur: string | null;
  category_id: number | null;
  category_name: string | null;
  price: number | null;
  weight: string | null;
  origin: string | null;
  stock: boolean;
  options: Array<{ name: string; price: number | null; weight: string | null }>;
};

export const Route = createFileRoute("/llms-full.txt")({
  server: {
    handlers: {
      GET: async () => {
        const { readStoreSettings } = await import("../lib/admin");
        const settings = await readStoreSettings();
        const fee = Math.max(0, Number(settings.delivery_fee) || 0);
        const threshold = Math.max(0, Number(settings.free_delivery_threshold) || 0);

        let categories: Array<{ id: number; name: string; name_ur?: string | null }> = [];
        let catalog: CatalogRow[] = [];

        if (sql) {
          const { ensureSeoTables } = await import("../lib/seo-tables");
          await ensureSeoTables();
          const [catRows, prodRows, varRows] = await Promise.all([
            sql`SELECT id, name, name_ur FROM categories WHERE COALESCE(status, 'active') = 'active' ORDER BY position, id`,
            sql`SELECT p.id, p.name, p.name_ur, p.category_id, c.name AS category_name, p.price, p.weight, p.origin, p.stock
                FROM products p
                LEFT JOIN categories c ON p.category_id = c.id
                WHERE p.status = 'active' AND (c.id IS NULL OR COALESCE(c.status, 'active') = 'active')
                ORDER BY p.id`,
            sql`SELECT product_id, name, price, weight FROM product_variants WHERE COALESCE(status, 'active') = 'active' ORDER BY position, id`,
          ]);
          categories = catRows.map((c) => ({
            id: Number(c.id),
            name: String(c.name),
            name_ur: (c.name_ur as string | null) ?? null,
          }));
          const varMap = new Map<number, Array<{ name: string; price: number | null; weight: string | null }>>();
          for (const v of varRows) {
            const pid = Number(v.product_id);
            const list = varMap.get(pid) ?? [];
            list.push({
              name: String(v.name),
              price: v.price != null ? Number(v.price) : null,
              weight: (v.weight as string | null) ?? null,
            });
            varMap.set(pid, list);
          }
          catalog = prodRows.map((p) => ({
            id: Number(p.id),
            name: String(p.name),
            name_ur: (p.name_ur as string | null) ?? null,
            category_id: p.category_id != null ? Number(p.category_id) : null,
            category_name: (p.category_name as string | null) ?? null,
            price: p.price != null ? Number(p.price) : null,
            weight: (p.weight as string | null) ?? null,
            origin: (p.origin as string | null) ?? null,
            stock: p.stock !== false,
            options: varMap.get(Number(p.id)) ?? [],
          }));
        } else {
          categories = CATALOG_CATEGORIES.map((c) => ({
            id: c.id,
            name: c.name,
            name_ur: c.name_ur ?? null,
          }));
          catalog = CATALOG_PRODUCTS.map((p) => ({
            id: p.id,
            name: p.name,
            name_ur: p.name_ur ?? null,
            category_id: p.category_id ?? null,
            category_name: p.category_name ?? null,
            price: p.price ?? null,
            weight: p.weight ?? null,
            origin: p.origin ?? null,
            stock: p.stock !== false,
            options: productOptions(p).map((o) => ({
              name: o.name,
              price: o.price ?? null,
              weight: o.weight ?? null,
            })),
          }));
        }

        const todayPkt = new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10);
        const cities = cityDeliveryList(settings);
        const rawPhone = (settings.store_phone ?? "").trim();
        const realPhone = rawPhone.replace(/[^\d+]/g, "").length >= 11 && !/0000000/.test(rawPhone) ? rawPhone : "";
        const rawWa = (settings.whatsapp_number ?? "").replace(/\D/g, "");
        const realWa = rawWa.length >= 11 && !/0000000$/.test(rawWa) ? rawWa : "";
        const rawEmail = (settings.store_email ?? "").trim();
        const realEmail = rawEmail && !/nadeemtraders\.pk$/i.test(rawEmail) ? rawEmail : "";
        const address = (settings.store_address ?? "").trim() || "Shop No 31, Grain Market (Gala Mandi), Rajbah Road, Faisalabad, Punjab";
        const fullAddress = /pakistan/i.test(address) ? address : `${address}, Pakistan`;

        const sections: string[] = [
          "# Nadeem Traders — Complete Store Reference (Pakistan)",
          "",
          `> Official product catalog, live PKR rates (${todayPkt} PKT), delivery zones, and Urdu/English ingredient answers for Nadeem Traders (Grain Market / Gala Mandi, Faisalabad).`,
          "",
          "## Store & Fulfillment Policy",
          "- Brand: Nadeem Traders (ندیم ٹریڈرز)",
          `- Base Location: ${fullAddress}`,
          ...(realPhone ? [`- Phone: ${realPhone}`] : []),
          ...(realWa ? [`- WhatsApp: +${realWa} (https://wa.me/${realWa})`] : []),
          ...(realEmail ? [`- Email: ${realEmail}`] : []),
          `- Standard Shipping Fee: ${fee === 0 ? "Free" : `Rs ${fee.toLocaleString("en-PK")}`}${threshold > 0 && fee > 0 ? ` (Free on orders of Rs ${threshold.toLocaleString("en-PK")} or more)` : ""}`,
          "- Dispatch Cutoff: Orders confirmed before 2:00 PM PKT ship same day; PostEx Courier nationwide (1–4 business days); InDrive/Yango local delivery in Faisalabad",
          "- Return Policy: Report quality or damage issues within 24 hours of delivery for free replacement or refund",
          "- Payment: Cash on Delivery (COD) in PKR across Pakistan",
          "",
        ];

        if (cities.length > 0) {
          sections.push("## City Delivery Coverage");
          for (const c of cities) {
            sections.push(
              `- [${c.city}](${SITE_URL}${cityDeliveryPath(c)}): ${feeLabel(c.fee)}${c.days ? `, ${c.days}` : ""}, Cash on Delivery`,
            );
          }
          sections.push("");
        }

        sections.push("## Live Product Catalog & Prices (PKR)");
        for (const cat of categories) {
          const items = catalog.filter((p) => p.category_id === cat.id);
          if (items.length === 0) continue;
          sections.push(`### ${cat.name}${cat.name_ur ? ` (${cat.name_ur})` : ""}`);
          for (const p of items) {
            const title = cleanProductTitle(p.name) || p.name;
            const url = `${SITE_URL}${productPath({ id: p.id, name: p.name })}`;
            const opts = p.options.filter((o) => o.price != null);
            const rows = opts.length > 0 ? opts : p.price != null ? [{ name: "", price: p.price, weight: p.weight }] : [];
            const priceSummary =
              rows.length > 0
                ? rows
                    .map((o) => {
                      const pr = Number(o.price);
                      const kg = /^\s*1\s*kg\s*$/i.test(o.weight ?? "") ? pr : pricePerKg(pr, o.weight);
                      const label = [o.name, o.weight].filter(Boolean).join(" ");
                      return `${label ? `${label}: ` : ""}Rs ${pr.toLocaleString("en-PK")}${kg ? ` (Rs ${kg.toLocaleString("en-PK")}/kg)` : ""}`;
                    })
                    .join(" | ")
                : "Rate on request via WhatsApp";
            const meta = [
              p.origin ? `Origin: ${p.origin}` : "",
              p.stock ? "In Stock" : "Out of Stock",
              priceSummary,
            ]
              .filter(Boolean)
              .join(" — ");
            sections.push(`- [${title}${p.name_ur ? ` (${p.name_ur})` : ""}](${url}): ${meta}`);
          }
          sections.push("");
        }

        sections.push("## Bilingual Ingredient Guides & Quick Answers");
        const guides = await loadManagedGuides({ includeDrafts: false });
        for (const g of guides) {
          sections.push(`### [${g.title}](${SITE_URL}/guides/${g.slug}) (${g.urduTitle})`);
          if (g.intro[0]) sections.push(g.intro[0]);
          if (g.faq.length > 0) {
            for (const f of g.faq.slice(0, 3)) {
              sections.push(`- **Q: ${f.q}** ${f.a}`);
            }
          }
          sections.push("");
        }

        return new Response(sections.join("\n"), {
          headers: {
            "Content-Type": "text/markdown; charset=utf-8",
            "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
          },
        });
      },
    },
  },
});
