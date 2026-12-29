import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Banknote, ChevronLeft, Clock, PackageCheck, Truck } from "lucide-react";
import { getStoreSettings } from "../lib/actions";
import { cityDeliveryList, cityDeliveryPath, cityFaq, feeLabel } from "../lib/city-delivery";
import { breadcrumbJsonLd, faqJsonLd } from "../lib/structured-data";
import { StoreLayout, ModernProductCard, useStoreData } from "../components/store-layout";

export const Route = createFileRoute("/delivery/$city")({
  loader: async ({ params }) => {
    const cities = cityDeliveryList(await getStoreSettings());
    const city = cities.find((c) => c.slug === params.city);
    if (!city) throw notFound();
    return { city, others: cities.filter((c) => c.slug !== city.slug) };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const { city: c } = loaderData;
    const title = `Dry Fruits & Spices Delivery in ${c.city} (COD Rates)`;
    const parts = [
      c.fee === 0 ? "free delivery" : `delivery ${feeLabel(c.fee)}`,
      c.days,
      c.threshold > 0 && c.fee > 0 ? `free over Rs. ${c.threshold.toLocaleString()}` : "",
    ].filter(Boolean);
    const description = `Order pure badam, akhrot, pista, kalonji, chia seeds & spices online in ${c.city} at Faisalabad Gala Mandi rates with Cash on Delivery: ${parts.join(", ")}.`;
    const ogImage = "https://nadeemtraders.com/categories/dry-fruits.jpg";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:image", content: ogImage },
        { name: "twitter:image", content: ogImage },
        { "script:ld+json": faqJsonLd(cityFaq(c)) },
        {
          "script:ld+json": breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Delivery", path: "/delivery-info" },
            { name: c.city, path: cityDeliveryPath(c) },
          ]),
        },
      ],
    };
  },
  component: CityDeliveryPage,
});

function CityDeliveryPage() {
  const { city: c, others } = Route.useLoaderData();
  const { categories, products, currentUser } = useStoreData();
  const popular = products.slice(0, 8);
  const facts = [
    { icon: Truck, label: "Delivery fee", value: feeLabel(c.fee) },
    ...(c.days ? [{ icon: Clock, label: "Delivery time", value: c.days }] : []),
    ...(c.threshold > 0 && c.fee > 0
      ? [{ icon: PackageCheck, label: "Free delivery", value: `Orders over Rs. ${c.threshold.toLocaleString()}` }]
      : []),
    { icon: Banknote, label: "Payment", value: "Cash on delivery" },
  ];

  return (
    <StoreLayout categories={categories} products={products} currentUser={currentUser}>
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <Link to="/delivery-info" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ChevronLeft className="h-4 w-4" /> Delivery info
        </Link>
        <h1 className="mt-4 font-display text-3xl font-semibold leading-tight sm:text-5xl">
          Dry fruits &amp; spices delivered in {c.city}
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-foreground/90">
          {c.local
            ? `We are based in ${c.city}, so orders here go straight from our shop to your door through inDrive or Yango.`
            : `Order online and we ship to your door in ${c.city} through PostEx Courier, with tracking.`}{" "}
          Pay cash when the parcel arrives.
        </p>

        <div
          data-speakable="true"
          className="mt-5 rounded-sm border-l-4 border-primary bg-muted/60 px-4 py-3 text-sm leading-relaxed text-foreground"
        >
          <strong className="font-semibold text-primary">Quick answer ({c.city} delivery):</strong>{" "}
          Nadeem Traders delivers fresh dry fruits, seeds, and whole spices from Faisalabad&apos;s Grain Market (Gala
          Mandi) to {c.city} via {c.local ? "inDrive / Yango same-day rider" : "PostEx Courier with tracking"}. Shipping
          is {feeLabel(c.fee)}
          {c.days ? ` (${c.days})` : ""}
          {c.threshold > 0 && c.fee > 0 ? `, free on orders over Rs. ${c.threshold.toLocaleString()}` : ""}, with Cash
          on Delivery across {c.city}.
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {facts.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.label} className="rounded-sm border border-border bg-card p-4">
                <Icon className="h-5 w-5 text-primary" />
                <p className="mt-2 text-xs text-muted-foreground">{f.label}</p>
                <p className="text-sm font-semibold">{f.value}</p>
              </div>
            );
          })}
        </div>

        {popular.length > 0 && (
          <section className="mt-12">
            <h2 className="font-display text-2xl font-semibold">Popular in {c.city}</h2>
            <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-4 sm:gap-x-5">
              {popular.map((p) => (
                <ModernProductCard key={p.id} product={p} />
              ))}
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-5 text-sm font-medium">
              <Link to="/shop" className="underline underline-offset-4">
                See all products
              </Link>
              <Link to="/price-list" className="text-primary underline underline-offset-4">
                Today&apos;s price list per kg in Pakistan
              </Link>
              <Link to="/guides" className="text-muted-foreground hover:text-foreground underline underline-offset-4">
                Urdu &amp; English buying guides
              </Link>
            </div>
          </section>
        )}

        <section className="mt-12 border-t border-border pt-8">
          <h2 className="font-display text-2xl font-semibold">How ordering to {c.city} works</h2>
          <ol className="mt-4 list-decimal space-y-2 pl-5 text-base leading-relaxed text-foreground/90">
            <li>Add products to your cart and choose {c.city} at checkout.</li>
            <li>We confirm your order and pack it in sealed, food-grade pouches.</li>
            <li>
              {c.local ? "A rider brings it from our shop." : "PostEx delivers it to your address."}
              {c.days ? ` Usual delivery time: ${c.days}.` : ""}
            </li>
            <li>Pay cash at your door.</li>
          </ol>
        </section>

        <section className="mt-12 border-t border-border pt-8">
          <h2 className="font-display text-2xl font-semibold">Questions</h2>
          <div className="mt-4 space-y-5">
            {cityFaq(c).map((f) => (
              <div key={f.q}>
                <h3 className="font-semibold">{f.q}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
              </div>
            ))}
          </div>
        </section>

        {others.length > 0 && (
          <section className="mt-12 border-t border-border pt-8">
            <h2 className="text-sm font-semibold">We also deliver to</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {others.map((o) => (
                <Link
                  key={o.slug}
                  to="/delivery/$city"
                  params={{ city: o.slug }}
                  className="rounded-sm border border-border px-3 py-1.5 text-sm hover:bg-muted"
                >
                  {o.city}
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </StoreLayout>
  );
}
