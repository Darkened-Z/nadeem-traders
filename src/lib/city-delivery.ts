import { slugify } from "./catalog";
import { parseCityRates, type CityRate, type StoreSettings } from "./store-settings";

export type CityDeliveryInfo = CityRate & { slug: string; threshold: number; local: boolean };

export function cityDeliveryList(
  settings: Pick<StoreSettings, "free_delivery_threshold"> & { city_delivery_rates?: string },
): CityDeliveryInfo[] {
  const threshold = Math.max(0, Number(settings.free_delivery_threshold) || 0);
  return parseCityRates(settings.city_delivery_rates)
    .map((r) => ({ ...r, slug: slugify(r.city), threshold, local: slugify(r.city) === "faisalabad" }))
    .filter((r) => r.slug);
}

export const cityDeliveryPath = (city: { city: string }) => `/delivery/${slugify(city.city)}`;

export function feeLabel(fee: number) {
  return fee === 0 ? "Free" : `Rs. ${fee.toLocaleString()}`;
}

export function cityFaq(c: CityDeliveryInfo) {
  const faq = [
    {
      q: `How much is delivery to ${c.city}?`,
      a:
        c.fee === 0
          ? `Delivery to ${c.city} is free.`
          : `Delivery to ${c.city} costs ${feeLabel(c.fee)}${c.threshold > 0 ? `, and it is free on orders of Rs. ${c.threshold.toLocaleString()} or more` : ""}.`,
    },
    {
      q: `Can I pay cash on delivery in ${c.city}?`,
      a: `Yes. Every order to ${c.city} is cash on delivery, so you pay the rider when your parcel arrives.`,
    },
  ];
  if (c.days) faq.splice(1, 0, { q: `How long does delivery to ${c.city} take?`, a: `Usual delivery time to ${c.city}: ${c.days}.` });
  return faq;
}
