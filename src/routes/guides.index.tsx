import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { getPublicGuides } from "../lib/actions";
import { breadcrumbJsonLd } from "../lib/structured-data";
import { StoreLayout, useStoreData } from "../components/store-layout";

export const Route = createFileRoute("/guides/")({
  loader: () => getPublicGuides(),
  head: () => ({
    meta: [
      { title: "Dry Fruits, Seeds & Spices Guides – Benefits & Uses | Nadeem Traders" },
      { name: "description", content: "Urdu & English guides for chia, kalonji, sonf, alsi, haldi, badam, akhrot, pista, kaju, kishmish, lal mirch, garam masala, oats, zeera, laung & more." },
      { property: "og:title", content: "Dry Fruits, Seeds & Spices Guides – Benefits & Uses | Nadeem Traders" },
      { property: "og:description", content: "Urdu & English guides for chia, kalonji, sonf, alsi, haldi, badam, akhrot, pista, kaju, kishmish, lal mirch, garam masala, oats, zeera, laung & more." },
      { "script:ld+json": breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Guides", path: "/guides" }]) },
    ],
  }),
  component: GuidesIndexPage,
});

function GuidesIndexPage() {
  const guides = Route.useLoaderData();
  const { categories, products, currentUser } = useStoreData();
  return (
    <StoreLayout categories={categories} products={products} currentUser={currentUser}>
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <span className="text-xs font-bold uppercase tracking-widest text-primary">Guides</span>
        <h1 className="mt-2 font-display text-4xl font-semibold sm:text-5xl">Fayde, Uses aur Tips</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Practical guides on dry fruits, seeds and spices: what they are good for, how to use them at home, and how to buy
          good quality. Want today's rates? See the{" "}
          <Link to="/price-list" className="font-semibold text-primary underline-offset-2 hover:underline">
            live price list
          </Link>
          .
        </p>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {guides.map((g) => (
            <Link
              key={g.slug}
              to="/guides/$slug"
              params={{ slug: g.slug }}
              className="group flex flex-col overflow-hidden rounded-sm border border-border bg-card transition-shadow hover:shadow-md"
            >
              <div className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-muted/40">
                <picture className="h-full w-full">
                  <source srcSet={g.image.replace(/\.jpe?g$/, ".webp")} type="image/webp" />
                  <img
                    src={g.image}
                    alt={g.imageAlt}
                    loading="lazy"
                    className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </picture>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p lang="ur" className="font-urdu text-lg text-primary">
                  {g.urduTitle}
                </p>
                <h2 className="mt-1 font-display text-xl font-semibold leading-snug">{g.title}</h2>
                <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{g.description}</p>
                <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-primary">
                  Read guide <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </StoreLayout>
  );
}
