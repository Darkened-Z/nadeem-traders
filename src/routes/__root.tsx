import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { categoryPath, productPath } from "../lib/catalog";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { type ReactNode, useEffect } from "react";
import { initAnalytics, trackPageView } from "@/lib/analytics";
import { Toaster } from "@/components/ui/sonner";

import appCss from "../styles.css?url";
import { SITE_URL } from "../lib/structured-data";
import { getCategories, getProducts, getStoreSettings } from "../lib/actions";
import type { StoreSettings } from "../lib/store-settings";

export type RootLoaderData = {
  catalog: { categories: any[]; products: any[]; settings: StoreSettings | null } | null;
};

function canonicalUrlFromMatches(matches: ReadonlyArray<{ pathname?: string; routeId?: string; loaderData?: unknown }>): string {
  const last = matches[matches.length - 1];
  const categoryName = last?.routeId === "/category/$categoryId" ? (last.loaderData as { name?: string } | null | undefined)?.name : undefined;
  if (categoryName) return `${SITE_URL}${categoryPath({ name: categoryName })}`;
  const product = last?.routeId === "/product/$productId" ? (last.loaderData as { id?: number; name?: string } | null | undefined) : undefined;
  if (product?.id != null) return `${SITE_URL}${productPath({ id: product.id, name: product.name })}`;
  const raw = (last?.pathname || "/").split("?")[0].split("#")[0];
  const normalized = raw.length > 1 ? raw.replace(/\/+$/, "") : raw || "/";
  return `${SITE_URL}${normalized.startsWith("/") ? normalized : `/${normalized}`}`;
}

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center animate-fade-up">
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-secondary">
          404 · Page Not Found
        </p>
        <h1 className="mt-3 font-display text-4xl font-normal tracking-tight text-foreground">
          This collection has moved
        </h1>
        <p className="mt-3 text-xs text-muted-foreground leading-relaxed">
          The page you are looking for does not exist. Explore our curated commodity collections below.
        </p>
        <div className="mt-8 flex items-center justify-center gap-4">
          <Link
            to="/"
            className="inline-flex items-center justify-center bg-primary px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-primary-foreground transition hover:opacity-90"
          >
            Return Home
          </Link>
          <Link
            to="/categories"
            className="inline-flex items-center justify-center border border-foreground/30 px-6 py-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-foreground transition hover:border-foreground"
          >
            Explore Collections
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center animate-fade-up">
        <h1 className="font-display text-3xl font-normal tracking-tight text-foreground">
          Unable to load this view
        </h1>
        <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
          Something went wrong while loading the catalog. Please refresh or return to the storefront.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center bg-primary px-6 py-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-primary-foreground"
          >
            Try Again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center border border-border bg-card px-6 py-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-foreground"
          >
            Return Home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Server-render storefront pages from the live catalog so crawlers see real prices, not the bundled starter catalog.
  loader: async ({ location }): Promise<RootLoaderData> => {
    if (location.pathname.startsWith("/admin") || location.pathname.startsWith("/portal")) return { catalog: null };
    try {
      const [categories, products, settings] = await Promise.all([getCategories(), getProducts(), getStoreSettings().catch(() => null)]);
      return { catalog: { categories: categories as any[], products: products as any[], settings: settings as StoreSettings | null } };
    } catch {
      return { catalog: null };
    }
  },
  staleTime: Infinity,
  shouldReload: false,
  head: ({ matches }) => {
    const canonicalUrl = canonicalUrlFromMatches(matches);
    return {
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { title: "Nadeem Traders — Apka Trusted Stop" },
        {
          name: "description",
          content:
            "Direct-from-source dry fruits, whole spices, ground masalay, edible seeds, and special items across Pakistan. Cash on delivery.",
        },
        { name: "author", content: "Nadeem Traders" },
        { property: "og:site_name", content: "Nadeem Traders" },
        {
          property: "og:title",
          content: "Nadeem Traders — Apka Trusted Stop",
        },
        {
          property: "og:description",
          content:
            "Dry fruits, seeds aur masalay — duniya bhar se chun kar aapke kitchen tak. Cash on delivery across Pakistan.",
        },
        { property: "og:type", content: "website" },
        { property: "og:locale", content: "en_PK" },
        { property: "og:url", content: canonicalUrl },
        { property: "og:image", content: `${SITE_URL}/og-default.jpg` },
        { property: "og:image:alt", content: "Nadeem Traders — Dry fruits, edible seeds and spices from Faisalabad Grain Market" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:image", content: `${SITE_URL}/og-default.jpg` },
      ],
      links: [
        { rel: "canonical", href: canonicalUrl },
        { rel: "stylesheet", href: appCss },
        { rel: "icon", href: "/LOGO.png", type: "image/png" },
        { rel: "shortcut icon", href: "/favicon.ico" },
        { rel: "apple-touch-icon", href: "/LOGO.png" },
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      ],
    };
  },
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

const FONTS_CSS = "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Noto+Nastaliq+Urdu&display=swap";
// Injected by script so the third-party font CSS never blocks first paint; text shows in the fallback font, then swaps.
const LOAD_FONTS = `(function(){var l=document.createElement("link");l.rel="stylesheet";l.href=${JSON.stringify(FONTS_CSS)};document.head.appendChild(l)})()`;

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head suppressHydrationWarning>
        <HeadContent />
        <script dangerouslySetInnerHTML={{ __html: LOAD_FONTS }} />
        <noscript>
          <link rel="stylesheet" href={FONTS_CSS} />
        </noscript>
      </head>
      <body suppressHydrationWarning>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    initAnalytics();
  }, []);

  useEffect(() => {
    trackPageView(pathname);
  }, [pathname]);

  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
      <Toaster position="top-center" />
    </QueryClientProvider>
  );
}
