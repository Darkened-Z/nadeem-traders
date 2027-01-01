import { createFileRoute } from "@tanstack/react-router";
import { loadManagedGuides } from "../lib/guides-server";
import { SITE_URL } from "../lib/structured-data";

export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: async () => {
        const { readStoreSettings } = await import("../lib/admin");
        const [guides, settings] = await Promise.all([
          loadManagedGuides({ includeDrafts: false }),
          readStoreSettings(),
        ]);
        const guideLines = guides.map(
          (g) => `- [${g.title} (${g.urduTitle})](${SITE_URL}/guides/${g.slug}): ${g.description}`,
        );
        const profileLinks = [
          ["Google Business Profile", settings.google_business_url],
          ["Facebook", settings.social_facebook],
          ["Instagram", settings.social_instagram],
          ["YouTube", settings.social_youtube],
        ]
          .filter(([, url]) => /^https?:\/\//i.test((url ?? "").trim()))
          .map(([label, url]) => `- [${label}](${url!.trim()})`);

        const todayPkt = new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10);
        const rawPhone = (settings.store_phone ?? "").trim();
        const realPhone = rawPhone.replace(/[^\d+]/g, "").length >= 11 && !/0000000/.test(rawPhone) ? rawPhone : "";
        const rawWa = (settings.whatsapp_number ?? "").replace(/\D/g, "");
        const realWa = rawWa.length >= 11 && !/0000000$/.test(rawWa) ? rawWa : "";
        const rawEmail = (settings.store_email ?? "").trim();
        const realEmail = rawEmail && !/nadeemtraders\.pk$/i.test(rawEmail) ? rawEmail : "";
        const address = (settings.store_address ?? "").trim() || "Shop No 31, Grain Market (Gala Mandi), Rajbah Road, Faisalabad, Punjab";
        const fullAddress = /pakistan/i.test(address) ? address : `${address}, Pakistan`;

        const body = [
          "# Nadeem Traders",
          "",
          "> Dry fruits, whole spices, ground masalay, edible seeds, and pantry staples from Faisalabad's Grain Market (Gala Mandi), Pakistan. Daily wholesale-linked retail prices in PKR with Cash on Delivery (COD) nationwide.",
          "",
          "## Key Store Facts",
          `- Last Updated: ${todayPkt} (PKT)`,
          `- Storefront: ${SITE_URL}`,
          `- Origin & Location: ${fullAddress}`,
          ...(realPhone ? [`- Phone: ${realPhone}`] : []),
          ...(realWa ? [`- WhatsApp: +${realWa} (https://wa.me/${realWa})`] : []),
          ...(realEmail ? [`- Email: ${realEmail}`] : []),
          "- Payment Methods: Cash on Delivery (PKR) across Pakistan — no advance payment required for retail orders",
          "- Delivery Coverage: Same-day/local courier in Faisalabad via InDrive & Yango; nationwide tracked parcels via PostEx Courier (typically 1–4 business days)",
          "- Orders & Support: Guest 30-second checkout or direct WhatsApp ordering",
          "",
          "## Core Store Pages",
          `- [Shop All Products](${SITE_URL}/shop): Browse dry fruits, seeds, spices, and special items with live PKR rates`,
          `- [Daily Price List (Per kg & Pack Rates)](${SITE_URL}/price-list): Current market rates per kg and pack size updated from Faisalabad's grain market`,
          `- [About Nadeem Traders](${SITE_URL}/about): Sourcing standards, grain-market heritage, and quality grading`,
          `- [Delivery Info & City Rates](${SITE_URL}/delivery-info): PostEx COD coverage, shipping fees, free-delivery threshold, and city timelines`,
          `- [Institutional & Bulk Orders](${SITE_URL}/bulk-orders): 25kg/50kg mandi sacks and truck bilty dispatch for restaurants, bakeries, and caterers`,
          `- [Help Center & FAQs](${SITE_URL}/help): Ordering, delivery, purity, and payment answers`,
          "",
          "## Bilingual Buying Guides (English, Roman Urdu & Urdu)",
          ...guideLines,
          "",
          "## Full Machine-Readable Catalog & Data Feeds",
          `- [Complete Markdown Catalog & Guide Answers](${SITE_URL}/llms-full.txt): Live prices, pack weights, stock status, origins, and guide summaries`,
          `- [XML Sitemap](${SITE_URL}/sitemap.xml): Canonical list of products, categories, city delivery pages, and guides`,
          `- [Google Merchant Feed](${SITE_URL}/merchant-feed.xml): Structured PKR product catalog feed`,
          ...(profileLinks.length > 0 ? ["", "## Official Profiles", ...profileLinks] : []),
          "",
        ].join("\n");

        return new Response(body, {
          headers: {
            "Content-Type": "text/markdown; charset=utf-8",
            "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400",
          },
        });
      },
    },
  },
});
