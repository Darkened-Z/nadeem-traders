import { slugify } from "./catalog";
import { parseCityRates, type CityRate, type StoreSettings } from "./store-settings";

export type CityDeliveryInfo = CityRate & { slug: string; threshold: number; local: boolean };

const DEFAULT_DELIVERY_CITIES: Array<{ city: string; days: string }> = [
  { city: "Faisalabad", days: "Same day (2–4 hours)" },
  { city: "Lahore", days: "1–2 business days" },
  { city: "Karachi", days: "2–4 business days" },
  { city: "Islamabad", days: "1–2 business days" },
  { city: "Rawalpindi", days: "1–2 business days" },
  { city: "Multan", days: "1–2 business days" },
  { city: "Gujranwala", days: "1–2 business days" },
  { city: "Sialkot", days: "1–2 business days" },
  { city: "Peshawar", days: "2–3 business days" },
  { city: "Hyderabad", days: "2–4 business days" },
];

export function cityDeliveryList(
  settings: Partial<Pick<StoreSettings, "delivery_fee" | "free_delivery_threshold" | "city_delivery_rates">>,
): CityDeliveryInfo[] {
  const defaultFee = Math.max(0, Number(settings.delivery_fee ?? 250) || 0);
  const threshold = Math.max(0, Number(settings.free_delivery_threshold ?? 3000) || 0);
  const configured = parseCityRates(settings.city_delivery_rates);

  const bySlug = new Map<string, CityRate>();
  for (const d of DEFAULT_DELIVERY_CITIES) {
    bySlug.set(slugify(d.city), { city: d.city, fee: defaultFee, days: d.days });
  }
  for (const c of configured) {
    const slug = slugify(c.city);
    if (slug) bySlug.set(slug, c);
  }

  return Array.from(bySlug.entries())
    .map(([slug, r]) => ({ ...r, slug, threshold, local: slug === "faisalabad" }))
    .filter((r) => r.slug);
}

export const cityDeliveryPath = (city: { city: string }) => `/delivery/${slugify(city.city)}`;

export function feeLabel(fee: number) {
  return fee === 0 ? "Free" : `Rs. ${fee.toLocaleString()}`;
}

export function cityFaq(c: CityDeliveryInfo) {
  const faq = [
    {
      q: `How much is dry fruits and spices delivery to ${c.city}?`,
      a:
        c.fee === 0
          ? `Delivery to ${c.city} is free.`
          : `Standard delivery to ${c.city} costs ${feeLabel(c.fee)}${c.threshold > 0 ? `, and it is free on orders of Rs. ${c.threshold.toLocaleString()} or more` : ""}.`,
    },
    {
      q: `Can I pay cash on delivery in ${c.city}?`,
      a: `Yes. Every retail order to ${c.city} is 100% Cash on Delivery in PKR — you inspect the sealed parcel and pay the rider at your doorstep with zero advance payment.`,
    },
    {
      q: `How are dry fruits and spices packed for delivery to ${c.city}?`,
      a: `Every order is cleaned and heat-sealed in food-grade moisture-barrier pouches at our Faisalabad Grain Market hub before dispatch${c.local ? " via InDrive or Yango" : " via PostEx Courier"} so nuts, seeds, and spices arrive crisp and aromatic.`,
    },
  ];
  if (c.days) {
    faq.splice(1, 0, {
      q: `How long does delivery from Faisalabad to ${c.city} take?`,
      a: `Orders confirmed before 2:00 PM PKT dispatch the same business day. Usual delivery time to ${c.city} is ${c.days}.`,
    });
  }
  return faq;
}
