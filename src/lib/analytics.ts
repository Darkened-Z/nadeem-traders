import type { PostHog } from "posthog-js";

const KEY = import.meta.env.VITE_POSTHOG_KEY as string | undefined;
const HOST = (import.meta.env.VITE_POSTHOG_HOST as string | undefined) || "https://us.i.posthog.com";
const RAW_GA_ID = (import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined)?.trim();
const GA_ID = RAW_GA_ID && /^G-[A-Z0-9]{4,20}$/i.test(RAW_GA_ID) ? RAW_GA_ID : undefined;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let posthog: PostHog | null = null;
let gaStarted = false;
let listenersAttached = false;

function isAdminPath(pathname?: string): boolean {
  if (typeof window === "undefined") return false;
  const p = pathname ?? window.location.pathname;
  return p.startsWith("/admin");
}

function initGa4() {
  if (gaStarted || !GA_ID || typeof window === "undefined" || isAdminPath()) return;
  gaStarted = true;

  window.dataLayer = window.dataLayer || [];
  // gtag.js only processes Arguments objects, not plain arrays.
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", GA_ID, { send_page_view: false });

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.appendChild(script);
}

function attachLinkListeners() {
  if (listenersAttached || typeof document === "undefined") return;
  listenersAttached = true;

  // WhatsApp is a second checkout here, so every wa.me / tel: link counts, wherever it sits on the page.
  document.addEventListener(
    "click",
    (e) => {
      if (isAdminPath()) return;
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link) return;
      const href = link.href;
      if (href.includes("wa.me/") || href.includes("api.whatsapp.com")) {
        const text = new URL(href).searchParams.get("text") ?? "";
        track("whatsapp_clicked", { label: link.innerText.trim().slice(0, 60), message: text.slice(0, 120) });
      } else if (href.startsWith("tel:")) {
        track("phone_clicked", { label: link.innerText.trim().slice(0, 60) });
      }
    },
    { capture: true },
  );
}

// Analytics scripts (~300 KB) wait until the page has loaded and the main thread is idle, so they never compete with the first render.
function whenIdle(fn: () => void) {
  const run = () => ("requestIdleCallback" in window ? window.requestIdleCallback(fn, { timeout: 4000 }) : setTimeout(fn, 1500));
  if (document.readyState === "complete") run();
  else window.addEventListener("load", run, { once: true });
}

export function initAnalytics() {
  if (typeof window === "undefined") return;
  whenIdle(() => void startAnalytics());
}

async function startAnalytics() {
  if (!posthog && KEY) {
    // Loaded on demand so posthog-js stays out of the bundle every page needs before it can render.
    const ph = await import("posthog-js").then((m) => m.default).catch(() => null);
    posthog = ph;
    ph?.init(KEY, {
      api_host: HOST,
      defaults: "2025-05-24",
      person_profiles: "identified_only",
      // The admin panel is staff-only and would skew the storefront funnel.
      before_send: (event) => (window.location.pathname.startsWith("/admin") ? null : event),
      session_recording: { maskAllInputs: true },
      enable_heatmaps: true,
    });
  }

  initGa4();
  attachLinkListeners();
  ready = true;
  if (pendingPageView) trackPageView(pendingPageView);
  for (const call of queued.splice(0)) call();
}

let ready = false;
let pendingPageView: string | null = null;
const queued: Array<() => void> = [];

export function trackPageView(pathname: string) {
  if (typeof window === "undefined" || isAdminPath(pathname)) return;
  if (!gaStarted) {
    pendingPageView = pathname;
    return;
  }
  pendingPageView = null;
  if (window.gtag) {
    window.gtag("event", "page_view", {
      page_path: pathname,
      page_location: window.location.href,
      page_title: document.title,
    });
  }
}

function forwardToGa4(event: string, properties?: Record<string, unknown>) {
  if (!gaStarted || !window.gtag || isAdminPath()) return;
  const p = properties ?? {};

  switch (event) {
    case "product_viewed":
      window.gtag("event", "view_item", {
        items: [{ item_id: String(p.product_id ?? ""), item_name: String(p.product_name ?? ""), item_category: String(p.category ?? "") }],
      });
      return;
    case "added_to_cart": {
      const price = Number(p.price ?? 0);
      const qty = Number(p.quantity ?? 1);
      window.gtag("event", "add_to_cart", {
        currency: "PKR",
        value: Number.isFinite(price * qty) ? price * qty : 0,
        items: [{ item_id: String(p.product_id ?? ""), item_name: String(p.product_name ?? ""), item_variant: String(p.variant ?? ""), quantity: qty, price }],
      });
      return;
    }
    case "checkout_started":
      window.gtag("event", "begin_checkout", { items_count: Number(p.items ?? 0) });
      return;
    case "order_placed": {
      const products = Array.isArray(p.products) ? (p.products as Record<string, unknown>[]) : [];
      window.gtag("event", "purchase", {
        transaction_id: String(p.order_id ?? ""),
        currency: "PKR",
        value: Number(p.total ?? 0),
        items: products.map((it) => ({
          item_id: String(it.id ?? ""),
          item_name: String(it.name ?? ""),
          item_variant: String(it.variant ?? ""),
          quantity: Number(it.quantity ?? 1),
          price: Number(it.price ?? 0),
        })),
      });
      return;
    }
    case "searched":
      window.gtag("event", "search", { search_term: String(p.query ?? "") });
      return;
    default:
      window.gtag("event", event, p);
  }
}

// Funnel: $pageview → product_viewed → added_to_cart → checkout_started → checkout_submitted → order_placed
export function track(event: string, properties?: Record<string, unknown>) {
  if (!ready) {
    if (typeof window !== "undefined" && queued.length < 50) queued.push(() => track(event, properties));
    return;
  }
  posthog?.capture(event, properties);
  forwardToGa4(event, properties);
}

export function identifyCustomer(user: Record<string, unknown> | null) {
  if (!ready) {
    if (typeof window !== "undefined") queued.push(() => identifyCustomer(user));
    return;
  }
  if (!posthog || !user?.id) return;
  posthog.identify(String(user.id), {
    name: typeof user.name === "string" ? user.name : undefined,
    email: typeof user.email === "string" ? user.email : undefined,
  });
}

export function resetCustomer() {
  posthog?.reset();
}
