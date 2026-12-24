import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ChevronLeft, MessageSquare, Plus } from "lucide-react";
import { getPublicGuideBySlug } from "../lib/actions";
import { articleJsonLd, breadcrumbJsonLd, faqJsonLd, toAbsoluteUrl } from "../lib/structured-data";
import { StoreLayout, ModernProductCard, useStoreData, addToBag, orderLink, pricePerKg } from "../components/store-layout";
import { cleanProductTitle, optionView, productOptions, productPath, categoryPath } from "../lib/catalog";

export const Route = createFileRoute("/guides/$slug")({
  loader: async ({ params }) => {
    const data = await getPublicGuideBySlug({ data: { slug: params.slug } });
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData }) => {
    const g = loaderData?.guide;
    return g
      ? {
          meta: [
            { title: g.metaTitle.length > 44 ? g.metaTitle : `${g.metaTitle} | Nadeem Traders` },
            { name: "description", content: g.description },
            { property: "og:title", content: g.metaTitle },
            { property: "og:description", content: g.description },
            { property: "og:type", content: "article" },
            { property: "og:image", content: toAbsoluteUrl(g.image) ?? "" },
            { property: "og:image:alt", content: g.imageAlt },
            { name: "twitter:image", content: toAbsoluteUrl(g.image) ?? "" },
            { name: "twitter:image:alt", content: g.imageAlt },
            { property: "article:published_time", content: g.published },
            { property: "article:modified_time", content: g.updated },
            {
              "script:ld+json": articleJsonLd({
                title: g.title,
                description: g.description,
                path: `/guides/${g.slug}`,
                image: g.image,
                published: g.published,
                updated: g.updated,
              }),
            },
            { "script:ld+json": faqJsonLd(g.faq) },
            {
              "script:ld+json": breadcrumbJsonLd([
                { name: "Home", path: "/" },
                { name: "Guides", path: "/guides" },
                { name: g.metaTitle, path: `/guides/${g.slug}` },
              ]),
            },
          ],
        }
      : {};
  },
  component: GuidePage,
});

function GuidePage() {
  const { guide, related: others } = Route.useLoaderData();
  const { categories, products, currentUser, storeSettings } = useStoreData();
  const featured = guide.productIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));
  const updated = new Date(`${guide.updated}T12:00:00`).toLocaleDateString("en-PK", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <StoreLayout categories={categories} products={products} currentUser={currentUser}>
      <article className="mx-auto max-w-3xl px-4 pb-24 pt-8 sm:px-6 sm:py-12">
        <Link to="/guides" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ChevronLeft className="h-4 w-4" /> All guides
        </Link>
        <p lang="ur" className="font-urdu mt-4 text-2xl text-primary">
          {guide.urduTitle}
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold leading-tight sm:text-5xl">{guide.title}</h1>
        <p className="mt-3 text-xs text-muted-foreground">By Nadeem Traders · Updated {updated}</p>

        <div className="mt-6 flex aspect-[16/9] items-center justify-center overflow-hidden bg-muted/40">
          <picture className="h-full w-full">
            <source srcSet={guide.image.replace(/\.jpe?g$/, ".webp")} type="image/webp" />
            <img src={guide.image} alt={guide.imageAlt} className="h-full w-full object-contain" />
          </picture>
        </div>

        <div className="mt-8 space-y-4 text-base leading-relaxed text-foreground/90">
          {guide.intro.map((p, idx) =>
            idx === 0 && p.startsWith("Quick answer:") ? (
              <div
                key={p}
                data-speakable="true"
                className="rounded-sm border-l-4 border-primary bg-muted/60 px-4 py-3 text-base leading-relaxed text-foreground"
              >
                <strong className="font-semibold text-primary">Quick answer:</strong>
                {p.slice("Quick answer:".length)}
              </div>
            ) : (
              <p key={p}>{p}</p>
            ),
          )}
        </div>

        {featured[0] && (() => {
          const p0 = featured[0];
          const opts = productOptions(p0).filter((o) => o.price != null);
          const pick = opts.length ? opts.reduce((m, o) => (o.price! < m.price! ? o : m), opts[0]) : null;
          const v = optionView(p0, pick?.name);
          const pName = cleanProductTitle(p0.name) || p0.name;
          return (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-sm border border-border bg-card px-4 py-2.5 text-xs">
              <span className="text-muted-foreground">
                Looking to buy fresh <strong className="text-foreground">{pName}</strong> in Pakistan?
                {v.price != null && (
                  <>
                    {" "}
                    Today&apos;s rate: <strong className="text-foreground">Rs {v.price.toLocaleString("en-PK")}</strong>
                    {v.weight ? ` (${v.weight})` : ""}
                  </>
                )}
              </span>
              <div className="flex flex-wrap items-center gap-3 font-semibold">
                <Link to={productPath(p0) as any} className="text-primary underline-offset-2 hover:underline">
                  Check {pName} price →
                </Link>
                {p0.category_name && (
                  <Link
                    to={categoryPath({ name: p0.category_name }) as any}
                    className="text-foreground/80 underline-offset-2 hover:underline"
                  >
                    All {p0.category_name}
                  </Link>
                )}
                <Link to="/price-list" className="text-foreground/80 underline-offset-2 hover:underline">
                  Daily price list
                </Link>
              </div>
            </div>
          );
        })()}

        {guide.sections.map((s) => (
          <section key={s.heading} className="mt-10">
            <h2 className="font-display text-2xl font-semibold">{s.heading}</h2>
            {s.paragraphs?.map((p) => (
              <p key={p} className="mt-3 text-base leading-relaxed text-foreground/90">
                {p}
              </p>
            ))}
            {s.bullets && (
              <ul className="mt-3 list-disc space-y-2 pl-5 text-base leading-relaxed text-foreground/90 marker:text-gold">
                {s.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            )}
            {s.table && (
              <div className="mt-4 overflow-x-auto rounded-sm border border-border">
                <table className="w-full text-left text-sm">
                  {s.table.caption && <caption className="sr-only">{s.table.caption}</caption>}
                  <thead className="border-b border-border bg-muted/60 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <tr>
                      {s.table.headers.map((h) => (
                        <th key={h} className="px-3.5 py-2.5">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border bg-card">
                    {s.table.rows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`px-3.5 py-2.5 align-top leading-relaxed ${cIdx === 0 ? "font-semibold text-foreground" : "text-foreground/90"}`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ))}

        {featured[0] && <GuideBuyBox product={featured[0]} whatsappNumber={storeSettings.whatsapp_number} />}

        {featured.length > 0 && (
          <section className="mt-12 border-t border-border pt-8">
            <h2 className="font-display text-2xl font-semibold">Shop for this guide</h2>
            <p className="mt-1 text-sm text-muted-foreground">Fresh stock, today's rates, cash on delivery across Pakistan.</p>
            <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5">
              {featured.map((p) => (
                <ModernProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}

        <section className="mt-12 border-t border-border pt-8">
          <h2 className="font-display text-2xl font-semibold">Frequently asked questions</h2>
          <div className="mt-4 space-y-5">
            {guide.faq.map((f) => (
              <div key={f.q}>
                <h3 className="font-semibold">{f.q}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
              </div>
            ))}
          </div>
        </section>

        <p className="mt-10 rounded-sm bg-muted px-4 py-3 text-xs leading-relaxed text-muted-foreground">
          This guide is general information about food and traditional use, not medical advice. If you are pregnant, take
          medication or have a health condition, speak to your doctor before changing your diet.
        </p>

        <section className="mt-12 border-t border-border pt-8">
          <h2 className="text-sm font-semibold">More guides</h2>
          <ul className="mt-3 space-y-2">
            {others.map((g) => (
              <li key={g.slug}>
                <Link to="/guides/$slug" params={{ slug: g.slug }} className="text-sm font-medium text-primary underline-offset-2 hover:underline">
                  {g.title}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/price-list" className="text-sm font-medium text-primary underline-offset-2 hover:underline">
                Dry fruits, seeds and spices price list in Pakistan (updated daily)
              </Link>
            </li>
          </ul>
        </section>
      </article>
      {featured[0] && <GuideStickyMobileBar product={featured[0]} whatsappNumber={storeSettings.whatsapp_number} />}
    </StoreLayout>
  );
}

function GuideStickyMobileBar({ product, whatsappNumber }: { product: any; whatsappNumber?: string }) {
  const priced = productOptions(product).filter((o) => o.price != null);
  const pick = priced.length ? priced.reduce((min, o) => (o.price! < min.price! ? o : min)) : null;
  const view = optionView(product, pick?.name);
  if (view.price == null || product.stock === false) return null;
  const name = cleanProductTitle(product.name) || product.name;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-3 py-2.5 shadow-lg backdrop-blur sm:hidden">
      <div className="mx-auto flex max-w-lg items-center justify-between gap-2">
        <div className="min-w-0">
          <Link to={productPath(product) as any} className="block truncate text-xs font-semibold">
            {name}
          </Link>
          <p className="text-xs text-muted-foreground">
            <strong className="text-foreground">Rs. {view.price.toLocaleString()}</strong>
            {view.weight ? ` / ${view.weight}` : ""} · COD
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              addToBag({
                ...product,
                name,
                variant: pick?.name ?? "",
                price: view.price,
                weight: view.weight,
                image_url: view.image_url,
              })
            }
            className="inline-flex h-9 items-center gap-1 bg-foreground px-3 text-xs font-semibold text-background"
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </button>
          <a
            href={orderLink(
              { name, variant: pick?.name, weight: view.weight ?? undefined, qty: 1, price: view.price, url: `https://nadeemtraders.com${productPath(product)}` },
              whatsappNumber,
            )}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Order ${name} on WhatsApp`}
            className="inline-flex h-9 w-9 items-center justify-center bg-[#25D366] text-[#0B3D1F]"
          >
            <MessageSquare className="h-4 w-4" />
          </a>
        </div>
      </div>
    </div>
  );
}

function GuideBuyBox({ product, whatsappNumber }: { product: any; whatsappNumber?: string }) {
  const priced = productOptions(product).filter((o) => o.price != null);
  const pick = priced.length ? priced.reduce((min, o) => (o.price! < min.price! ? o : min)) : null;
  const view = optionView(product, pick?.name);
  if (view.price == null || !product.stock) return null;
  const name = cleanProductTitle(product.name) || product.name;
  const perKg = pricePerKg(view.price, view.weight);
  return (
    <aside className="mt-8 flex items-center gap-4 border border-border bg-card p-4">
      {view.image_url && (
        <Link to={productPath(product) as any} className="h-20 w-20 shrink-0 overflow-hidden bg-muted">
          <img src={view.image_url} alt={name} loading="lazy" className="h-full w-full object-cover" />
        </Link>
      )}
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Buy fresh from Faisalabad</p>
        <Link to={productPath(product) as any} className="mt-0.5 block truncate font-semibold hover:underline">
          {name}
          {pick?.name ? ` (${pick.name})` : ""}
        </Link>
        <p className="text-sm">
          <strong>Rs. {view.price.toLocaleString()}</strong>
          {view.weight ? ` / ${view.weight}` : ""}
          {perKg ? <span className="text-muted-foreground"> · Rs. {perKg.toLocaleString()}/kg</span> : null}
          <span className="text-muted-foreground"> · Cash on delivery</span>
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <a
            href={orderLink(
              { name, variant: pick?.name, weight: view.weight ?? undefined, qty: 1, price: view.price, url: `https://nadeemtraders.com${productPath(product)}` },
              whatsappNumber,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 bg-[#25D366] px-3 text-xs font-semibold text-[#0B3D1F] hover:opacity-90"
          >
            <MessageSquare className="h-3.5 w-3.5" /> Order on WhatsApp
          </a>
          <Link
            to={productPath(product) as any}
            className="inline-flex h-9 items-center border border-foreground px-3 text-xs font-semibold hover:bg-foreground hover:text-background"
          >
            View sizes & prices
          </Link>
        </div>
      </div>
    </aside>
  );
}
