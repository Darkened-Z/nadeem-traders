export type StoreSettings = {
  whatsapp_number: string;
  announcement_text: string;
  delivery_fee: string;
  free_delivery_threshold: string;
  store_phone: string;
  store_email: string;
  store_address: string;
  hero_eyebrow: string;
  hero_title: string;
  hero_subtitle: string;
  hero_primary_cta: string;
  hero_secondary_cta: string;
  wholesale_band_title: string;
  wholesale_band_subtitle: string;
  wholesale_band_highlight: string;
  wholesale_band_cta: string;
  featured_category_ids: string;
  trending_product_ids: string;
};

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  whatsapp_number: "923000000000",
  announcement_text:
    "100% Purity Guaranteed · Apka Trusted Stop · Fast Doorstep Delivery via PostEx Courier",
  delivery_fee: "250",
  free_delivery_threshold: "3000",
  store_phone: "+92 300 0000000",
  store_email: "info@nadeemtraders.pk",
  store_address: "Gala Mandi, Pakistan",
  hero_eyebrow: "Apka Trusted Stop",
  hero_title: "Good Food Starts With Good Ingredients.",
  hero_subtitle:
    "Dry Fruits, Seeds Aur Masalay — Duniya Bhar Se Chun Kar, Aapke Kitchen Tak. 100% Purity, Zero Milawat.",
  hero_primary_cta: "Shop Now",
  hero_secondary_cta: "Categories",
  wholesale_band_title: "Need Larger Quantities?",
  wholesale_band_subtitle: "For larger quantities or custom quotations, you can contact us directly —",
  wholesale_band_highlight: "Jitna Zyada Saman, Utna Behtar Rate.",
  wholesale_band_cta: "Contact For Quotation",
  featured_category_ids: "",
  trending_product_ids: "",
};

export function parseCsvIds(raw?: string | null): number[] {
  return (raw ?? "")
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n > 0);
}

export function sanitizeWhatsappNumber(raw?: string | null): string {
  const digits = (raw ?? "").replace(/[^\d]/g, "");
  return digits || DEFAULT_STORE_SETTINGS.whatsapp_number;
}

export function calculateDeliveryFee(
  subtotal: number,
  settings: Pick<StoreSettings, "delivery_fee" | "free_delivery_threshold">,
): number {
  if (subtotal <= 0) return 0;
  const fee = Math.max(0, Number(settings.delivery_fee) || 0);
  if (fee === 0) return 0;
  const threshold = Math.max(0, Number(settings.free_delivery_threshold) || 0);
  if (threshold > 0 && subtotal >= threshold) return 0;
  return fee;
}
