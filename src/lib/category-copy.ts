// Crawlable intro + FAQ per category, keyed by the category slug from getCategoryMeta.
export const CATEGORY_COPY: Record<string, { intro: string; faq: { q: string; a: string }[] }> = {
  "dry-fruits": {
    intro:
      "Buy dry fruits online in Pakistan at grain-market prices. Our badam (almonds), kaju (cashews), pista (pistachios), akhrot (walnuts) and kishmish (raisins) are hand-picked and cleaned in Faisalabad, packed in moisture-proof pouches, and delivered to your door with cash on delivery. Prices are updated daily from the market, so you pay what the mandi pays, not what the mall charges.",
    faq: [
      {
        q: "What is the price of dry fruits in Pakistan today?",
        a: "Prices change with the market. Each product page shows today's rate per pack size, updated daily from Faisalabad's grain market.",
      },
      {
        q: "Do you deliver dry fruits across Pakistan?",
        a: "Yes. Punjab orders usually arrive in 24–48 hours and the rest of Pakistan in 2–4 business days, with cash on delivery.",
      },
    ],
  },
  seeds: {
    intro:
      "Edible seeds for everyday health: kalonji (nigella), chia, flax (alsi), sonf (fennel), pumpkin and sunflower seeds. Every batch is cleaned, checked for purity and packed fresh in Faisalabad. Add them to breakfast, smoothies, roti or achar, and order online with cash on delivery anywhere in Pakistan.",
    faq: [
      {
        q: "Are your seeds pure and unadulterated?",
        a: "Yes. Seeds are sourced directly, triple-cleaned and packed without additives or polish.",
      },
      {
        q: "How should I store seeds?",
        a: "Keep them in an airtight jar in a cool, dry place away from sunlight to keep them fresh for months.",
      },
    ],
  },
  spices: {
    intro:
      "Ground spices (pisay huay masalay) made from whole spices: lal mirch (red chilli), haldi (turmeric), chilli flakes and more, with no colour or filler added. Fresh, aromatic and priced from the grain market, delivered across Pakistan with cash on delivery.",
    faq: [
      {
        q: "Do your ground spices contain added colour?",
        a: "No. We grind pure whole spices without artificial colour, starch or fillers.",
      },
      {
        q: "Can I order spices in bulk?",
        a: "Yes. Restaurants, caterers and shops can request a bulk quote from the Bulk Orders page.",
      },
    ],
  },
  "whole-spices": {
    intro:
      "Whole spices (sabut masalay) for real desi flavour: laung (cloves), elaichi (green and black cardamom), kali mirch (black pepper), zeera (cumin) and whole garam masala. Sourced from their best origins, cleaned and packed fresh in Faisalabad, delivered across Pakistan with cash on delivery.",
    faq: [
      {
        q: "Where do your whole spices come from?",
        a: "Each product lists its origin, for example cloves from Indonesia and green cardamom from Guatemala.",
      },
      {
        q: "Why buy whole spices instead of ground?",
        a: "Whole spices keep their aroma far longer. Grind small amounts as you cook for the strongest flavour.",
      },
    ],
  },
  "special-items": {
    intro:
      "Healthy pantry staples: rolled oats for a quick breakfast and ispaghol chilka (psyllium husk) for digestion, selected for quality and priced fairly. Order online and pay cash on delivery anywhere in Pakistan.",
    faq: [
      {
        q: "Are special items available all year?",
        a: "Some are seasonal. Out-of-stock items are marked on the product page, and you can ask about restocks on WhatsApp.",
      },
    ],
  },
};
