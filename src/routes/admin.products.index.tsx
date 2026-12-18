import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Loader2, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { adminDeleteProducts, adminListProducts, adminSetProductStatus } from "../lib/admin";
import { useAdminQuery } from "../components/admin-shell";
import { Badge, Button, EmptyState, PageHeader, Thumb, errorMessage } from "../components/admin-ui";

type View = "all" | "active" | "draft" | "unpriced" | "out_of_stock" | "seo_issues" | "feed_skipped";
const VIEWS: { id: View; label: string }[] = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "draft", label: "Draft" },
  { id: "unpriced", label: "Rate Poochein" },
  { id: "out_of_stock", label: "Out of stock" },
  { id: "seo_issues", label: "SEO issues" },
  { id: "feed_skipped", label: "Feed skipped" },
];

type AdminProductRow = {
  id: number;
  name: string;
  name_ur?: string | null;
  description?: string | null;
  origin?: string | null;
  price?: number | null;
  image_url?: string | null;
  stock?: boolean | null;
  status: string;
  category_name?: string | null;
  variants?: Array<{ price?: number | null; image_url?: string | null }>;
};

function auditProduct(p: AdminProductRow) {
  const variants = Array.isArray(p.variants) ? p.variants : [];
  const hasPrice = p.price != null || variants.some((v) => v.price != null);
  const hasImage = Boolean(
    (p.image_url && !String(p.image_url).startsWith("data:")) ||
      variants.some((v) => v.image_url && !String(v.image_url).startsWith("data:")),
  );
  const missing: string[] = [];
  if (!p.description?.trim()) missing.push("No desc");
  if (!p.name_ur?.trim()) missing.push("No Urdu");
  if (!p.origin?.trim()) missing.push("No origin");
  if (!hasImage) missing.push("No image");
  const outOfStock = p.stock === false;
  const feedSkipped = p.status === "active" && (!hasPrice || !hasImage);
  const hasSeoIssues = p.status === "active" && (missing.length > 0 || !hasPrice);
  return { hasPrice, hasImage, missing, outOfStock, feedSkipped, hasSeoIssues, variantCount: variants.length };
}

export const Route = createFileRoute("/admin/products/")({
  validateSearch: (s: Record<string, unknown>): { view: View } => ({
    view: VIEWS.some((v) => v.id === s.view) ? (s.view as View) : "all",
  }),
  component: ProductsPage,
});

function ProductsPage() {
  const { view } = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: products = [], isLoading } = useAdminQuery(["products"], () => adminListProducts());
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);

  const audited = useMemo(
    () => (products as unknown as AdminProductRow[]).map((p) => ({ product: p, audit: auditProduct(p) })),
    [products],
  );

  const summary = useMemo(() => {
    let seoIssues = 0;
    let unpriced = 0;
    let outOfStock = 0;
    let feedSkipped = 0;
    for (const { product: p, audit } of audited) {
      if (audit.hasSeoIssues) seoIssues++;
      if (!audit.hasPrice) unpriced++;
      if (audit.outOfStock) outOfStock++;
      if (audit.feedSkipped) feedSkipped++;
      void p;
    }
    return { seoIssues, unpriced, outOfStock, feedSkipped };
  }, [audited]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return audited.filter(({ product: p, audit }) => {
      if (view === "active" && p.status !== "active") return false;
      if (view === "draft" && p.status !== "draft") return false;
      if (view === "unpriced" && audit.hasPrice) return false;
      if (view === "out_of_stock" && !audit.outOfStock) return false;
      if (view === "seo_issues" && !audit.hasSeoIssues) return false;
      if (view === "feed_skipped" && !audit.feedSkipped) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.name_ur ?? "").includes(query.trim()) ||
        (p.category_name ?? "").toLowerCase().includes(q) ||
        (p.origin ?? "").toLowerCase().includes(q)
      );
    });
  }, [audited, view, query]);

  const allChecked = rows.length > 0 && rows.every((r) => selected.includes(r.product.id));
  const toggleAll = () => setSelected(allChecked ? [] : rows.map((r) => r.product.id));
  const toggle = (id: number) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const bulk = async (action: "active" | "draft" | "delete") => {
    if (action === "delete" && !confirm(`Delete ${selected.length} product(s)? This can't be undone.`)) return;
    setBusy(true);
    try {
      if (action === "delete") await adminDeleteProducts({ data: { ids: selected } });
      else await adminSetProductStatus({ data: { ids: selected, status: action } });
      toast.success(action === "delete" ? "Products deleted" : `Set ${selected.length} product(s) as ${action}`);
      setSelected([]);
      await qc.invalidateQueries({ queryKey: ["admin"] });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Products"
        actions={
          <Button
            variant="primary"
            onClick={() => navigate({ to: "/admin/products/$productId" as any, params: { productId: "new" } as any })}
          >
            <Plus className="h-4 w-4" /> Add product
          </Button>
        }
      />

      {!isLoading && (
        <div className="mb-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
          {[
            { label: "SEO checklist issues", count: summary.seoIssues, target: "seo_issues" as View },
            { label: "Rate Poochein (no offer)", count: summary.unpriced, target: "unpriced" as View },
            { label: "Out of stock", count: summary.outOfStock, target: "out_of_stock" as View },
            { label: "Skipped in Merchant Feed", count: summary.feedSkipped, target: "feed_skipped" as View },
          ].map((item) => (
            <Link
              key={item.target}
              to="/admin/products"
              search={{ view: item.target }}
              className={`rounded-xl bg-white p-3.5 shadow-[0_1px_0_0_rgba(26,26,26,0.07)] ring-1 transition hover:bg-[#FAFAFA] ${
                view === item.target ? "ring-[#1A1A1A]" : "ring-black/[0.06]"
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs text-[#616161]">
                <span className="truncate font-medium">{item.label}</span>
                {item.count > 0 ? (
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
                )}
              </div>
              <p className="mt-1.5 text-xl font-bold tabular-nums text-[#1A1A1A]">{item.count}</p>
            </Link>
          ))}
        </div>
      )}

      <div className="overflow-hidden rounded-xl bg-white shadow-[0_1px_0_0_rgba(26,26,26,0.07)] ring-1 ring-black/[0.06]">
        <div className="flex flex-wrap items-center gap-2 border-b border-[#EBEBEB] px-2 py-2">
          <div className="flex gap-1 overflow-x-auto">
            {VIEWS.map((v) => (
              <Link
                key={v.id}
                to={"/admin/products" as any}
                search={{ view: v.id } as any}
                onClick={() => setSelected([])}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-[13px] font-semibold ${
                  view === v.id ? "bg-[#EBEBEB] text-[#303030]" : "text-[#616161] hover:bg-[#F7F7F7]"
                }`}
              >
                {v.label}
              </Link>
            ))}
          </div>
          <div className="relative ml-auto w-full sm:w-64">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8A8A]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products"
              className="w-full rounded-lg border border-[#C9C9C9] py-1.5 pl-8 pr-3 text-[16px] outline-none focus:border-[#005BD3] focus:ring-2 focus:ring-[#005BD3]/30 sm:text-[13px]"
            />
          </div>
        </div>

        {selected.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 border-b border-[#EBEBEB] bg-[#F7F7F7] px-4 py-2">
            <span className="text-[13px] font-semibold">{selected.length} selected</span>
            <div className="ml-auto flex gap-2">
              <Button onClick={() => bulk("active")} loading={busy}>Set as active</Button>
              <Button onClick={() => bulk("draft")} loading={busy}>Set as draft</Button>
              <Button variant="critical" onClick={() => bulk("delete")} loading={busy}>Delete</Button>
            </div>
          </div>
        )}

        {isLoading ? (
          <Loader2 className="mx-auto my-16 h-6 w-6 animate-spin text-[#616161]" />
        ) : rows.length === 0 ? (
          <EmptyState
            title={query ? "No products match your search" : "No products in this filter"}
            body={query ? "Try a different name, category or origin." : "Everything looks clean for this check."}
          />
        ) : (
          <table className="w-full text-left text-[13px]">
            <thead className="hidden bg-[#F7F7F7] text-xs font-semibold text-[#616161] md:table-header-group">
              <tr>
                <th className="w-10 px-4 py-2">
                  <input type="checkbox" checked={allChecked} onChange={toggleAll} aria-label="Select all" className="h-4 w-4 accent-[#303030]" />
                </th>
                <th className="py-2 pr-3">Product</th>
                <th className="py-2 pr-3">Status &amp; SEO Health</th>
                <th className="py-2 pr-3">Category</th>
                <th className="py-2 pr-3">Origin</th>
                <th className="py-2 pr-4 text-right">Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EBEBEB]">
              {rows.map(({ product: p, audit }) => (
                <tr
                  key={p.id}
                  onClick={() => navigate({ to: "/admin/products/$productId" as any, params: { productId: String(p.id) } as any })}
                  className="cursor-pointer hover:bg-[#FAFAFA]"
                >
                  <td className="w-10 px-4 py-2.5 align-middle" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selected.includes(p.id)}
                      onChange={() => toggle(p.id)}
                      aria-label={`Select ${p.name}`}
                      className="h-4 w-4 accent-[#303030]"
                    />
                  </td>
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-3">
                      <Thumb src={p.image_url} alt={p.name} />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#303030]">
                          {p.name}
                          {audit.variantCount > 0 && (
                            <span className="ml-1.5 text-[11px] font-normal text-[#616161]">
                              ({audit.variantCount} variants)
                            </span>
                          )}
                        </p>
                        {p.name_ur && (
                          <p lang="ur" className="font-urdu truncate text-xs text-[#616161]">{p.name_ur}</p>
                        )}
                        <p className="mt-0.5 text-xs text-[#616161] md:hidden">
                          {p.category_name} · {audit.hasPrice && p.price != null ? `Rs. ${Number(p.price).toLocaleString()}` : audit.hasPrice ? "Variant rates" : "Rate Poochein"}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 pr-3">
                    <div className="flex flex-wrap items-center gap-1">
                      <Badge tone={p.status}>{p.status === "active" ? "Active" : "Draft"}</Badge>
                      {audit.outOfStock && <Badge tone="critical">Out of stock</Badge>}
                      {audit.feedSkipped && <Badge tone="warning">Feed skipped</Badge>}
                      {audit.missing.map((flag) => (
                        <Badge key={flag} tone="neutral">
                          {flag}
                        </Badge>
                      ))}
                    </div>
                  </td>
                  <td className="hidden py-2.5 pr-3 text-[#616161] md:table-cell">{p.category_name}</td>
                  <td className="hidden py-2.5 pr-3 text-[#616161] md:table-cell">{p.origin ?? "—"}</td>
                  <td className="hidden py-2.5 pr-4 text-right md:table-cell">
                    {audit.hasPrice ? (
                      p.price != null ? (
                        <span className="font-medium">Rs. {Number(p.price).toLocaleString()}</span>
                      ) : (
                        <span className="text-xs text-[#616161]">Variant rates</span>
                      )
                    ) : (
                      <Badge tone="warning">Rate Poochein</Badge>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <p className="mt-3 text-center text-xs text-[#616161]">{rows.length} of {(products as any[]).length} products</p>
    </>
  );
}
