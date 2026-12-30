import type { ProductSeoData } from "./actions";
import { productPath } from "./catalog";

export const SITE_URL = "https://nadeemtraders.com";

export type HeadMetaEntry = {
  title?: string;
  name?: string;
  property?: string;
  content?: string;
  "script:ld+json"?: Record<string, unknown>;
};

export function pageMeta(
  title: string,
  description: string,
  schemas: Array<Record<string, unknown>> = [],
): HeadMetaEntry[] {
  return [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    ...schemas.map((s) => ({ "script:ld+json": s })),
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

export function organizationJsonLd(
  settings?: {
    store_phone?: string;
    store_email?: string;
    whatsapp_number?: string;
    google_business_url?: string;
    social_facebook?: string;
    social_instagram?: string;
    social_youtube?: string;
  } | null,
) {
  const phone = settings?.store_phone?.replace(/[^\d+]/g, "") ?? "";
  const realPhone = phone.length >= 11 && !/0000000$/.test(phone);
  const email =
    settings?.store_email && !/nadeemtraders\.pk$/.test(settings.store_email) ? settings.store_email : undefined;
  const sameAs = [
    settings?.google_business_url,
    settings?.social_facebook,
    settings?.social_instagram,
    settings?.social_youtube,
  ]
    .map((u) => (u ?? "").trim())
    .filter((u) => /^https?:\/\//i.test(u));
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: "Nadeem Traders",
    alternateName: BRAND_ALTERNATE_NAMES,
    description:
      "Wholesale-grade dry fruits, whole spices, ground masalay, and edible seeds sourced through Faisalabad's Grain Market (Gala Mandi), delivered with Cash on Delivery across Pakistan.",
    url: SITE_URL,
    logo: `${SITE_URL}/LOGO.png`,
    ...(sameAs.length > 0 ? { sameAs: [...new Set(sameAs)] } : {}),
    address: {
      "@type": "PostalAddress",
      streetAddress: "Shop No 31, Grain Market (Gala Mandi), Rajbah Road",
      addressLocality: "Faisalabad",
      addressRegion: "Punjab",
      addressCountry: "PK",
    },
    ...(realPhone || email
      ? {
          contactPoint: {
            "@type": "ContactPoint",
            contactType: "customer service",
            areaServed: "PK",
            availableLanguage: ["en", "ur"],
            ...(realPhone ? { telephone: phone } : {}),
            ...(email ? { email } : {}),
          },
        }
      : {}),
    hasMerchantReturnPolicy: RETURN_POLICY,
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: "Nadeem Traders",
    alternateName: BRAND_ALTERNATE_NAMES,
    url: SITE_URL,
    publisher: { "@id": `${SITE_URL}/#organization` },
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
    parentOrganization: { "@id": `${SITE_URL}/#organization` },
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
      streetAddress: "Shop No 31, Grain Market (Gala Mandi), Rajbah Road",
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

function quantitativeWeight(weight?: string | null) {
  const m = weight?.match(/(\d+(?:\.\d+)?)\s*(kg|kilo|g|gm|gms|gram|grams)\b/i);
  if (!m) return undefined;
  return {
    "@type": "QuantitativeValue",
    value: Number(m[1]),
    unitCode: /^k/i.test(m[2]) ? "KGM" : "GRM",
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

  const additionalProperty = [
    ...(product.name_ur
      ? [{ "@type": "PropertyValue", name: "Urdu Name", value: product.name_ur }]
      : []),
    ...(product.origin
      ? [{ "@type": "PropertyValue", name: "Origin", value: product.origin }]
      : []),
  ];
  const baseWeight = quantitativeWeight(product.weight);
  const sellerRef = { "@id": `${SITE_URL}/#organization` };

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${productUrl}#product`,
    name: displayName,
    ...(product.name_ur ? { alternateName: product.name_ur } : {}),
    image: imageField,
    description,
    sku: String(product.id),
    url: productUrl,
    ...(product.category_name ? { category: product.category_name } : {}),
    ...(product.origin ? { countryOfOrigin: { "@type": "Country", name: product.origin } } : {}),
    ...(baseWeight ? { weight: baseWeight } : {}),
    ...(additionalProperty.length > 0 ? { additionalProperty } : {}),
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
          name: o.weight ? `${o.name} (${o.weight})` : o.name,
          price: o.price,
          priceCurrency: "PKR",
          availability,
          url: productUrl,
          seller: sellerRef,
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
      seller: sellerRef,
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

  const writtenReviews = (product.reviews ?? [])
    .filter((r) => Boolean(r.comment && r.comment.trim()))
    .slice(0, 5);
  if (writtenReviews.length > 0) {
    schema.review = writtenReviews.map((r) => ({
      "@type": "Review",
      author: { "@type": "Person", name: r.user_name || "Verified Customer" },
      reviewRating: {
        "@type": "Rating",
        ratingValue: r.rating,
        bestRating: 5,
        worstRating: 1,
      },
      reviewBody: r.comment,
    }));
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
    "@id": `${SITE_URL}${a.path}#article`,
    headline: a.title,
    description: a.description,
    image: toAbsoluteUrl(a.image),
    datePublished: a.published,
    dateModified: a.updated,
    inLanguage: ["en", "ur"],
    mainEntityOfPage: `${SITE_URL}${a.path}`,
    speakable: {
      "@type": "SpeakableSpecification",
      cssSelector: ["h1", "[data-speakable='true']"],
    },
    author: { "@id": `${SITE_URL}/#organization`, "@type": "Organization", name: "Nadeem Traders", url: SITE_URL },
    publisher: {
      "@id": `${SITE_URL}/#organization`,
      "@type": "Organization",
      name: "Nadeem Traders",
      logo: { "@type": "ImageObject", url: `${SITE_URL}/LOGO.png` },
    },
  };
}

export function priceListDatasetJsonLd(dateModified: string, itemCount: number) {
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    "@id": `${SITE_URL}/price-list#dataset`,
    name: "Daily Dry Fruits, Seeds & Spices Price List in Pakistan (PKR)",
    description: `Current retail pack and per-kg rates (${dateModified} PKT) sourced from Grain Market (Gala Mandi), Faisalabad across ${itemCount} active products.`,
    url: `${SITE_URL}/price-list`,
    dateModified,
    inLanguage: ["en", "ur"],
    spatialCoverage: { "@type": "Country", name: "Pakistan" },
    creator: { "@id": `${SITE_URL}/#organization`, "@type": "Organization", name: "Nadeem Traders", url: SITE_URL },
  };
}

export function priceListWebPageJsonLd(dateModified: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${SITE_URL}/price-list#webpage`,
    name: "Dry Fruits, Seeds & Spices Price per kg in Pakistan Today",
    url: `${SITE_URL}/price-list`,
    dateModified,
    inLanguage: ["en", "ur"],
    isPartOf: { "@id": `${SITE_URL}/#website` },
    mainEntity: { "@id": `${SITE_URL}/price-list#dataset` },
    speakable: {
      "@type": "SpeakableSpecification",
      cssSelector: ["h1", "[data-speakable='true']"],
    },
  };
}

export function faqJsonLd(faq: Array<{ q: string; a: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}
