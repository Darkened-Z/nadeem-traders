import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck, Scale, Truck, MessageSquare, ArrowRight, MapPin } from "lucide-react";
import { breadcrumbJsonLd, faqJsonLd, organizationJsonLd, pageMeta, settingsFromMatches, SITE_URL } from "../lib/structured-data";
import { StoreLayout, useStoreData } from "../components/store-layout";

const ABOUT_FAQS = [
  {
    q: "Where is Nadeem Traders located?",
    a: "Nadeem Traders sources directly through Faisalabad's Grain Market (Gala Mandi) in Punjab, Pakistan, and delivers nationwide via PostEx Courier plus local InDrive and Yango riders inside Faisalabad.",
  },
  {
    q: "How are prices on Nadeem Traders updated?",
    a: "Retail pack and per-kg rates track wholesale grain-market movements and are updated daily in PKR across our product pages and daily price list.",
  },
  {
    q: "Do you sell pure, unmixed spices and dry fruits?",
    a: "Yes. Every batch is cleaned, graded by origin (such as Changa Manga turmeric, Syrian kalonji, Afghan raisins, and Iranian pistachios), and sealed in moisture-barrier food-grade packaging before dispatch.",
  },
  {
    q: "Do I have to pay in advance?",
    a: "No. Retail orders across Pakistan are 100% Cash on Delivery — you inspect the sealed parcel and pay in PKR upon arrival. Damaged or mismatched items reported within 24 hours qualify for free replacement or refund.",
  },
];

export const Route = createFileRoute("/about")({
  head: ({ matches }) => ({
    meta: pageMeta(
      "About Nadeem Traders — Grain Market (Gala Mandi), Faisalabad",
      "Learn how Nadeem Traders sources pure dry fruits, spices, whole masalay, and seeds from Faisalabad's Grain Market with daily PKR rates and Cash on Delivery across Pakistan.",
      [
        {
          "@context": "https://schema.org",
          "@type": "AboutPage",
          url: `${SITE_URL}/about`,
          name: "About Nadeem Traders",
          mainEntity: { "@id": `${SITE_URL}/#organization` },
        },
        organizationJsonLd(settingsFromMatches(matches)),
        breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "About Us", path: "/about" }]),
        faqJsonLd(ABOUT_FAQS),
      ],
    ),
  }),
  component: AboutPage,
});

function AboutPage() {
  const { categories, products, currentUser } = useStoreData();

  return (
    <StoreLayout categories={categories} products={products} currentUser={currentUser}>
      <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14 space-y-12">
        <header className="space-y-4">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-primary">
            <MapPin className="h-3.5 w-3.5" /> Shop No 31, Grain Market (Gala Mandi), Rajbah Road, Faisalabad
          </span>
          <h1 className="font-display text-3xl font-semibold leading-tight sm:text-5xl">
            About Nadeem Traders: Pure Pantry Staples Straight From Faisalabad&apos;s Grain Market
          </h1>
          <p className="text-base leading-relaxed text-foreground/90" data-speakable="true">
            Nadeem Traders (<span lang="ur" className="font-urdu">ندیم ٹریڈرز</span>) supplies households, restaurants,
            and institutional kitchens across Pakistan with batch-graded dry fruits, edible seeds, whole spices, and
            pure ground masalay at transparent daily market rates — with Cash on Delivery and zero advance payment.
          </p>
        </header>

        <section className="grid gap-5 sm:grid-cols-2">
          {[
            {
              icon: Scale,
              title: "Daily Grain Market Pricing",
              body: "Instead of inflated supermarket markups, our pack and per-kg rates track Faisalabad's Gala Mandi trading rates in PKR — published openly on our live price list.",
            },
            {
              icon: ShieldCheck,
              title: "Origin-Graded & Moisture Sealed",
              body: "Each lot is cleaned and sealed in food-grade moisture-barrier pouches before shipping, with clear product origins across Pakistani farms and trusted import lots.",
            },
            {
              icon: Truck,
              title: "PostEx Nationwide + Local Dispatch",
              body: "Confirmed retail orders before 2:00 PM PKT ship same day via PostEx Courier across Pakistan (1–4 business days), and local Faisalabad parcels dispatch directly via InDrive or Yango.",
            },
            {
              icon: MessageSquare,
              title: "Direct Support & 24-Hour Protection",
              body: "Shop without logging in, ask lot or bulk questions on product pages or WhatsApp, and report any weight or transit issue within 24 hours for a free replacement or refund.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-2xl border border-border bg-card p-6 shadow-soft space-y-2.5">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="font-display text-xl font-semibold">{item.title}</h2>
                <p className="text-sm leading-relaxed text-muted-foreground">{item.body}</p>
              </div>
            );
          })}
        </section>

        <section className="rounded-2xl border border-border bg-muted/40 p-6 space-y-3">
          <h2 className="font-display text-2xl font-semibold">How We Write Our Ingredient Guides</h2>
          <p className="text-sm leading-relaxed text-foreground/90">
            Our bilingual English and Urdu guides explain traditional Pakistani household uses, safe soaking and daily
            serving sizes, kitchen purity tests, and storage advice. Every guide links back to live stock and includes
            clear cautions for allergies, pregnancy, or medication interactions.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link to="/price-list" className="inline-flex items-center gap-1.5 rounded-xl bg-foreground px-4 py-2 text-xs font-semibold text-background hover:opacity-90">
              See Today&apos;s Price List <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link to="/guides" className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold hover:border-foreground">
              Browse Urdu &amp; English Guides
            </Link>
            <Link to="/bulk-orders" className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-4 py-2 text-xs font-semibold hover:border-foreground">
              Request Bulk / Mandi Quote
            </Link>
          </div>
        </section>

        <section className="border-t border-border pt-8 space-y-4">
          <h2 className="font-display text-2xl font-semibold">Frequently Asked Questions</h2>
          <div className="space-y-4">
            {ABOUT_FAQS.map((f) => (
              <div key={f.q} className="rounded-xl border border-border bg-card p-5 space-y-1.5">
                <h3 className="font-semibold text-sm text-foreground">{f.q}</h3>
                <p className="text-xs sm:text-sm leading-relaxed text-muted-foreground">{f.a}</p>
              </div>
            ))}
          </div>
        </section>
      </article>
    </StoreLayout>
  );
}
