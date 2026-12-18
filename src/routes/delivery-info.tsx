import { createFileRoute, Link } from "@tanstack/react-router";
import { Truck, ShieldCheck, MapPin, Clock } from "lucide-react";
import { breadcrumbJsonLd, commerceFromMatches, faqJsonLd, pageMeta, type StoreCommerce } from "../lib/structured-data";
import { cityDeliveryList, cityDeliveryPath, feeLabel } from "../lib/city-delivery";
import { StoreLayout, useStoreData } from "../components/store-layout";

function deliveryFaqs(commerce: StoreCommerce) {
  const fee = Math.max(0, commerce.deliveryFee);
  const threshold = Math.max(0, commerce.freeDeliveryThreshold);
  return [
    {
      q: "How long does Nadeem Traders take to deliver in Pakistan?",
      a: "Orders confirmed before 2:00 PM PKT ship the same day from Faisalabad. Punjab cities typically receive parcels within 24 to 48 hours via PostEx Courier, while Karachi, Islamabad, KPK, and other cities take 2 to 4 business days. Local Faisalabad orders go out via InDrive or Yango.",
    },
    {
      q: "What are the delivery charges and free-delivery limit?",
      a:
        fee === 0
          ? "Standard retail delivery is currently free across Pakistan."
          : `Standard shipping across Pakistan is Rs. ${fee.toLocaleString()}${threshold > 0 ? `, and orders of Rs. ${threshold.toLocaleString()} or more qualify for free Cash on Delivery` : ""}.`,
    },
    {
      q: "Is advance payment required?",
      a: "No advance payment is required for retail orders. You inspect the sealed parcel and pay in cash (PKR) at your doorstep.",
    },
  ];
}

export const Route = createFileRoute("/delivery-info")({
  head: ({ matches }) => {
    const commerce = commerceFromMatches(matches);
    return {
      meta: pageMeta(
        "Delivery Information & Charges across Pakistan — Nadeem Traders",
        "PostEx Cash on Delivery rates, dispatch cutoffs, free-delivery limits, and InDrive/Yango Faisalabad doorstep delivery timelines.",
        [
          breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Delivery Info", path: "/delivery-info" }]),
          faqJsonLd(deliveryFaqs(commerce)),
        ],
      ),
    };
  },
  component: DeliveryInfoPage,
});

function DeliveryInfoPage() {
  const { categories, products, currentUser, storeSettings } = useStoreData();
  const fee = Math.max(0, Number(storeSettings.delivery_fee) || 0);
  const threshold = Math.max(0, Number(storeSettings.free_delivery_threshold) || 0);
  const cities = cityDeliveryList(storeSettings);

  return (
    <StoreLayout categories={categories} products={products} currentUser={currentUser}>
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 space-y-10">
        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-widest text-primary">
            Delivery
          </span>
          <h1 className="font-display text-3xl font-bold text-foreground">
            Delivery via PostEx Courier
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl">
            Nadeem Traders partners with <strong>PostEx Courier</strong> to provide fast, tracked Cash on Delivery (COD) across every city and town in Pakistan.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {[
            {
              icon: Truck,
              title: "PostEx Courier Logistics",
              desc: "Automated booking and door-to-door tracking with instant SMS notifications upon dispatch.",
            },
            {
              icon: MapPin,
              title: "Faisalabad Local Delivery",
              desc: "Within Faisalabad we deliver through InDrive or Yango — straight from our shop to your door.",
            },
            {
              icon: Clock,
              title: "Dispatch Timelines",
              desc: "Orders confirmed before 2:00 PM ship same day. Punjab deliveries in 24–48 hours; nationwide in 2–4 business days.",
            },
            {
              icon: ShieldCheck,
              title: "Moisture-Sealed Packing",
              desc: "Spices, dry fruits, seeds, and special items are heat-sealed in moisture-barrier food-grade pouches for transit protection.",
            },
          ].map((c) => {
            const Icon = c.icon;
            return (
              <div key={c.title} className="rounded-2xl border border-border bg-card p-6 shadow-soft space-y-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-lg font-bold text-foreground">{c.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{c.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-soft">
          <div className="border-b border-border bg-muted/50 px-6 py-4">
            <h3 className="font-display text-base font-bold text-foreground">
              Standard Shipping Tariff Schedule
            </h3>
          </div>
          <div className="divide-y divide-border text-xs">
            <div className="grid grid-cols-3 px-6 py-3.5 font-semibold text-muted-foreground">
              <span>Order Tier</span>
              <span>Delivery Window</span>
              <span>Shipping Fee</span>
            </div>
            {threshold > 0 && (
              <div className="grid grid-cols-3 px-6 py-3.5">
                <span className="font-semibold text-foreground">Orders Above Rs. {threshold.toLocaleString()}</span>
                <span>1–3 Business Days</span>
                <span className="font-mono font-bold text-primary">FREE</span>
              </div>
            )}
            <div className="grid grid-cols-3 px-6 py-3.5">
              <span className="font-semibold text-foreground">
                {threshold > 0 ? `Standard Retail (Under Rs. ${threshold.toLocaleString()})` : "Standard Retail Orders"}
              </span>
              <span>1–3 Business Days</span>
              <span className="font-mono font-semibold">{fee === 0 ? "FREE" : `Rs. ${fee.toLocaleString()}`}</span>
            </div>
            <div className="grid grid-cols-3 px-6 py-3.5">
              <span className="font-semibold text-foreground">Bulk Sacks (25kg–50kg+)</span>
              <span>2–5 Business Days (Bilty / Freight)</span>
              <span className="font-mono font-semibold">Calculated by Weight & City</span>
            </div>
          </div>
        </div>

        {cities.length > 0 && (
          <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-soft">
            <div className="border-b border-border bg-muted/50 px-6 py-4">
              <h2 className="font-display text-base font-bold text-foreground">Delivery by city</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Cities not listed pay the standard fee{fee > 0 ? ` of Rs. ${fee.toLocaleString()}` : ""}.
              </p>
            </div>
            <div className="divide-y divide-border text-xs">
              <div className="grid grid-cols-3 px-6 py-3.5 font-semibold text-muted-foreground">
                <span>City</span>
                <span>Delivery Time</span>
                <span>Fee</span>
              </div>
              {cities.map((c) => (
                <div key={c.slug} className="grid grid-cols-3 px-6 py-3.5">
                  <Link to={cityDeliveryPath(c) as any} className="font-semibold text-foreground underline-offset-2 hover:underline">
                    {c.city}
                  </Link>
                  <span>{c.days || "—"}</span>
                  <span className="font-mono font-semibold">{feeLabel(c.fee)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-border bg-card p-6 shadow-soft space-y-4">
          <h2 className="font-display text-xl font-bold text-foreground">Delivery FAQs</h2>
          <div className="space-y-4">
            {deliveryFaqs({ deliveryFee: fee, freeDeliveryThreshold: threshold }).map((f) => (
              <div key={f.q} className="border-t border-border/70 pt-3 first:border-t-0 first:pt-0">
                <h3 className="text-sm font-semibold text-foreground">{f.q}</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{f.a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </StoreLayout>
  );
}
