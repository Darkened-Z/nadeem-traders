import type { PostHog } from "posthog-js";

const KEY = (import.meta.env.VITE_POSTHOG_KEY as string | undefined)?.trim();
const HOST = ((import.meta.env.VITE_POSTHOG_HOST as string | undefined) || "https://us.i.posthog.com").replace(/\/+$/, "");
const RAW_GA_ID = (import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined)?.trim();
const GA_ID = RAW_GA_ID && /^G-[A-Z0-9]{4,20}$/i.test(RAW_GA_ID) ? RAW_GA_ID : undefined;

const ANON_STORAGE_KEY = "nt_ph_anon_id";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

type QueuedPhEvent = {
  event: string;
  properties: Record<string, unknown>;
  timestamp: string;
};

let posthog: PostHog | null = null;
let posthogLoading = false;
let gaStarted = false;
let listenersAttached = false;
let exitHookAttached = false;
let lastPageViewPath: string | null = null;
let pendingIdentify: Record<string, unknown> | null = null;
const queuedPh: QueuedPhEvent[] = [];

function isAdminPath(pathname?: string): boolean {
  if (typeof window === "undefined") return false;
  const p = pathname ?? window.location.pathname;
  return p.startsWith("/admin");
}

function detectDeviceType(): "Mobile" | "Tablet" | "Desktop" {
  const ua = navigator.userAgent || "";
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua)) return "Tablet";
  if (/Mobi|Android|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) return "Mobile";
  return "Desktop";
}

function referringDomain(): string {
  try {
    if (!document.referrer) return "$direct";
    return new URL(document.referrer).hostname || "$direct";
  } catch {
    return "$direct";
  }
}

function utmProperties(): Record<string, string> {
  const out: Record<string, string> = {};
  try {
    const params = new URLSearchParams(window.location.search);
    for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]) {
      const v = params.get(k);
      if (v) out[k] = v;
    }
  } catch {
    // ignore malformed search string
  }
  return out;
}

function readExistingPostHogDistinctId(): string | null {
  if (!KEY) return null;
  try {
    const raw = window.localStorage.getItem(`ph_${KEY}_posthog`);
    if (raw) {
      const parsed = JSON.parse(raw) as { distinct_id?: unknown };
      if (typeof parsed.distinct_id === "string" && parsed.distinct_id) return parsed.distinct_id;
    }
  } catch {
    // ignore storage errors
  }
  try {
    return window.localStorage.getItem(ANON_STORAGE_KEY);
  } catch {
    return null;
  }
}

function getOrCreateAnonDistinctId(): string {
  const existing = readExistingPostHogDistinctId();
  if (existing) return existing;
  const generated =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
  try {
    window.localStorage.setItem(ANON_STORAGE_KEY, generated);
  } catch {
    // ignore storage quota / privacy mode errors
  }
  return generated;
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

function flushQueuedToPostHogBeacon() {
  if (posthog || !KEY || queuedPh.length === 0 || isAdminPath()) return;
  const events = queuedPh.splice(0, 50);
  const distinctId = getOrCreateAnonDistinctId();
  const device = detectDeviceType();
  const refDomain = referringDomain();
  const utms = utmProperties();

  const payload = JSON.stringify({
    api_key: KEY,
    batch: events.map((ev) => ({
      event: ev.event,
      distinct_id: distinctId,
      timestamp: ev.timestamp,
      properties: {
        $device_type: device,
        $referring_domain: refDomain,
        $referrer: document.referrer || "$direct",
        ...utms,
        ...ev.properties,
      },
    })),
  });

  const url = `${HOST}/batch/`;
  try {
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const sent = navigator.sendBeacon(url, new Blob([payload], { type: "application/json" }));
      if (sent) return;
    }
    void fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // ignore network failure on unload
  }
}

function attachExitBeaconHook() {
  if (exitHookAttached || typeof window === "undefined") return;
  exitHookAttached = true;
  window.addEventListener("pagehide", flushQueuedToPostHogBeacon);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushQueuedToPostHogBeacon();
  });
}

// Start PostHog chunk load right after first paint instead of waiting for full asset load + 4s idle.
function afterFirstPaint(fn: () => void) {
  const schedule = () => {
    requestAnimationFrame(() => {
      setTimeout(fn, 150);
    });
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", schedule, { once: true });
  } else {
    schedule();
  }
}

async function startPostHog() {
  if (posthog || posthogLoading || !KEY || isAdminPath()) return;
  posthogLoading = true;
  try {
    // Loaded on demand so posthog-js stays out of the bundle every page needs before it can render.
    const ph = await import("posthog-js").then((m) => m.default).catch(() => null);
    if (!ph) return;
    const bootstrapId = readExistingPostHogDistinctId();
    ph.init(KEY, {
      api_host: HOST,
      defaults: "2025-05-24",
      person_profiles: "identified_only",
      capture_pageview: false,
      capture_pageleave: true,
      ...(bootstrapId ? { bootstrap: { distinctID: bootstrapId } } : {}),
      // The admin panel is staff-only and would skew the storefront funnel.
      before_send: (event) => (window.location.pathname.startsWith("/admin") ? null : event),
      session_recording: { maskAllInputs: true },
      enable_heatmaps: true,
    });
    posthog = ph;
    if (pendingIdentify?.id) {
      ph.identify(String(pendingIdentify.id), {
        name: typeof pendingIdentify.name === "string" ? pendingIdentify.name : undefined,
        email: typeof pendingIdentify.email === "string" ? pendingIdentify.email : undefined,
      });
      pendingIdentify = null;
    }
    for (const ev of queuedPh.splice(0)) {
      ph.capture(ev.event, ev.properties);
    }
  } finally {
    posthogLoading = false;
  }
}

export function initAnalytics() {
  if (typeof window === "undefined") return;
  initGa4();
  attachLinkListeners();
  attachExitBeaconHook();
  if (KEY && !isAdminPath()) {
    afterFirstPaint(() => void startPostHog());
  }
}

function enqueuePostHog(event: string, properties: Record<string, unknown>) {
  if (!KEY || typeof window === "undefined" || isAdminPath()) return;
  if (posthog) {
    posthog.capture(event, properties);
    return;
  }
  if (queuedPh.length < 50) {
    queuedPh.push({
      event,
      properties,
      timestamp: new Date().toISOString(),
    });
  }
}

export function trackPageView(pathname: string) {
  if (typeof window === "undefined" || isAdminPath(pathname)) return;
  if (lastPageViewPath === pathname) return;
  lastPageViewPath = pathname;
  if (!gaStarted) initGa4();
  if (gaStarted && window.gtag) {
    window.gtag("event", "page_view", {
      page_path: pathname,
      page_location: window.location.href,
      page_title: document.title,
    });
  }
  enqueuePostHog("$pageview", {
    $current_url: window.location.href,
    $pathname: pathname,
    title: document.title,
  });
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
  if (typeof window === "undefined" || isAdminPath()) return;
  // Child route useEffects (product_viewed, category_viewed) fire before __root.tsx's useEffect.
  // Ensure the initial page_view / $pageview is always recorded first to prevent GA4 "(not set)" sessions.
  if (lastPageViewPath === null) {
    trackPageView(window.location.pathname);
  }
  enqueuePostHog(event, properties ?? {});
  forwardToGa4(event, properties);
}

export function identifyCustomer(user: Record<string, unknown> | null) {
  if (!user?.id || typeof window === "undefined") return;
  if (!posthog) {
    pendingIdentify = user;
    return;
  }
  posthog.identify(String(user.id), {
    name: typeof user.name === "string" ? user.name : undefined,
    email: typeof user.email === "string" ? user.email : undefined,
  });
}

export function resetCustomer() {
  pendingIdentify = null;
  posthog?.reset();
}
