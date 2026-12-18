import { createFileRoute, Link } from "@tanstack/react-router";
import { breadcrumbJsonLd, faqJsonLd, priceListDatasetJsonLd } from "../lib/structured-data";
import { JsonLd } from "../components/json-ld";
import { productOptions, productPath } from "../lib/catalog";
import { StoreLayout, useStoreData, cleanProductTitle, pricePerKg } from "../components/store-layout";

const FAQ = [
  {
    q: "How often are these prices updated?",
    a: "Prices follow Faisalabad's grain market and are updated whenever the market rate changes, usually daily. This page always shows the current price on our store.",
  },
  {
    q: "Is delivery included in the price?",
    a: "Delivery is charged at checkout and is free on larger orders. See the Delivery Info page for the current fee and free-delivery limit.",
  },
  {
    q: "Can I get a wholesale rate?",
    a: "Yes. For shops, restaurants and bulk buyers, request a quote from the Bulk Orders page.",
  },
];

export const Route = createFileRoute("/price-list")({
  // Pakistan time (UTC+5), so the "today" date matches what customers see.
  loader: () => ({ date: new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10) }),
  head: () => ({
    meta: [
      { title: "Dry Fruits, Seeds & Spices Price per kg in Pakistan Today | Nadeem Traders" },
      { name: "description", content: "Today's price per kg and pack price for almonds, pistachios, cashews, walnuts, kalonji, chia seeds, cloves, cardamom, red chilli and more in Pakistan." },
      { property: "og:title", content: "Dry Fruits, Seeds & Spices Price per kg in Pakistan Today | Nadeem Traders" },
      { property: "og:description", content: "Today's price per kg and pack price for almonds, pistachios, cashews, walnuts, kalonji, chia seeds, cloves, cardamom, red chilli and more in Pakistan." },
      { "script:ld+json": breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Price List", path: "/price-list" }]) },
      { "script:ld+json": faqJsonLd(FAQ) },
    ],
  }),
  component: PriceListPage,
});

function PriceListPage() {
  const { date } = Route.useLoaderData();
  const { categories, products, currentUser } = useStoreData();
  const today = new Date(`${date}T12:00:00`).toLocaleDateString("en-PK", { day: "numeric", month: "long", year: "numeric" });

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

        <JsonLd data={priceListDatasetJsonLd(date, products.length)} />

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
                      <th className="py-2 pr-3">Origin</th>
                      <th className="py-2 pr-3 text-right">Pack price</th>
                      <th className="py-2 text-right">Per kg</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {items.map((p) => {
                      const options = productOptions(p).filter((o) => o.price != null);
                      const rows = options.length > 0 ? options : [{ name: "", price: p.price, weight: p.weight }];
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
                          <td className="py-3 pr-3 text-muted-foreground">{p.origin || "–"}</td>
                          <td className="py-3 pr-3 text-right tabular-nums">
                            {rows.map((o) => (
                              <div key={`${o.name}-${o.weight}`}>
                                {o.name && <span className="text-muted-foreground">{o.name}, </span>}
                                {o.weight && <span className="text-muted-foreground">{o.weight}: </span>}
                                <strong>Rs {Number(o.price).toLocaleString("en-PK")}</strong>
                              </div>
                            ))}
                          </td>
                          <td className="py-3 text-right tabular-nums">
                            {perKg != null ? <strong>Rs {perKg.toLocaleString("en-PK")}</strong> : "–"}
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
