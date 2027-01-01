import { createFileRoute, Link } from "@tanstack/react-router";
import { MessageSquare, Plus } from "lucide-react";
import { breadcrumbJsonLd, faqJsonLd, priceListDatasetJsonLd, priceListWebPageJsonLd } from "../lib/structured-data";
import { JsonLd } from "../components/json-ld";
import { optionView, productOptions, productPath, romanUrduName } from "../lib/catalog";
import { sanitizeWhatsappNumber } from "../lib/store-settings";
import { StoreLayout, useStoreData, cleanProductTitle, pricePerKg, addToBag, orderLink } from "../components/store-layout";

const SPOTLIGHT_IDS = [1, 4, 3, 2, 12, 9, 10, 11, 20, 22];

const FAQ = [
  {
    q: "How often are these prices updated?",
    a: "Prices follow Faisalabad's grain market (Gala Mandi) and are updated whenever the market rate changes, usually daily. This page always shows the live rate on our store.",
  },
  {
    q: "What is the 1kg elaichi (green cardamom) and masala rate in Pakistan today?",
    a: "Check the Whole Spices & Ground Spices tables above for today's live pack and per-kg rates for green cardamom (choti elaichi), black cardamom (bari elaichi), cloves (laung), cumin (zeera), black pepper, turmeric, and chilli powder. Rates update straight from Gala Mandi Faisalabad.",
  },
  {
    q: "Where can I get wholesale dry fruits and spice rates in Pakistan?",
    a: "Shopkeepers, bakeries, restaurants, and bulk buyers can request today's 25kg / 50kg Gala Mandi wholesale rates directly via our Bulk Orders page or the WhatsApp wholesale button above.",
  },
  {
    q: "Is delivery included in the price?",
    a: "Delivery is charged at checkout and is free on orders above our free-delivery threshold. See the Delivery Info page for the current PostEx COD fee and city timelines.",
  },
];

export const Route = createFileRoute("/price-list")({
  // Pakistan time (UTC+5), so the "today" date matches what customers see.
  loader: () => ({ date: new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10) }),
  head: () => ({
    meta: [
      { title: "Dry Fruits & Spices Rate List Pakistan Today (Per kg)" },
      { name: "description", content: "Live Gala Mandi rates per kg & pack price for badam, pista, kaju, akhrot, elaichi, kalonji, chia seeds & masala rates in Pakistan with COD delivery." },
      { property: "og:title", content: "Dry Fruits & Spices Rate List Pakistan Today (Per kg)" },
      { property: "og:description", content: "Live Gala Mandi rates per kg & pack price for badam, pista, kaju, akhrot, elaichi, kalonji, chia seeds & masala rates in Pakistan with COD delivery." },
      { "script:ld+json": breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Price List", path: "/price-list" }]) },
      { "script:ld+json": faqJsonLd(FAQ) },
    ],
  }),
  component: PriceListPage,
});

function PriceListPage() {
  const { date } = Route.useLoaderData();
  const { categories, products, currentUser, storeSettings } = useStoreData();
  const today = new Date(`${date}T12:00:00`).toLocaleDateString("en-PK", { day: "numeric", month: "long", year: "numeric" });
  const wholesaleHref = `https://wa.me/${sanitizeWhatsappNumber(storeSettings.whatsapp_number)}?text=${encodeURIComponent(
    `Assalam-o-Alaikum! Please share today's (${today}) 25kg/50kg Gala Mandi wholesale rate list.`,
  )}`;

  return (
    <StoreLayout categories={categories} products={products} currentUser={currentUser}>
      <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
        <span className="text-xs font-bold uppercase tracking-widest text-primary">Price List</span>
        <h1 className="mt-2 font-display text-3xl font-semibold leading-tight sm:text-5xl">
          Dry Fruits, Seeds & Spices Price per kg in Pakistan
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Today&apos;s rates ({today}, PKT) for every dry fruit, edible seed, and spice we sell, sourced from
          Faisalabad&apos;s Grain Market (Gala Mandi). Prices update with daily market movements; cash on delivery is
          available across Pakistan. Need grade &amp; dosage advice?{" "}
          <Link to="/guides" className="font-semibold text-primary underline-offset-2 hover:underline">
            Read our bilingual guides
          </Link>
          .
        </p>

        {(() => {
          const highlights = SPOTLIGHT_IDS.map((id) => products.find((p) => Number(p.id) === id))
            .filter((p): p is NonNullable<typeof p> => Boolean(p))
            .map((p) => {
              const opts = productOptions(p).filter((o) => o.price != null);
              const pick = opts.length ? opts.reduce((m, o) => (Number(o.price) < Number(m.price) ? o : m), opts[0]) : null;
              const price = pick ? Number(pick.price) : p.price != null ? Number(p.price) : null;
              const weight = pick?.weight ?? p.weight;
              if (price == null) return null;
              const name = cleanProductTitle(p.name) || p.name;
              const alias = romanUrduName(name);
              const label = alias && !name.toLowerCase().includes(alias.toLowerCase()) ? `${name} (${alias})` : name;
              const kg = /^\s*1\s*kg\s*$/i.test(weight ?? "") ? price : pricePerKg(price, weight);
              return `${label} Rs ${price.toLocaleString("en-PK")}${weight ? `/${weight}` : ""}${kg != null && kg !== price ? ` (Rs ${kg.toLocaleString("en-PK")}/kg)` : ""}`;
            })
            .filter((s): s is string => Boolean(s));
          if (highlights.length === 0) return null;
          return (
            <div
              data-speakable="true"
              className="mt-5 rounded-sm border-l-4 border-primary bg-muted/60 px-4 py-3 text-sm leading-relaxed text-foreground"
            >
              <strong className="font-semibold text-primary">Quick answer ({today}):</strong>{" "}
              Current Faisalabad grain-market rates at Nadeem Traders include {highlights.join(", ")}. All orders ship with
              Cash on Delivery across Pakistan.
            </div>
          );
        })()}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-sm border border-border bg-card px-4 py-3 text-xs">
          <p className="text-muted-foreground">
            <strong className="text-foreground">Shopkeeper, bakery or restaurant?</strong> Get today&apos;s 25kg / 50kg
            Gala Mandi wholesale rates.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={wholesaleHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center gap-1.5 bg-[#25D366] px-3 font-semibold text-[#0B3D1F] hover:opacity-90"
            >
              <MessageSquare className="h-3.5 w-3.5" /> Wholesale Rates on WhatsApp
            </a>
            <Link
              to="/bulk-orders"
              className="inline-flex h-8 items-center border border-foreground px-3 font-semibold hover:bg-foreground hover:text-background"
            >
              Bulk Quote
            </Link>
          </div>
        </div>

        <JsonLd data={priceListDatasetJsonLd(date, products.length)} />
        <JsonLd data={priceListWebPageJsonLd(date)} />

        {categories.map((cat) => {
          const items = products.filter((p) => p.category_id === cat.id);
          if (items.length === 0) return null;
          return (
            <div key={cat.id} className="mt-10">
              <h2 className="font-display text-2xl font-semibold">
                {cat.name} price list
                {cat.name_ur && (
                  <span lang="ur" className="font-urdu ml-2 text-lg font-normal text-primary">
                    {cat.name_ur}
                  </span>
                )}
              </h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="py-2 pr-3">Product</th>
                      <th className="hidden py-2 pr-3 sm:table-cell">Origin</th>
                      <th className="py-2 pr-3 text-right">Pack price</th>
                      <th className="hidden py-2 pr-3 text-right md:table-cell">Per kg</th>
                      <th className="py-2 text-right">Order</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {items.map((p) => {
                      const options = productOptions(p).filter((o) => o.price != null);
                      const rows = options.length > 0 ? options : [{ name: "", price: p.price, weight: p.weight }];
                      const pick = options.length > 0
                        ? options.reduce((m, o) => (Number(o.price) < Number(m.price) ? o : m), options[0])
                        : null;
                      const view = optionView(p, pick?.name);
                      const canOrder = p.stock !== false && view.price != null;
                      const name = cleanProductTitle(p.name) || p.name;
                      const perKg = rows
                        .map((o) => (/^\s*1\s*kg\s*$/i.test(o.weight ?? "") ? Number(o.price) : pricePerKg(Number(o.price), o.weight)))
                        .find((v): v is number => v != null);
                      return (
                        <tr key={p.id} className="align-top">
                          <td className="py-3 pr-3">
                            <Link to={productPath(p) as any} className="font-semibold text-foreground hover:text-primary">
                              {name}
                            </Link>
                            {p.name_ur && (
                              <span lang="ur" className="font-urdu ml-2 text-muted-foreground">
                                {p.name_ur}
                              </span>
                            )}
                            {p.stock === false && <span className="ml-2 text-xs text-muted-foreground">(out of stock)</span>}
                          </td>
                          <td className="hidden py-3 pr-3 text-muted-foreground sm:table-cell">{p.origin || "–"}</td>
                          <td className="py-3 pr-3 text-right tabular-nums">
                            {rows.map((o) => (
                              <div key={`${o.name}-${o.weight}`}>
                                {o.name && <span className="text-muted-foreground">{o.name}, </span>}
                                {o.weight && <span className="text-muted-foreground">{o.weight}: </span>}
                                <strong>Rs {Number(o.price).toLocaleString("en-PK")}</strong>
                              </div>
                            ))}
                          </td>
                          <td className="hidden py-3 pr-3 text-right tabular-nums md:table-cell">
                            {perKg != null ? <strong>Rs {perKg.toLocaleString("en-PK")}</strong> : "–"}
                          </td>
                          <td className="py-3 text-right whitespace-nowrap">
                            {canOrder ? (
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    addToBag({
                                      ...p,
                                      name,
                                      variant: pick?.name ?? "",
                                      price: view.price,
                                      weight: view.weight,
                                      image_url: view.image_url,
                                    })
                                  }
                                  className="inline-flex h-8 items-center gap-1 bg-foreground px-2.5 text-xs font-semibold text-background hover:opacity-90"
                                >
                                  <Plus className="h-3 w-3" /> Add
                                </button>
                                <a
                                  href={orderLink(
                                    {
                                      name,
                                      variant: pick?.name,
                                      weight: view.weight ?? undefined,
                                      qty: 1,
                                      price: view.price!,
                                      url: `https://nadeemtraders.com${productPath(p)}`,
                                    },
                                    storeSettings.whatsapp_number,
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`Order ${name} on WhatsApp`}
                                  className="inline-flex h-8 w-8 items-center justify-center bg-[#25D366] text-[#0B3D1F] hover:opacity-90"
                                >
                                  <MessageSquare className="h-3.5 w-3.5" />
                                </a>
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">–</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })}

        <div className="mt-12 border-t border-border pt-8">
          <h2 className="font-display text-2xl font-semibold">Frequently asked questions</h2>
          <div className="mt-4 space-y-5">
            {FAQ.map((f) => (
              <div key={f.q}>
                <h3 className="font-semibold">{f.q}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
              </div>
            ))}
          </div>
          <p className="mt-8 text-sm">
            Want to know what to buy?{" "}
            <Link to={"/guides" as any} className="font-semibold text-primary underline-offset-2 hover:underline">
              Read our guides
            </Link>{" "}
            or{" "}
            <Link to={"/bulk-orders" as any} className="font-semibold text-primary underline-offset-2 hover:underline">
              request a bulk quote
            </Link>
            .
          </p>
        </div>
      </section>
    </StoreLayout>
  );
}
