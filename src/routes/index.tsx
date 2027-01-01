import { createFileRoute, Link } from "@tanstack/react-router";
import { Fragment, useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Copy, MapPin, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { organizationJsonLd, settingsFromMatches, storeJsonLd, websiteJsonLd } from "../lib/structured-data";
import {
  StoreLayout,
  ProductRail,
  CategoryRail,
  CategorySection,
  SectionHeader,
  useStoreData,
  useStoreSettings,
  stagger,
} from "../components/store-layout";
import { isTempHeroActive, parseCsvIds, sanitizeWhatsappNumber } from "../lib/store-settings";

export const Route = createFileRoute("/")({
  head: ({ matches }) => ({
    meta: [
      { title: "Nadeem Traders – Dry Fruits, Spices & Seeds in Pakistan" },
      {
        name: "description",
        content:
          "Buy dry fruits, spices and seeds online from Faisalabad's grain market. Asli maal, sahi daam: daily rates and cash on delivery across Pakistan.",
      },
      {
        property: "og:title",
        content: "Nadeem Traders – Dry Fruits, Spices & Seeds in Pakistan",
      },
      { "script:ld+json": organizationJsonLd(settingsFromMatches(matches)) },
      { "script:ld+json": websiteJsonLd() },
      { "script:ld+json": storeJsonLd(settingsFromMatches(matches)) },
    ],
    links: [
      {
        rel: "preload",
        as: "image",
        href: "/hero/slide-1-mobile.webp",
        type: "image/webp",
        media: "(max-width: 640px)",
      },
      {
        rel: "preload",
        as: "image",
        href: "/hero/slide-1.webp",
        type: "image/webp",
        media: "(min-width: 641px)",
      },
    ],
  }),
  component: HomePage,
});

const STEPS = [
  { title: "Bag Mein Daalo", body: "Jo Chahiye, Add Dabao. Koi Account, Koi Login Nahi." },
  { title: "Order Place Karo", body: "Naam, Number, Address — Bas 30 Second Ka Kaam." },
  { title: "No Prepayment, No Dhoka", body: "Advance Mein Ek Rupaya Nahi. Paise Sirf Delivery Pe." },
];

function HomePage() {
  const { categories, products, currentUser } = useStoreData();
  const settings = useStoreSettings();

  const featuredCatIds = parseCsvIds(settings.featured_category_ids);
  const featuredCategories = featuredCatIds.length
    ? featuredCatIds
        .map((id) => categories.find((c) => Number(c.id) === id))
        .filter((c): c is (typeof categories)[number] => Boolean(c))
    : categories;

  const customTrendingIds = parseCsvIds(settings.trending_product_ids);
  const trending = customTrendingIds.length
    ? customTrendingIds
        .map((id) => products.find((p) => Number(p.id) === id))
        .filter((p): p is (typeof products)[number] => Boolean(p))
    : categories
        .map((c) => products.find((p) => p.category_id === c.id))
        .filter(Boolean);

  const categoryRows = categories
    .map((c) => ({ category: c, items: products.filter((p) => p.category_id === c.id) }))
    .filter((row) => row.items.length > 0);

  return (
    <StoreLayout categories={categories} products={products} currentUser={currentUser}>
      <Hero />

      <div className="border-b border-border bg-card/40">
        <ul className="mx-auto grid max-w-7xl grid-cols-3 divide-x divide-border px-1 sm:px-6">
          <li data-reveal style={stagger(0)} className="px-3 py-3.5 sm:px-5 sm:first:pl-0">
            <strong className="block text-[13px] font-semibold leading-tight sm:text-sm">Cash On Delivery</strong>
            <span className="block text-xs text-muted-foreground sm:text-sm">Pay At Doorstep</span>
          </li>

          <li data-reveal style={stagger(1)} className="px-3 py-3.5 sm:px-5">
            <strong className="block text-[13px] font-semibold leading-tight sm:text-sm">Across Pakistan</strong>
            <span className="block text-xs text-muted-foreground sm:text-sm">All Cities &amp; Towns</span>
          </li>

          <li data-reveal style={stagger(2)} className="px-3 py-3.5 sm:px-5">
            <strong className="inline-flex items-center gap-1.5 text-[13px] font-semibold leading-tight sm:text-sm">
              <span>In Faisalabad</span>
              <MapPin className="h-3.5 w-3.5 fill-foreground text-foreground shrink-0" />
            </strong>
            <div className="mt-1.5 flex items-center gap-2 flex-wrap">
              <img src="/logos/indrive.svg" alt="inDrive" loading="lazy" decoding="async" className="h-4 sm:h-5 w-auto object-contain" />
              <img src="/logos/yango.svg" alt="Yango" loading="lazy" decoding="async" className="h-4 sm:h-5 w-auto object-contain" />
            </div>
          </li>
        </ul>
      </div>

      <NewYearOfferBanner />

      <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:space-y-16 sm:px-6 sm:py-14">
        <section>
          <SectionHeader title="Shop By Category" subtitle="Apna Section Chuno." href="/categories" />
          <CategoryRail categories={featuredCategories.length > 0 ? featuredCategories : categories} />
        </section>

        <TrendingSection products={trending} />
      </div>

      {categoryRows.map(({ category, items }, idx) => (
        <Fragment key={category.id}>
          <CategorySection category={category} items={items} />
          {idx === 1 && <WhatsAppBand />}
        </Fragment>
      ))}

      <OrderSteps />
    </StoreLayout>
  );
}

function TrendingSection({ products }: { products: any[] }) {
  const railRef = useRef<HTMLDivElement>(null);
  return (
    <section>
      <SectionHeader
        title="Trending"
        subtitle="Jo Sab Le Ja Rahe Hain."
        href="/shop"
        showSwipeHint
        onScrollLeft={() => railRef.current?.scrollBy({ left: -340, behavior: "smooth" })}
        onScrollRight={() => railRef.current?.scrollBy({ left: 340, behavior: "smooth" })}
      />
      <ProductRail products={products} railRef={railRef} />
    </section>
  );
}

const STEP_IMAGES = ["/hero/slide-1.webp", "/hero/slide-2.webp", "/hero/slide-5.webp"];

// Both variants are server-rendered and CSS picks one, so phones never flash the tall dark showcase
// while waiting for JavaScript to swap it out.
function OrderSteps() {
  return (
    <>
      <StepsSimple />
      <StepsShowcase />
    </>
  );
}

function StepsShowcase() {
  const containerRef = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      if (rect.height === 0) return;
      const headerH = window.innerWidth >= 640 ? 64 : 56;
      const travel = rect.height - (window.innerHeight - headerH);
      const p = Math.min(1, Math.max(0, (headerH - rect.top) / travel));
      el.style.setProperty("--p", p.toFixed(4));
      STEPS.forEach((_, i) => {
        el.style.setProperty(`--s${i}`, Math.min(1, Math.max(0, p * STEPS.length - i)).toFixed(4));
      });
      setStep(Math.min(STEPS.length - 1, Math.floor(p * STEPS.length)));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  const current = STEPS[step];

  return (
    <section ref={containerRef} className="relative hidden h-[320vh] bg-[#141311] text-white md:motion-safe:block" aria-label="Order Kaise Karein?">
      <div className="sticky top-14 h-[calc(100svh-3.5rem)] overflow-hidden sm:top-16 sm:h-[calc(100svh-4rem)]">
        {STEP_IMAGES.map((src, i) => (
          <img
            key={src}
            src={src}
            alt=""
            loading="lazy"
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${i === step ? "opacity-100" : "opacity-0"}`}
            style={{ transform: "scale(calc(1.02 + var(--p, 0) * 0.18))" }}
          />
        ))}
        <div className="absolute inset-0 bg-[#141311]/75" />

        <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-between px-4 py-8 sm:px-6 sm:py-12">
          <div>
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-display text-3xl font-semibold sm:text-5xl">Order Kaise Karein?</h2>
              <span className="hidden shrink-0 text-sm font-semibold text-[#E6CE9C] sm:inline">3 Steps. Bas.</span>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-2">
              {STEPS.map((s, i) => (
                <span key={s.title} className="block h-1 bg-white/20">
                  <span
                    className="block h-full origin-left bg-[#E6CE9C]"
                    style={{ transform: `scaleX(var(--s${i}, 0))` }}
                  />
                </span>
              ))}
            </div>
          </div>

          <div className="grid items-end gap-x-10 gap-y-4 lg:grid-cols-[1fr_auto]">
            <div className="flex items-end gap-5 sm:gap-8">
              <span
                key={`n${step}`}
                className="animate-step-num font-display text-[9rem] font-bold leading-[0.78] lining-nums text-[#E6CE9C] sm:text-[14rem] lg:text-[18rem]"
              >
                {step + 1}
              </span>
              <div key={`t${step}`} className="animate-fade-up pb-2 sm:pb-6">
                <h3 className="font-display text-4xl font-semibold leading-[1.05] sm:text-6xl">{current.title}</h3>
                <p className="mt-3 max-w-md text-base leading-relaxed text-white/80 sm:text-lg">{current.body}</p>
              </div>
            </div>

            <ol className="hidden space-y-3 pb-6 lg:block">
              {STEPS.map((s, i) => (
                <li
                  key={s.title}
                  className={`flex items-center gap-3 text-lg font-semibold transition-colors duration-500 ${i === step ? "text-white" : "text-white/35"}`}
                >
                  <span className="w-6 font-display text-2xl lining-nums">{i + 1}</span>
                  {s.title}
                </li>
              ))}
            </ol>
          </div>

          <p
            className={`text-sm text-white/60 transition-opacity duration-500 ${step === 0 ? "opacity-100" : "opacity-0"}`}
          >
            Scroll Karo ↓
          </p>
        </div>
      </div>
    </section>
  );
}

function StepsSimple() {
  return (
    <section className="stack-section relative bg-background md:motion-safe:hidden">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
        <h2 data-reveal className="font-display text-[1.75rem] font-semibold sm:text-4xl">Order Kaise Karein?</h2>
        <ol className="mt-6 grid gap-6 sm:grid-cols-3 sm:gap-8">
          {STEPS.map((step, i) => (
            <li key={step.title} data-reveal style={stagger(i)} className="flex items-start gap-4">
              <span className="w-12 shrink-0 font-display text-7xl font-bold leading-[0.8] lining-nums text-foreground sm:text-8xl sm:w-14">
                {i + 1}
              </span>
              <div className="pt-1">
                <h3 className="text-lg font-semibold">{step.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const HERO_SLIDES = [
  { image: "/hero/slide-1.webp", label: "Shop All", line: "Poori Dukaan, Ek Click Pe", href: "/shop", color: "#6B4226" },
  { image: "/hero/slide-2.webp", label: "Daawat Season", line: "Daawat Ka Plan? Saman Humara", href: "/shop", color: "#2F6B3A" },
  { image: "/hero/slide-3.webp", label: "Spices", line: "Lal Mirch, Full Garmi", href: "/category/spices", color: "#A1281C" },
  { image: "/hero/slide-4.webp", label: "Whole Spices", line: "Daig Ka Asli Raaz: Sabut Masalay", href: "/category/whole-spices", color: "#8A6100" },
  { image: "/hero/slide-5.webp", label: "Seeds", line: "Chotay Seeds, Achi Immunity", href: "/category/seeds", color: "#2F6B3A" },
];

const SLIDE_MS = 5000;

function Hero() {
  const settings = useStoreSettings();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const tempHeroActive = isTempHeroActive(settings);
  const tempHeroHref = (settings.temp_hero_href || "/shop").trim() || "/shop";
  const tempHeroLabel = (settings.temp_hero_label || "").trim();
  const count = HERO_SLIDES.length;

  useEffect(() => {
    setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (tempHeroActive || paused || reducedMotion) return;
    const timer = setTimeout(() => setActive((i) => (i + 1) % count), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [tempHeroActive, active, paused, reducedMotion, count]);

  const go = (delta: number) => setActive((i) => (i + delta + count) % count);
  const current = HERO_SLIDES[active];

  return (
    <section
      className="relative overflow-hidden bg-[#141311] text-white lg:h-[min(86vh,760px)] lg:min-h-[600px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div
        className="hero-fade relative aspect-[4/3] sm:aspect-[16/9] lg:absolute lg:inset-y-0 lg:right-0 lg:aspect-auto lg:w-[64%]"
        onTouchStart={(e) => {
          if (!tempHeroActive) touchStartX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (tempHeroActive || touchStartX.current === null) return;
          const dx = e.changedTouches[0].clientX - touchStartX.current;
          if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          touchStartX.current = null;
        }}
        aria-roledescription={tempHeroActive ? undefined : "carousel"}
        aria-label="Featured"
      >
        {tempHeroActive ? (
          <>
            <Link to={tempHeroHref as any} className="absolute inset-0 block">
              <img
                src={settings.temp_hero_image}
                alt={tempHeroLabel || settings.hero_title || "Featured offer"}
                loading="eager"
                decoding="sync"
                fetchPriority="high"
                className="h-full w-full object-cover"
              />
            </Link>
            {tempHeroLabel && (
              <Link
                to={tempHeroHref as any}
                className="absolute left-3 top-3 flex items-center gap-3 bg-[#0B4A36] px-3.5 py-2.5 text-white lg:bottom-10 lg:left-auto lg:right-10 lg:top-auto lg:px-5 lg:py-4"
              >
                <div>
                  <p className="text-[11px] font-semibold text-[#E6CE9C] lg:text-xs">Limited Time</p>
                  <p className="text-sm font-semibold leading-tight lg:text-lg">{tempHeroLabel}</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 lg:h-5 lg:w-5" />
              </Link>
            )}
          </>
        ) : (
          <>
            <div className="hero-parallax-img absolute inset-0 lg:-top-24">
              {HERO_SLIDES.map((slide, i) => {
                const isActive = i === active;
                return (
                  <Link
                    key={slide.image}
                    to={slide.href as any}
                    aria-hidden={!isActive}
                    tabIndex={isActive ? 0 : -1}
                    className={`absolute inset-0 transition-opacity duration-1000 ${isActive ? "opacity-100" : "pointer-events-none opacity-0"}`}
                  >
                    <picture>
                      {i === 0 && (
                        <source
                          media="(max-width: 640px)"
                          srcSet="/hero/slide-1-mobile.webp"
                          type="image/webp"
                        />
                      )}
                      <img
                        src={slide.image}
                        alt={slide.line}
                        loading={i === 0 ? "eager" : "lazy"}
                        decoding={i === 0 ? "sync" : "async"}
                        fetchPriority={i === 0 ? "high" : "auto"}
                        className={`h-full w-full object-cover transition-transform duration-[6000ms] ease-out ${isActive ? "scale-110" : "scale-100"}`}
                      />
                    </picture>
                  </Link>
                );
              })}
            </div>

            <Link
              to={current.href as any}
              className="absolute left-3 top-3 flex items-center gap-3 px-3.5 py-2.5 text-white transition-colors duration-500 lg:bottom-10 lg:left-auto lg:right-10 lg:top-auto lg:px-5 lg:py-4"
              style={{ backgroundColor: current.color }}
            >
              <div>
                <p className="text-[11px] font-semibold text-white/80 lg:text-xs">{current.label}</p>
                <p className="text-sm font-semibold leading-tight lg:text-lg">{current.line}</p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 lg:h-5 lg:w-5" />
            </Link>
          </>
        )}
      </div>

      <div className="relative z-10 mx-auto -mt-14 max-w-7xl px-4 pb-10 sm:-mt-20 sm:px-6 lg:mt-0 lg:flex lg:h-full lg:items-center lg:pb-0">
        <div className="hero-parallax-text lg:max-w-[46%]">
          <p className="animate-fade-up text-sm font-semibold text-[#E6CE9C]">{settings.hero_eyebrow || "Apka Trusted Stop"}</p>
          <h1 style={{ animationDelay: "120ms" }} className="animate-fade-up mt-3 font-display text-[2.5rem] font-semibold leading-[1.02] sm:text-6xl xl:text-7xl">
            {settings.hero_title || "Good Food Starts With Good Ingredients."}
          </h1>
          <p style={{ animationDelay: "240ms" }} className="animate-fade-up mt-4 max-w-md text-base leading-relaxed text-white/80">
            {settings.hero_subtitle || "Dry Fruits, Seeds Aur Masalay — Duniya Bhar Se Chun Kar, Aapke Kitchen Tak. 100% Purity, Zero Milawat."}
          </p>
          <div style={{ animationDelay: "360ms" }} className="animate-fade-up mt-7 flex gap-3">
            <Link
              to="/shop"
              className="btn-swipe flex-1 bg-white py-3.5 text-center text-sm font-semibold text-[#141311] sm:flex-none sm:px-8"
            >
              {settings.hero_primary_cta || "Shop Now"}
            </Link>
            <Link
              to="/categories"
              className="btn-swipe flex-1 border border-white/60 py-3.5 text-center text-sm font-semibold text-white sm:flex-none sm:px-8"
              style={{ "--swipe": "#fff" } as React.CSSProperties}
            >
              {settings.hero_secondary_cta || "Categories"}
            </Link>
          </div>

        </div>
      </div>
    </section>
  );
}

function NewYearOfferBanner() {
  const [copied, setCopied] = useState(false);
  const code = "HAPPYNEWYEAR";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success(`Coupon code ${code} copied — apply at checkout for 15% OFF!`);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      toast.info(`Use code ${code} at checkout for 15% OFF!`);
    }
  };

  return (
    <section
      aria-label="New Year 15% discount offer"
      className="relative overflow-hidden border-b border-[#185F47] bg-[#0B4A36] text-white"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[#E6CE9C]/10 blur-3xl"
      />
      <div className="relative mx-auto flex max-w-7xl flex-col gap-5 px-4 py-7 sm:px-6 sm:py-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#E6CE9C]">
            <Sparkles className="h-3.5 w-3.5" /> New Year 2027 Special
          </p>
          <h2 className="mt-1.5 font-display text-2xl font-semibold leading-tight sm:text-3xl lg:text-4xl">
            Flat <span className="text-[#E6CE9C]">15% Off</span> Everything
          </h2>
          <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-white/80 sm:text-sm">
            No minimum order — apply at checkout on dry fruits, edible seeds, and pure spices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2.5 border border-dashed border-[#E6CE9C]/75 bg-white/10 px-4 py-2.5 text-sm transition hover:bg-white/15"
            aria-label={`Copy coupon code ${code}`}
          >
            <span className="text-[10px] font-semibold uppercase tracking-wider text-white/70">Code</span>
            <span className="font-mono text-sm font-bold tracking-wider text-[#E6CE9C]">{code}</span>
            {copied ? (
              <Check className="h-4 w-4 text-[#E6CE9C]" />
            ) : (
              <Copy className="h-4 w-4 text-white/80" />
            )}
          </button>

          <Link
            to="/shop"
            className="btn-swipe inline-flex items-center gap-2 bg-white px-6 py-2.5 text-sm font-semibold text-[#0B4A36]"
          >
            Shop 15% Off <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

function WhatsAppBand() {
  const settings = useStoreSettings();
  const whatsapp = sanitizeWhatsappNumber(settings.whatsapp_number);
  const href = `https://wa.me/${whatsapp}?text=${encodeURIComponent(
    "Assalam o Alaikum! Mujhe larger quantity / custom quotation chahiye. Meri requirement:",
  )}`;
  return (
    <section className="stack-section sticky top-14 bg-[#141311] text-white sm:top-16">
      <div data-reveal className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-14">
        <div>
          <h2 className="font-display text-3xl font-semibold leading-tight sm:text-4xl">
            {settings.wholesale_band_title || "Need Larger Quantities?"}
          </h2>
          <p className="mt-2 max-w-lg text-sm leading-relaxed text-white/75">
            {settings.wholesale_band_subtitle || "For larger quantities or custom quotations, you can contact us directly —"}{" "}
            <strong className="font-semibold text-white">
              {settings.wholesale_band_highlight || "Jitna Zyada Saman, Utna Behtar Rate."}
            </strong>
          </p>
        </div>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-swipe shrink-0 bg-[#25D366] px-7 py-3.5 text-center text-sm font-semibold text-[#0B3D1F]"
          style={{ "--swipe": "#fff", "--swipe-fg": "#0B3D1F" } as React.CSSProperties}
        >
          {settings.wholesale_band_cta || "Contact For Quotation"}
        </a>
      </div>
    </section>
  );
}
