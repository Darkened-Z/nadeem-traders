import { createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { useState, useEffect, useCallback, type FormEvent } from "react";
import { Plus, Minus, Loader2, ChevronLeft, MapPin, ShieldCheck, Truck, Star, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import {
  getProductSeo,
  getProductReviews,
  getProductQuestions,
  submitReview,
  submitProductQuestion,
  recordRecentlyViewedDb,
  type ProductSeoData,
} from "../lib/actions";
import {
  breadcrumbJsonLd,
  commerceFromMatches,
  faqJsonLd,
  productJsonLd,
  toAbsoluteUrl,
  type StoreCommerce,
} from "../lib/structured-data";
import { cartStore, openCheckoutModal } from "../lib/cart-store";
import { getProductDetailInfo } from "../lib/product-descriptions";
import { guideForProduct } from "../lib/guides";
import {
  productOptions,
  optionView,
  productImageAlt,
  productPath,
  categoryPath,
  productIdFromParam,
  romanUrduName,
} from "../lib/catalog";
import { track } from "../lib/analytics";
import {
  StoreLayout,
  ProductRail,
  useStoreData,
  getCategoryMeta,
  addToBag,
  rateLink,
  orderLink,
  pricePerKg,
  cleanProductTitle,
} from "../components/store-layout";

function buildProductBuyerFaqs(
  product: {
    name: string;
    name_ur?: string | null;
    origin?: string | null;
    price?: number | null;
    weight?: string | null;
    options?: Array<{ name?: string; price?: number | null; weight?: string | null }>;
  },
  displayName: string,
  storageAdvice: string,
  commerce: StoreCommerce,
): Array<{ q: string; a: string }> {
  const alias = romanUrduName(displayName);
  const label = alias ? `${displayName} (${alias})` : displayName;
  const priced = (product.options ?? []).filter((o): o is { name?: string; price: number; weight?: string | null } => o.price != null);
  const lowest = priced.length > 0 ? priced.reduce((m, o) => (o.price < m.price ? o : m), priced[0]) : null;
  const price = lowest ? lowest.price : product.price;
  const weight = lowest?.weight ?? product.weight;
  const kg = price != null ? (/^\s*1\s*kg\s*$/i.test(weight ?? "") ? price : pricePerKg(price, weight)) : null;

  const faqs: Array<{ q: string; a: string }> = [];
  if (price != null) {
    faqs.push({
      q: `What is the price of ${label} in Pakistan today?`,
      a: `Today's rate at Nadeem Traders is Rs ${price.toLocaleString("en-PK")}${weight ? ` for ${weight}` : ""}${kg ? ` (Rs ${kg.toLocaleString("en-PK")} per kg)` : ""}${product.origin ? `, sourced from ${product.origin}` : ""}. Prices follow Faisalabad's grain market and update daily.`,
    });
  }
  if (product.origin) {
    faqs.push({
      q: `Where is ${label} sourced from and is it pure?`,
      a: `Our ${label} is sourced from ${product.origin} and packed directly from Faisalabad's Grain Market (Gala Mandi) with zero artificial colour, oil, or filler.`,
    });
  }
  if (storageAdvice) {
    faqs.push({
      q: `How should I store ${label} at home?`,
      a: storageAdvice,
    });
  }
  const feeText =
    commerce.deliveryFee === 0
      ? "Delivery is currently free across Pakistan."
      : `Standard shipping is Rs ${commerce.deliveryFee.toLocaleString("en-PK")}${commerce.freeDeliveryThreshold > 0 ? `, and orders of Rs ${commerce.freeDeliveryThreshold.toLocaleString("en-PK")} or more get free delivery` : ""}.`;
  faqs.push({
    q: `Is Cash on Delivery available for ${label} across Pakistan?`,
    a: `Yes. Orders ship with Cash on Delivery via PostEx Courier across Pakistan (1–4 business days) and same-day InDrive/Yango inside Faisalabad. ${feeText}`,
  });
  return faqs;
}

function buildProductHead(product: ProductSeoData | null | undefined, commerce: StoreCommerce) {
  if (!product) {
    const meta = [
      { title: "Product | Nadeem Traders" },
      { name: "description", content: "Asli maal, sahi daam. Cash on delivery across Pakistan." },
    ];
    if (product === null) meta.push({ name: "robots", content: "noindex" });
    return { meta };
  }
  const name = cleanProductTitle(product.name) || product.name;
  const alias = romanUrduName(name);
  const pricedOptions = product.options.filter((o): o is typeof o & { price: number } => o.price != null);
  const cheapest =
    pricedOptions.length > 0
      ? pricedOptions.reduce((min, o) => (o.price < min.price ? o : min), pricedOptions[0])
      : null;
  const lowestPrice = cheapest ? cheapest.price : product.price;
  const weight = cheapest?.weight ?? product.weight;
  const aliasParts = [alias, product.name_ur?.trim()].filter((part): part is string => Boolean(part));
  const nameWithBoth = aliasParts.length > 0 ? `${name} (${aliasParts.join(", ")})` : name;
  const nameWithAlias = alias ? `${name} (${alias})` : product.name_ur ? `${name} (${product.name_ur})` : name;
  const priceTail = lowestPrice != null ? `${weight ? `${weight} ` : ""}Rs ${lowestPrice.toLocaleString("en-PK")}` : "Buy Online";
  const fullTitle = `${nameWithBoth} Price – ${priceTail} (COD Pakistan)`;
  const compactUrduTitle = `${nameWithBoth} – ${priceTail} | Pakistan`;
  const baseAutoTitle =
    fullTitle.length <= 62
      ? fullTitle
      : compactUrduTitle.length <= 62
        ? compactUrduTitle
        : `${nameWithAlias} Price in Pakistan – ${priceTail}`;
  const autoTitle = baseAutoTitle.length <= 44 ? `${baseAutoTitle} | Nadeem Traders` : baseAutoTitle;
  const title = product.seo_title?.trim() || autoTitle;

  const suffix = "Cash on delivery across Pakistan.";
  const kg = lowestPrice != null ? pricePerKg(lowestPrice, weight) : null;
  const perKgLead = kg ? ` (Rs ${kg.toLocaleString("en-PK")} per kg)` : "";
  const priceLead =
    lowestPrice != null
      ? `${nameWithAlias}${product.name_ur ? ` ${product.name_ur}` : ""} price in Pakistan: Rs ${lowestPrice.toLocaleString("en-PK")}${weight ? ` for ${weight}` : ""}${perKgLead}${product.origin ? `, from ${product.origin}` : ""}.`
      : `Buy ${nameWithAlias}${product.origin ? ` from ${product.origin}` : ""} online in Pakistan.`;
  const info = getProductDetailInfo(product.name);
  const clean = (t: string) => t.trim().replace(/[.!]+$/, "");
  const tagline = clean(product.description || info.tagline);
  const room = 158 - priceLead.length - suffix.length - 2;
  // Whole tagline, its first clause, or a health/usage highlight: whichever reads complete and fits.
  const clippedCopy =
    [tagline, tagline.split(/\s[—–-]\s|;\s|,\s/)[0], ...info.healthHighlights, ...info.culinaryUses]
      .map((c) => clean(c.replace(/^✓\s*/, "")))
      .find((c) => c.length >= 25 && c.length <= room) ?? "";
  const autoDescription = [priceLead, clippedCopy ? `${clippedCopy}.` : "", suffix].filter(Boolean).join(" ");
  const description = product.seo_description?.trim() || autoDescription;

  const breadcrumbs = [{ name: "Home", path: "/" }];
  if (product.category_id != null && product.category_name) {
    breadcrumbs.push({ name: product.category_name, path: categoryPath({ name: product.category_name }) });
  }
  breadcrumbs.push({ name, path: productPath(product) });

  const ogImage =
    toAbsoluteUrl(product.options[0]?.image_url) ?? toAbsoluteUrl(product.image_url);
  const ogImageAlt = product.image_alt?.trim() || productImageAlt(product, product.options[0]?.name);

  const buyerFaqs = buildProductBuyerFaqs(product, name, info.storageAdvice, commerce);
  const answeredQuestions = product.questions
    .filter((q) => Boolean(q.answer && q.answer.trim()))
    .map((q) => ({ q: q.question, a: String(q.answer).trim() }));
  const allFaqs = [...answeredQuestions, ...buyerFaqs];

  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "product" },
      ...(ogImage
        ? [
            { property: "og:image", content: ogImage },
            { property: "og:image:alt", content: ogImageAlt },
            { name: "twitter:image", content: ogImage },
            { name: "twitter:image:alt", content: ogImageAlt },
          ]
        : []),
      ...(lowestPrice != null
        ? [
            { property: "product:price:amount", content: String(lowestPrice) },
            { property: "product:price:currency", content: "PKR" },
          ]
        : []),
      { "script:ld+json": productJsonLd(product, name, description, commerce) },
      { "script:ld+json": breadcrumbJsonLd(breadcrumbs) },
      ...(allFaqs.length > 0 ? [{ "script:ld+json": faqJsonLd(allFaqs) }] : []),
    ],
  };
}

export const Route = createFileRoute("/product/$productId")({
  loader: async ({ params }) => {
    const product = await getProductSeo({ data: { id: productIdFromParam(params.productId) } }).catch(() => undefined);
    if (product === null) throw notFound();
    if (product && `/product/${params.productId}` !== productPath(product)) {
      throw redirect({ href: productPath(product), statusCode: 301 });
    }
    return product;
  },
  staleTime: 5 * 60_000,
  head: ({ loaderData, matches }) => buildProductHead(loaderData, commerceFromMatches(matches)),
  component: ProductDetailsPage,
});

function ProductDetailsPage() {
  const { productId } = Route.useParams() as any;
  const seoProduct = Route.useLoaderData();
  const { categories, products, currentUser, isLoading, storeSettings } = useStoreData();
  const [qty, setQty] = useState(1);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const product = products.find((p) => p.id === productIdFromParam(productId)) || null;
  const classifications = productOptions(product);
  const [selectedVariant, setSelectedVariant] = useState(classifications[0]?.name || "");

  const relatedProducts = product
    ? products.filter((p) => p.category_id === product.category_id && p.id !== product.id).slice(0, 4)
    : [];

  useEffect(() => {
    if (!product) return;
    setQty(1);
    setSelectedVariant(classifications[0]?.name || "");
    setFailedSrc(null);
    recordRecentlyViewedDb({ data: { productId: product.id } }).catch(() => {});
    track("product_viewed", { product_id: product.id, product_name: product.name, category: product.category_name });
  }, [product?.id]);

  useEffect(() => {
    setFailedSrc(null);
  }, [selectedVariant]);

  if (isLoading && !product) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!product) {
    return (
      <StoreLayout categories={categories} products={products} currentUser={currentUser}>
        <div className="mx-auto max-w-lg px-4 py-24 text-center">
          <h1 className="font-display text-3xl font-semibold">Product Nahi Mila</h1>
          <Link
            to="/shop"
            className="mt-6 inline-block bg-foreground px-6 py-3 text-sm font-semibold text-background"
          >
            All products
          </Link>
        </div>
      </StoreLayout>
    );
  }

  const categoryColor = product.category_name ? getCategoryMeta(product.category_name).color : undefined;
  const displayName = product ? cleanProductTitle(product.name) : "";
  const details = getProductDetailInfo(displayName || product.name);
  const view = optionView(product, selectedVariant);
  const effectivePrice = view.price;
  const effectiveWeight = view.weight || "Standard Pack";
  const canBuy = !!product.stock && effectivePrice != null;
  const effectiveProduct = {
    ...product,
    name: displayName || product.name,
    price: effectivePrice,
    weight: effectiveWeight,
    image_url: view.image_url,
  };

  const imageSrc = view.image_url;
  const targetProduct = selectedVariant
    ? { ...effectiveProduct, name: `${displayName || product.name} (${selectedVariant})`, variant: selectedVariant }
    : effectiveProduct;

  const buyNow = () => {
    if (!canBuy) return;
    cartStore.addToCart(targetProduct, qty);
    openCheckoutModal();
  };

  return (
    <StoreLayout categories={categories} products={products} currentUser={currentUser}>
      <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-10">
        {product.category_id && (
          <Link
            to={(product.category_name ? categoryPath({ name: product.category_name }) : `/category/${product.category_id}`) as any}
            className="-ml-1 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ChevronLeft className="h-4 w-4" /> {product.category_name}
          </Link>
        )}

        <div className="mt-4 grid gap-6 md:grid-cols-2 md:gap-12">
          <div className="-mx-4 flex aspect-[4/3] items-center justify-center overflow-hidden bg-muted/40 sm:mx-0">
            {imageSrc && imageSrc !== failedSrc ? (
              imageSrc.startsWith("data:") ? (
                <img
                  src={imageSrc}
                  alt={seoProduct?.image_alt?.trim() || productImageAlt(product, selectedVariant)}
                  ref={(el) => {
                    if (el?.complete && el.naturalWidth === 0) setFailedSrc(imageSrc);
                  }}
                  onError={() => setFailedSrc(imageSrc)}
                  className="h-full w-full object-contain transition-opacity duration-300"
                />
              ) : (
                <picture key={imageSrc} className="h-full w-full">
                  <source
                    srcSet={imageSrc.replace(/\.jpe?g$/, ".webp")}
                    type="image/webp"
                  />
                  <img
                    src={imageSrc}
                    alt={seoProduct?.image_alt?.trim() || productImageAlt(product, selectedVariant)}
                    ref={(el) => {
                      if (el?.complete && el.naturalWidth === 0) setFailedSrc(imageSrc);
                    }}
                    onError={() => setFailedSrc(imageSrc)}
                    fetchPriority="high"
                    className="h-full w-full object-contain transition-opacity duration-300"
                  />
                </picture>
              )
            ) : (
              <div className="grid h-full w-full place-items-center">
                <img src="/logo-96.webp" alt="" className="h-24 w-24 object-contain opacity-60" />
              </div>
            )}
          </div>

          <div className="flex flex-col">
            {product.category_name && (
              <span className="text-sm font-semibold" style={{ color: categoryColor }}>
                {product.category_name}
              </span>
            )}
            <h1 className="mt-1 font-display text-4xl font-semibold leading-tight sm:text-5xl">{displayName || product.name}</h1>
            {product.name_ur && (
              <p lang="ur" dir="rtl" className="font-urdu mt-2 text-right text-2xl text-foreground/85 md:text-left">
                {product.name_ur}
              </p>
            )}
            <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
              {product.origin && (
                <div className="flex gap-1.5">
                  <dt className="text-muted-foreground">Origin</dt>
                  <dd className="font-semibold">{product.origin}</dd>
                </div>
              )}
              {view.weight && (
                <div className="flex gap-1.5">
                  <dt className="text-muted-foreground">Pack</dt>
                  <dd className="font-semibold">{view.weight}</dd>
                </div>
              )}
              <div className="flex gap-1.5">
                <dt className="text-muted-foreground">Payment</dt>
                <dd className="font-semibold">Cash on Delivery (Pakistan)</dd>
              </div>
            </dl>

            {classifications.length > 0 && (
              <div className="mt-5 border-y border-border py-4">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
                  <span>Classification / قسم منتخب کریں:</span>
                  <span className="font-semibold text-foreground">{selectedVariant}</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  {classifications.map((c) => {
                    const active = selectedVariant === c.name;
                    return (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => {
                          setSelectedVariant(c.name);
                          track("option_selected", { product_id: product.id, product_name: product.name, option: c.name, where: "product_page" });
                        }}
                        className={`flex flex-col items-center justify-center p-3 text-center border transition-all ${
                          active
                            ? "border-foreground bg-foreground text-background shadow-xs font-semibold"
                            : "border-border bg-card text-foreground hover:border-foreground/50"
                        }`}
                      >
                        <span className="text-sm font-semibold">{c.name}</span>
                        <span lang="ur" dir="rtl" className="font-urdu text-xs opacity-80 mt-0.5">
                          {c.name_ur}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Pricing & Cart Controls */}
            <div className="mt-5">
              <div className="flex items-baseline gap-3">
                <p className="font-display text-3xl sm:text-4xl font-semibold">
                  {effectivePrice != null ? `Rs. ${effectivePrice.toLocaleString()}` : "Rate Poochein"}
                </p>
                <span className="text-xs sm:text-sm text-muted-foreground font-medium">
                  / {effectiveWeight}
                </span>
              </div>
              {effectivePrice != null && pricePerKg(effectivePrice, effectiveWeight) != null && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Rs. {pricePerKg(effectivePrice, effectiveWeight)!.toLocaleString()} per kg · Cash on delivery
                </p>
              )}

              {effectivePrice != null ? (
                <>
                  <div className="mt-5 flex items-center gap-3">
                    <div className="inline-flex items-center border border-border bg-card">
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.max(1, q - 1))}
                        className="grid h-11 w-11 place-items-center hover:bg-muted transition-colors"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-10 text-center text-sm font-semibold">{qty}</span>
                      <button
                        type="button"
                        onClick={() => setQty((q) => q + 1)}
                        className="grid h-11 w-11 place-items-center hover:bg-muted transition-colors"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    {qty > 1 && (
                      <span className="text-sm text-muted-foreground font-medium">
                        Total: <strong className="text-foreground font-semibold">Rs. {(effectivePrice * qty).toLocaleString()}</strong>
                      </span>
                    )}
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => addToBag(targetProduct, qty)}
                      disabled={!canBuy}
                      className="h-12 border border-foreground bg-background text-sm font-semibold text-foreground transition-colors hover:bg-foreground hover:text-background disabled:opacity-40"
                    >
                      {product.stock ? "Add To Bag" : "Out Of Stock"}
                    </button>
                    <button
                      type="button"
                      onClick={buyNow}
                      disabled={!canBuy}
                      className="h-12 bg-foreground text-sm font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-40"
                    >
                      Buy Now
                    </button>
                  </div>
                  {canBuy && (
                    <a
                      href={orderLink(
                        {
                          name: cleanProductTitle(product.name) || product.name,
                          variant: selectedVariant || undefined,
                          weight: effectiveWeight,
                          qty,
                          price: effectivePrice,
                          url: `https://nadeemtraders.com${productPath(product)}`,
                        },
                        storeSettings.whatsapp_number,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex h-12 w-full items-center justify-center gap-2 bg-[#25D366] px-6 text-sm font-semibold text-[#0B3D1F] transition-opacity hover:opacity-90"
                    >
                      <MessageSquare className="h-4 w-4" />
                      Order on WhatsApp
                    </a>
                  )}
                </>
              ) : (
                <div className="mt-5">
                  <a
                    href={rateLink(product, selectedVariant || undefined, storeSettings.whatsapp_number)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-12 w-full items-center justify-center gap-2 bg-[#25D366] px-6 text-sm font-semibold text-[#0B3D1F] transition-opacity hover:opacity-90"
                  >
                    Ask Latest Rate on WhatsApp
                  </a>
                </div>
              )}
            </div>

            {/* Brand-Level Editorial Description */}
            <div className="mt-7 border-t border-border pt-6">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#C5A56E]">
                Product Overview &amp; Heritage
              </span>
              <p className="mt-2 text-sm sm:text-base font-serif italic text-foreground leading-relaxed border-l-2 border-[#C5A56E] pl-3">
                "{details.tagline}"
              </p>
              <p className="mt-3 text-xs sm:text-sm text-foreground/80 leading-relaxed font-light">
                {details.description}
              </p>
              {guideForProduct(product.id) && (
                <Link
                  to={`/guides/${guideForProduct(product.id)!.slug}` as any}
                  className="mt-3 block border border-border bg-muted/40 px-3.5 py-2.5 text-sm transition-colors hover:border-primary/50 hover:bg-muted/70"
                >
                  <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-primary">
                    Urdu Meaning, Benefits &amp; How to Use
                  </span>
                  <span className="mt-0.5 inline-block font-semibold text-foreground underline-offset-2 hover:underline">
                    {guideForProduct(product.id)!.title} →
                  </span>
                </Link>
              )}

              {/* Flavor Profile & Culinary Specs */}
              <div className="mt-5 space-y-4 rounded-xl border border-border bg-card/60 p-4 sm:p-5">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#C5A56E]" />
                    Flavor &amp; Texture Profile
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-muted-foreground pl-3.5">
                    {details.flavorProfile}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#C5A56E]" />
                    Culinary Uses &amp; Pairing Ideas
                  </h3>
                  <ul className="mt-1.5 space-y-1 pl-3.5 text-xs sm:text-sm text-muted-foreground list-disc list-inside">
                    {details.culinaryUses.map((use, idx) => (
                      <li key={idx} className="leading-relaxed">
                        {use}
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#C5A56E]" />
                    Key Health &amp; Nutrition Highlights
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-1.5 pl-3.5">
                    {details.healthHighlights.map((hl, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center rounded-md border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground"
                      >
                        ✓ {hl}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="border-t border-border/80 pt-3 text-[11px] text-muted-foreground pl-3.5">
                  <strong className="text-foreground">Storage Advice:</strong> {details.storageAdvice}
                </div>
              </div>

              {/* Trust & Dispatch Guarantees */}
              <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-xs">
                <div className="flex items-start gap-2 rounded-lg border border-border/80 bg-muted/30 p-2.5">
                  <ShieldCheck className="h-4 w-4 text-[#C5A56E] shrink-0 mt-0.5" />
                  <div>
                    <strong className="block font-semibold text-foreground">100% Purity</strong>
                    <span className="text-[11px] text-muted-foreground">Unadulterated source.</span>
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-lg border border-border/80 bg-muted/30 p-2.5">
                  <Truck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="block font-semibold text-foreground">Nationwide COD</strong>
                    <span className="text-[11px] text-muted-foreground">PostEx Courier dispatch.</span>
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-lg border border-border/80 bg-muted/30 p-2.5">
                  <MapPin className="h-4 w-4 text-foreground shrink-0 mt-0.5 fill-foreground" />
                  <div>
                    <strong className="block font-semibold text-foreground">In Faisalabad</strong>
                    <span className="text-[11px] text-muted-foreground">inDrive &amp; Yango doorstep.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {(() => {
          const commerce: StoreCommerce = {
            deliveryFee: Number(storeSettings.delivery_fee ?? 250) || 0,
            freeDeliveryThreshold: Number(storeSettings.free_delivery_threshold ?? 3000) || 0,
          };
          const rateRows =
            classifications.filter((c) => c.price != null).length > 0
              ? classifications
                  .filter((c) => c.price != null)
                  .map((c) => ({
                    label: c.name,
                    weight: c.weight || product.weight || "Standard",
                    price: Number(c.price),
                  }))
              : product.price != null
                ? [{ label: displayName || product.name, weight: product.weight || "Standard", price: Number(product.price) }]
                : [];
          const buyerFaqs = buildProductBuyerFaqs(
            { ...product, options: classifications },
            displayName || product.name,
            details.storageAdvice,
            commerce,
          );
          return (
            <section className="mt-12 grid gap-8 border-t border-border pt-8 lg:grid-cols-12">
              {rateRows.length > 0 && (
                <div className="lg:col-span-5">
                  <h2 className="font-display text-2xl font-semibold">
                    {displayName || product.name} Price in Pakistan
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Live Grain Market Faisalabad rates ·{" "}
                    <Link to="/price-list" className="font-semibold text-primary underline-offset-2 hover:underline">
                      View full price list
                    </Link>
                  </p>
                  <div className="mt-4 overflow-x-auto rounded-lg border border-border">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-border bg-muted/50 text-[11px] uppercase tracking-wider text-muted-foreground">
                        <tr>
                          <th className="px-3 py-2">Option / Pack</th>
                          <th className="px-3 py-2 text-right">Price</th>
                          <th className="px-3 py-2 text-right">Per kg</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border bg-card">
                        {rateRows.map((row) => {
                          const kg = /^\s*1\s*kg\s*$/i.test(row.weight) ? row.price : pricePerKg(row.price, row.weight);
                          return (
                            <tr key={`${row.label}-${row.weight}`}>
                              <td className="px-3 py-2.5 font-medium text-foreground">
                                {row.label} <span className="text-muted-foreground">({row.weight})</span>
                              </td>
                              <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                                Rs {row.price.toLocaleString("en-PK")}
                              </td>
                              <td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">
                                {kg != null ? `Rs ${kg.toLocaleString("en-PK")}` : "—"}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
              <div className={rateRows.length > 0 ? "lg:col-span-7" : "lg:col-span-12"}>
                <h2 className="font-display text-2xl font-semibold">Quick Answers &amp; FAQs</h2>
                <div className="mt-4 space-y-4">
                  {buyerFaqs.map((f) => (
                    <div key={f.q} className="rounded-lg border border-border bg-card/60 p-4">
                      <h3 className="text-sm font-semibold text-foreground">{f.q}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{f.a}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          );
        })()}

        <ProductFeedbackSection
          productId={product.id}
          currentUser={currentUser}
          initialReviews={seoProduct?.reviews}
          initialQuestions={seoProduct?.questions}
        />

        {relatedProducts.length > 0 && (
          <div className="mt-14 border-t border-border pt-8">
            <h2 className="font-display text-3xl font-semibold">Isse Bhi Try Karo</h2>
            <div className="mt-6">
              <ProductRail products={relatedProducts} />
            </div>
          </div>
        )}
      </div>
    </StoreLayout>
  );
}

interface PublicProductReview {
  id: number;
  user_name?: string | null;
  rating: number;
  comment?: string | null;
  admin_reply?: string | null;
}

interface PublicProductQuestion {
  id: number;
  author_name: string;
  question: string;
  answer?: string | null;
}

function ProductFeedbackSection({
  productId,
  currentUser,
  initialReviews,
  initialQuestions,
}: {
  productId: number;
  currentUser: { name?: string | null } | null;
  initialReviews?: PublicProductReview[];
  initialQuestions?: PublicProductQuestion[];
}) {
  const [reviews, setReviews] = useState<PublicProductReview[]>(initialReviews ?? []);
  const [questions, setQuestions] = useState<PublicProductQuestion[]>(initialQuestions ?? []);
  const [loading, setLoading] = useState(!initialReviews && !initialQuestions);
  const [qForm, setQForm] = useState({ authorName: currentUser?.name || "", question: "" });
  const [askingQ, setAskingQ] = useState(false);
  const [rForm, setRForm] = useState({ rating: 5, comment: "" });
  const [submittingR, setSubmittingR] = useState(false);

  const load = useCallback(async () => {
    try {
      const [rev, qa] = await Promise.all([
        getProductReviews({ data: { productId } }).catch(() => []),
        getProductQuestions({ data: { productId } }).catch(() => []),
      ]);
      setReviews((Array.isArray(rev) ? rev : []) as unknown as PublicProductReview[]);
      setQuestions((Array.isArray(qa) ? qa : []) as unknown as PublicProductQuestion[]);
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    setReviews(initialReviews ?? []);
    setQuestions(initialQuestions ?? []);
    void load();
  }, [load, initialReviews, initialQuestions]);

  useEffect(() => {
    const name = currentUser?.name;
    if (!name) return;
    setQForm((prev) => (prev.authorName ? prev : { ...prev, authorName: name }));
  }, [currentUser?.name]);

  const handleAsk = async (e: FormEvent) => {
    e.preventDefault();
    setAskingQ(true);
    try {
      await submitProductQuestion({
        data: { productId, authorName: qForm.authorName, question: qForm.question },
      });
      toast.success("Question received! It will appear here once our team answers it.");
      setQForm((prev) => ({ ...prev, question: "" }));
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not submit question");
    } finally {
      setAskingQ(false);
    }
  };

  const handleReview = async (e: FormEvent) => {
    e.preventDefault();
    setSubmittingR(true);
    try {
      await submitReview({ data: { productId, rating: rForm.rating, comment: rForm.comment } });
      toast.success("Thank you! Your review will appear after a quick check.");
      setRForm({ rating: 5, comment: "" });
      await load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not submit review");
    } finally {
      setSubmittingR(false);
    }
  };

  return (
    <section id="reviews" className="mt-14 scroll-mt-24 border-t border-border pt-8 grid gap-10 md:grid-cols-2">
      <div>
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-2xl font-semibold">Customer Reviews ({reviews.length})</h2>
        </div>

        {loading ? (
          <p className="mt-4 text-xs text-muted-foreground">Loading reviews...</p>
        ) : reviews.length === 0 ? (
          <p className="mt-4 text-xs text-muted-foreground">No reviews yet. Be the first to review after trying this product.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {reviews.map((r) => (
              <div key={r.id} className="rounded-lg border border-border bg-card p-4 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground">{r.user_name || "Customer"}</span>
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: 5 }, (_, idx) => (
                      <Star key={idx} className={`h-3.5 w-3.5 ${idx < Number(r.rating) ? "fill-amber-400 text-amber-400" : "text-muted"}`} />
                    ))}
                  </div>
                </div>
                {r.comment && <p className="text-foreground/85 leading-relaxed">{r.comment}</p>}
                {r.admin_reply && (
                  <div className="rounded bg-muted/60 border-l-2 border-primary px-3 py-2 text-[11px] text-foreground/90">
                    <strong className="text-primary">Nadeem Traders Reply:</strong> {r.admin_reply}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {currentUser ? (
          <form onSubmit={handleReview} className="mt-5 rounded-lg border border-border bg-card/60 p-4 space-y-3">
            <p className="text-xs font-semibold text-foreground">Write a review</p>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRForm((prev) => ({ ...prev, rating: star }))}
                  className="p-0.5"
                  aria-label={`Rate ${star} stars`}
                >
                  <Star className={`h-4 w-4 ${star <= rForm.rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40"}`} />
                </button>
              ))}
            </div>
            <textarea
              rows={2}
              required
              placeholder="Share quality, freshness, or packaging feedback..."
              value={rForm.comment}
              onChange={(e) => setRForm((prev) => ({ ...prev, comment: e.target.value }))}
              className="w-full rounded border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={submittingR}
              className="bg-foreground px-4 py-2 text-xs font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {submittingR ? "Submitting..." : "Post Review"}
            </button>
          </form>
        ) : (
          <p className="mt-4 text-[11px] text-muted-foreground">
            Reviews come from verified buyers after delivery.
          </p>
        )}
      </div>

      <div>
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-primary" />
          <h2 className="font-display text-2xl font-semibold">Questions &amp; Answers ({questions.length})</h2>
        </div>

        {loading ? (
          <p className="mt-4 text-xs text-muted-foreground">Loading questions...</p>
        ) : questions.length === 0 ? (
          <p className="mt-4 text-xs text-muted-foreground">No questions yet. Ask about origin, bulk rates, or packaging below.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {questions.map((qa) => (
              <div key={qa.id} className="rounded-lg border border-border bg-card p-4 text-xs space-y-2">
                <p className="font-semibold text-foreground">Q: {qa.question}</p>
                <p className="text-[11px] text-muted-foreground">Asked by {qa.author_name}</p>
                {qa.answer ? (
                  <p className="rounded bg-muted/60 border-l-2 border-primary px-3 py-2 text-foreground/90">
                    <strong className="text-primary">A:</strong> {qa.answer}
                  </p>
                ) : (
                  <p className="text-[11px] italic text-muted-foreground">Awaiting reply from our store team.</p>
                )}
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleAsk} className="mt-5 rounded-lg border border-border bg-card/60 p-4 space-y-3">
          <p className="text-xs font-semibold text-foreground">Ask a question</p>
          <input
            type="text"
            required
            placeholder="Your name"
            value={qForm.authorName}
            onChange={(e) => setQForm((prev) => ({ ...prev, authorName: e.target.value }))}
            className="w-full rounded border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
          />
          <textarea
            rows={2}
            required
            minLength={5}
            placeholder="Ask about crop year, packaging weight, or wholesale rate..."
            value={qForm.question}
            onChange={(e) => setQForm((prev) => ({ ...prev, question: e.target.value }))}
            className="w-full rounded border border-border bg-background px-3 py-2 text-xs text-foreground outline-none focus:border-primary"
          />
          <button
            type="submit"
            disabled={askingQ}
            className="border border-foreground px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-foreground hover:text-background disabled:opacity-50"
          >
            {askingQ ? "Sending..." : "Submit Question"}
          </button>
        </form>
      </div>
    </section>
  );
}
