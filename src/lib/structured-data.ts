import type { ProductSeoData } from "./actions";
import { productPath } from "./catalog";

export const SITE_URL = "https://nadeemtraders.com";

export function pageMeta(title: string, description: string) {
  return [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
  ];
}

export function toAbsoluteUrl(pathOrUrl?: string | null): string | undefined {
  if (!pathOrUrl) return undefined;
  const trimmed = pathOrUrl.trim();
  if (!trimmed || trimmed.startsWith("data:")) return undefined;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;
  return `${SITE_URL}${trimmed.startsWith("/") ? "" : "/"}${trimmed}`;
}

const BRAND_ALTERNATE_NAMES = ["Nadeem Trader", "ندیم ٹریڈرز", "nadeemtraders.com"];

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: "Nadeem Traders",
    alternateName: BRAND_ALTERNATE_NAMES,
    url: SITE_URL,
    logo: `${SITE_URL}/LOGO.png`,
    hasMerchantReturnPolicy: RETURN_POLICY,
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Nadeem Traders",
    alternateName: BRAND_ALTERNATE_NAMES,
    url: SITE_URL,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/shop?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function breadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  };
}

export type StoreCommerce = { deliveryFee: number; freeDeliveryThreshold: number };

// Mirrors the refund policy: report problems within 24 hours for a free replacement or refund.
const RETURN_POLICY = {
  "@type": "MerchantReturnPolicy",
  applicableCountry: "PK",
  returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
  merchantReturnDays: 1,
  returnMethod: "https://schema.org/ReturnByMail",
  returnFees: "https://schema.org/FreeReturn",
};

function shippingDetails(price: number, commerce: StoreCommerce) {
  const free = commerce.freeDeliveryThreshold > 0 && price >= commerce.freeDeliveryThreshold;
  return {
    "@type": "OfferShippingDetails",
    shippingRate: { "@type": "MonetaryAmount", value: free ? 0 : commerce.deliveryFee, currency: "PKR" },
    shippingDestination: { "@type": "DefinedRegion", addressCountry: "PK" },
    deliveryTime: {
      "@type": "ShippingDeliveryTime",
      handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" },
      transitTime: { "@type": "QuantitativeValue", minValue: 1, maxValue: 4, unitCode: "DAY" },
    },
  };
}

export function storeJsonLd(settings: { store_phone?: string; store_email?: string; store_address?: string } | null) {
  const phone = settings?.store_phone?.replace(/[^\d+]/g, "") ?? "";
  const realPhone = phone.length >= 11 && !/0000000$/.test(phone);
  const email = settings?.store_email && !/nadeemtraders\.pk$/.test(settings.store_email) ? settings.store_email : undefined;
  return {
    "@context": "https://schema.org",
    "@type": "Store",
    "@id": `${SITE_URL}/#store`,
    name: "Nadeem Traders",
    url: SITE_URL,
    logo: `${SITE_URL}/LOGO.png`,
    image: `${SITE_URL}/og-default.jpg`,
    description: "Dry fruits, spices, whole spices and edible seeds from Faisalabad's grain market, delivered across Pakistan with cash on delivery.",
    priceRange: "Rs 200 – Rs 5,000",
    currenciesAccepted: "PKR",
    paymentAccepted: "Cash on delivery",
    areaServed: { "@type": "Country", name: "Pakistan" },
    address: {
      "@type": "PostalAddress",
      streetAddress: "Grain Market",
      addressLocality: "Faisalabad",
      addressRegion: "Punjab",
      addressCountry: "PK",
    },
    ...(realPhone ? { telephone: phone } : {}),
    ...(email ? { email } : {}),
    hasMerchantReturnPolicy: RETURN_POLICY,
  };
}

export function itemListJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      url: `${SITE_URL}${item.path}`,
    })),
  };
}

export function productJsonLd(
  product: ProductSeoData,
  displayName: string,
  description: string,
  commerce: StoreCommerce,
) {
  const productUrl = `${SITE_URL}${productPath(product)}`;
  const availability =
    product.stock === false ? "https://schema.org/OutOfStock" : "https://schema.org/InStock";

  const optionImages = product.options
    .map((o) => toAbsoluteUrl(o.image_url))
    .filter((u): u is string => !!u);
  const mainImage = toAbsoluteUrl(product.image_url);
  const uniqueImages = [...new Set([...optionImages, ...(mainImage ? [mainImage] : [])])];
  const imageField =
    uniqueImages.length > 1 ? uniqueImages : uniqueImages[0] ?? `${SITE_URL}/LOGO.png`;

  const schema: {
    "@context": string;
    "@type": string;
    name: string;
    image: string | string[];
    description: string;
    sku: string;
    url: string;
    brand: { "@type": string; name: string };
    offers?: Record<string, unknown>;
    aggregateRating?: Record<string, unknown>;
  } = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: displayName,
    image: imageField,
    description,
    sku: String(product.id),
    url: productUrl,
    brand: {
      "@type": "Brand",
      name: "Nadeem Traders",
    },
  };

  if (product.options.length > 0) {
    const priced = product.options.filter(
      (o): o is typeof o & { price: number } => o.price != null,
    );
    if (priced.length > 0) {
      const prices = priced.map((o) => o.price);
      schema.offers = {
        "@type": "AggregateOffer",
        lowPrice: Math.min(...prices),
        highPrice: Math.max(...prices),
        offerCount: priced.length,
        priceCurrency: "PKR",
        offers: priced.map((o) => ({
          "@type": "Offer",
          name: o.name,
          price: o.price,
          priceCurrency: "PKR",
          availability,
          url: productUrl,
          shippingDetails: shippingDetails(o.price, commerce),
          hasMerchantReturnPolicy: RETURN_POLICY,
        })),
      };
    }
  } else if (product.price != null) {
    schema.offers = {
      "@type": "Offer",
      price: product.price,
      priceCurrency: "PKR",
      availability,
      url: productUrl,
      shippingDetails: shippingDetails(product.price, commerce),
      hasMerchantReturnPolicy: RETURN_POLICY,
    };
  }

  // Only real, approved customer reviews, so Google can show stars without risking a manual action.
  if (product.rating) {
    schema.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: product.rating.average,
      reviewCount: product.rating.count,
      bestRating: 5,
      worstRating: 1,
    };
  }

  return schema;
}

type MatchLike = { routeId?: string; loaderData?: unknown };

export function settingsFromMatches(matches: ReadonlyArray<MatchLike>) {
  const root = matches.find((m) => m.routeId === "__root__")?.loaderData as
    | { catalog?: { settings?: Record<string, string> | null } | null }
    | undefined;
  return root?.catalog?.settings ?? null;
}

export function commerceFromMatches(matches: ReadonlyArray<MatchLike>): StoreCommerce {
  const s = settingsFromMatches(matches);
  return {
    deliveryFee: Number(s?.delivery_fee ?? 250) || 0,
    freeDeliveryThreshold: Number(s?.free_delivery_threshold ?? 3000) || 0,
  };
}

export function articleJsonLd(a: { title: string; description: string; path: string; image: string; published: string; updated: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: a.title,
    description: a.description,
    image: toAbsoluteUrl(a.image),
    datePublished: a.published,
    dateModified: a.updated,
    mainEntityOfPage: `${SITE_URL}${a.path}`,
    author: { "@type": "Organization", name: "Nadeem Traders", url: SITE_URL },
    publisher: { "@type": "Organization", name: "Nadeem Traders", logo: { "@type": "ImageObject", url: `${SITE_URL}/LOGO.png` } },
  };
}

export function faqJsonLd(faq: Array<{ q: string; a: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}
