export type StoreSettings = {
  whatsapp_number: string;
  announcement_text: string;
  delivery_fee: string;
  free_delivery_threshold: string;
  city_delivery_rates: string;
  store_phone: string;
  store_email: string;
  store_address: string;
  google_business_url: string;
  social_facebook: string;
  social_instagram: string;
  social_youtube: string;
  hero_eyebrow: string;
  hero_title: string;
  hero_subtitle: string;
  hero_primary_cta: string;
  hero_secondary_cta: string;
  temp_hero_image: string;
  temp_hero_expires_at: string;
  temp_hero_href: string;
  temp_hero_label: string;
  wholesale_band_title: string;
  wholesale_band_subtitle: string;
  wholesale_band_highlight: string;
  wholesale_band_cta: string;
  featured_category_ids: string;
  trending_product_ids: string;
  postex_pickup_address_code: string;
};

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  whatsapp_number: "923397002925",
  announcement_text:
    "100% Purity Guaranteed · Apka Trusted Stop · Fast Doorstep Delivery via PostEx Courier",
  delivery_fee: "250",
  free_delivery_threshold: "3000",
  city_delivery_rates: "[]",
  store_phone: "+92 339 7002925",
  store_email: "nadeemtrader243@gmail.com",
  store_address: "Shop No 31, Grain Market (Gala Mandi), Rajbah Road, Faisalabad, Punjab",
  google_business_url: "",
  social_facebook: "",
  social_instagram: "",
  social_youtube: "",
  hero_eyebrow: "Apka Trusted Stop",
  hero_title: "Good Food Starts With Good Ingredients.",
  hero_subtitle:
    "Dry Fruits, Seeds Aur Masalay — Duniya Bhar Se Chun Kar, Aapke Kitchen Tak. 100% Purity, Zero Milawat.",
  hero_primary_cta: "Shop Now",
  hero_secondary_cta: "Categories",
  temp_hero_image: "",
  temp_hero_expires_at: "",
  temp_hero_href: "/shop",
  temp_hero_label: "",
  wholesale_band_title: "Need Larger Quantities?",
  wholesale_band_subtitle: "For larger quantities or custom quotations, you can contact us directly —",
  wholesale_band_highlight: "Jitna Zyada Saman, Utna Behtar Rate.",
  wholesale_band_cta: "Contact For Quotation",
  featured_category_ids: "",
  trending_product_ids: "",
  postex_pickup_address_code: "",
};

export function parseCsvIds(raw?: string | null): number[] {
  return (raw ?? "")
    .split(",")
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isInteger(n) && n > 0);
}

export function isTempHeroActive(
  settings: Partial<Pick<StoreSettings, "temp_hero_image" | "temp_hero_expires_at">> | null | undefined,
  now = Date.now(),
): boolean {
  const img = (settings?.temp_hero_image ?? "").trim();
  if (!img) return false;
  const exp = (settings?.temp_hero_expires_at ?? "").trim();
  if (!exp) return true;
  const expMs = Date.parse(exp);
  if (!Number.isFinite(expMs)) return false;
  return expMs > now;
}

export function sanitizeWhatsappNumber(raw?: string | null): string {
  const digits = (raw ?? "").replace(/[^\d]/g, "");
  return digits || DEFAULT_STORE_SETTINGS.whatsapp_number;
}

export type CityRate = { city: string; fee: number; days: string };

// Stored as JSON in the city_delivery_rates setting; bad rows are dropped rather than breaking checkout.
export function parseCityRates(raw?: string | null): CityRate[] {
  try {
    const rows = JSON.parse(raw || "[]");
    if (!Array.isArray(rows)) return [];
    const seen = new Set<string>();
    return rows
      .map((r) => ({
        city: String(r?.city ?? "").trim().slice(0, 60),
        fee: Math.max(0, Math.round(Number(r?.fee) || 0)),
        days: String(r?.days ?? "").trim().slice(0, 30),
      }))
      .filter((r) => {
        const key = r.city.toLowerCase();
        if (!r.city || seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  } catch {
    return [];
  }
}

export function findCityRate(rates: CityRate[], city?: string | null): CityRate | null {
  const key = (city ?? "").trim().toLowerCase();
  return key ? (rates.find((r) => r.city.toLowerCase() === key) ?? null) : null;
}

export function calculateDeliveryFee(
  subtotal: number,
  settings: Pick<StoreSettings, "delivery_fee" | "free_delivery_threshold"> & { city_delivery_rates?: string },
  city?: string | null,
): number {
  if (subtotal <= 0) return 0;
  const cityRate = findCityRate(parseCityRates(settings.city_delivery_rates), city);
  const fee = cityRate ? cityRate.fee : Math.max(0, Number(settings.delivery_fee) || 0);
  if (fee === 0) return 0;
  const threshold = Math.max(0, Number(settings.free_delivery_threshold) || 0);
  if (threshold > 0 && subtotal >= threshold) return 0;
  return fee;
}
