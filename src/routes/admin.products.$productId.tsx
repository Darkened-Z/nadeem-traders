import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ChevronDown, ChevronUp, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  adminDeleteProducts,
  adminGetProduct,
  adminListCategories,
  adminSaveProduct,
  type ProductInput,
  type ProductVariantInput,
} from "../lib/admin";
import { cleanProductTitle, productPath } from "../lib/catalog";
import { useAdminQuery } from "../components/admin-shell";
import { Button, Card, Field, PageHeader, errorMessage, inputClass } from "../components/admin-ui";
import { AdminImageUploadField } from "../components/admin-image-upload";
import { CharCount, SerpPreview } from "../components/admin-seo-preview";

export const Route = createFileRoute("/admin/products/$productId")({
  component: ProductEditor,
});

type VariantRow = {
  id?: number;
  name: string;
  short_name: string;
  name_ur: string;
  price: string;
  weight: string;
  image_url: string;
  status: "active" | "draft";
};

type Form = {
  name: string;
  name_ur: string;
  description: string;
  origin: string;
  weight: string;
  price: string;
  category_id: string;
  image_url: string;
  stock: boolean;
  status: "active" | "draft";
  seo_title: string;
  seo_description: string;
  image_alt: string;
  variants: VariantRow[];
};

const EMPTY: Form = {
  name: "",
  name_ur: "",
  description: "",
  origin: "",
  weight: "",
  price: "",
  category_id: "",
  image_url: "",
  stock: true,
  status: "active",
  seo_title: "",
  seo_description: "",
  image_alt: "",
  variants: [],
};

function toForm(p: any): Form {
  const variants: VariantRow[] = Array.isArray(p.variants)
    ? (p.variants as Array<Record<string, unknown>>).map((v) => ({
        id: v.id != null ? Number(v.id) : undefined,
        name: String(v.name ?? ""),
        short_name: String(v.short_name ?? ""),
        name_ur: String(v.name_ur ?? ""),
        price: v.price == null ? "" : String(v.price),
        weight: String(v.weight ?? ""),
        image_url: String(v.image_url ?? ""),
        status: v.status === "draft" ? "draft" : "active",
      }))
    : [];
  return {
    name: p.name ?? "",
    name_ur: p.name_ur ?? "",
    description: p.description ?? "",
    origin: p.origin ?? "",
    weight: p.weight ?? "",
    price: p.price == null ? "" : String(p.price),
    category_id: p.category_id == null ? "" : String(p.category_id),
    image_url: p.image_url ?? "",
    stock: p.stock !== false,
    status: p.status === "draft" ? "draft" : "active",
    seo_title: p.seo_title ?? "",
    seo_description: p.seo_description ?? "",
    image_alt: p.image_alt ?? "",
    variants,
  };
}

function ProductEditor() {
  const { productId } = Route.useParams();
  const isNew = productId === "new";
  const navigate = useNavigate();
  const qc = useQueryClient();

  const categories = useAdminQuery(["categories"], () => adminListCategories());
  const product = useAdminQuery(["product", productId], () =>
    isNew ? Promise.resolve(null) : adminGetProduct({ data: { id: Number(productId) } }),
  );

  const initial = useMemo(() => (product.data ? toForm(product.data) : EMPTY), [product.data]);
  const [form, setForm] = useState<Form>(initial);
  const [saving, setSaving] = useState(false);
  const [openVariantImg, setOpenVariantImg] = useState<number | null>(null);

  useEffect(() => setForm(initial), [initial]);
  useEffect(() => {
    if (isNew && !form.category_id && categories.data?.length) {
      setForm((f) => ({ ...f, category_id: String((categories.data as any[])[0].id) }));
    }
  }, [isNew, categories.data, form.category_id]);

  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));

  const addVariant = () => {
    setForm((f) => ({
      ...f,
      variants: [
        ...f.variants,
        { name: "", short_name: "", name_ur: "", price: "", weight: f.weight || "250g", image_url: "", status: "active" },
      ],
    }));
  };

  const updateVariant = <K extends keyof VariantRow>(idx: number, key: K, val: VariantRow[K]) => {
    setForm((f) => ({
      ...f,
      variants: f.variants.map((v, i) => (i === idx ? { ...v, [key]: val } : v)),
    }));
  };

  const moveVariant = (idx: number, dir: -1 | 1) => {
    const next = idx + dir;
    setForm((f) => {
      if (next < 0 || next >= f.variants.length) return f;
      const copy = [...f.variants];
      [copy[idx], copy[next]] = [copy[next], copy[idx]];
      return { ...f, variants: copy };
    });
  };

  const removeVariant = (idx: number) => {
    setForm((f) => ({ ...f, variants: f.variants.filter((_, i) => i !== idx) }));
    if (openVariantImg === idx) setOpenVariantImg(null);
  };

  const save = async () => {
    if (!form.name.trim()) return toast.error("Title is required");
    if (form.price.trim() && !(Number(form.price) >= 0)) return toast.error("Price must be a number");
    for (const v of form.variants) {
      if (!v.name.trim()) return toast.error("Every variant must have a name");
      if (v.price.trim() && !(Number(v.price) >= 0)) return toast.error(`Invalid price for variant "${v.name}"`);
    }
    setSaving(true);
    try {
      const variantsPayload: ProductVariantInput[] = form.variants.map((v) => ({
        id: v.id,
        name: v.name.trim(),
        short_name: v.short_name.trim() || null,
        name_ur: v.name_ur.trim() || null,
        price: v.price.trim() ? Number(v.price) : null,
        weight: v.weight.trim() || null,
        image_url: v.image_url.trim() || null,
        status: v.status,
      }));
      const payload: ProductInput = {
        id: isNew ? undefined : Number(productId),
        name: form.name,
        name_ur: form.name_ur || null,
        description: form.description || null,
        origin: form.origin || null,
        weight: form.weight || null,
        price: form.price.trim() ? Number(form.price) : null,
        category_id: Number(form.category_id),
        image_url: form.image_url || null,
        stock: form.stock,
        status: form.status,
        seo_title: form.seo_title.trim() || null,
        seo_description: form.seo_description.trim() || null,
        image_alt: form.image_alt.trim() || null,
        variants: variantsPayload,
      };
      const saved: any = await adminSaveProduct({ data: payload });
      await qc.invalidateQueries({ queryKey: ["admin"] });
      toast.success(isNew ? "Product created" : "Product saved");
      if (isNew) {
        navigate({ to: "/admin/products/$productId" as any, params: { productId: String(saved.id) } as any, replace: true });
      }
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!confirm(`Delete “${form.name}”? This can't be undone.`)) return;
    try {
      await adminDeleteProducts({ data: { ids: [Number(productId)] } });
      await qc.invalidateQueries({ queryKey: ["admin"] });
      toast.success("Product deleted");
      navigate({ to: "/admin/products" as any });
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  if (product.isLoading || categories.isLoading) {
    return <Loader2 className="mx-auto mt-20 h-6 w-6 animate-spin text-[#616161]" />;
  }
  if (!isNew && !product.data) {
    return <p className="mt-20 text-center text-[13px] text-[#616161]">Product not found.</p>;
  }

  const displayName = cleanProductTitle(form.name) || form.name || "Product";
  const lowestVariant = form.variants
    .map((v) => ({ price: v.price.trim() ? Number(v.price) : null, weight: v.weight }))
    .filter((v): v is { price: number; weight: string } => v.price != null && Number.isFinite(v.price))
    .sort((a, b) => a.price - b.price)[0];
  const previewPrice = lowestVariant?.price ?? (form.price.trim() ? Number(form.price) : null);
  const previewWeight = lowestVariant?.weight || form.weight;
  const autoSeoTitle =
    [
      form.name_ur ? `${displayName} (${form.name_ur})` : displayName,
      previewWeight || null,
      previewPrice != null ? `– Rs ${previewPrice}` : null,
    ]
      .filter(Boolean)
      .join(" ") + " | Nadeem Traders";
  const autoSeoDesc = `${displayName}${form.name_ur ? ` (${form.name_ur})` : ""} price in Pakistan${previewPrice != null ? `: Rs ${previewPrice}${previewWeight ? ` for ${previewWeight}` : ""}` : ""}${form.origin ? `, from ${form.origin}` : ""}. ${form.description ? `${form.description.slice(0, 80)} ` : ""}Cash on delivery across Pakistan.`;
  const effectiveSeoTitle = form.seo_title.trim() || autoSeoTitle;
  const effectiveSeoDesc = form.seo_description.trim() || autoSeoDesc;
  const previewPath = isNew
    ? "/product/new-product"
    : productPath({ id: Number(productId), name: form.name || "product" });

  return (
    <>
      {dirty && (
        <div className="fixed inset-x-0 top-0 z-50 flex h-14 items-center gap-3 bg-[#1A1A1A] px-4 text-white">
          <span className="text-[13px] font-semibold">Unsaved changes</span>
          <div className="ml-auto flex gap-2">
            <button
              type="button"
              onClick={() => setForm(initial)}
              className="rounded-lg px-3 py-1.5 text-[13px] font-semibold text-white/80 hover:bg-white/10"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-[13px] font-semibold text-[#303030] disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save
            </button>
          </div>
        </div>
      )}

      <PageHeader
        title={isNew ? "Add product" : form.name || "Untitled product"}
        back={
          <button
            type="button"
            onClick={() => navigate({ to: "/admin/products" as any })}
            className="grid h-8 w-8 place-items-center rounded-lg hover:bg-black/5"
            aria-label="Back to products"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <div className="space-y-4">
          <Card>
            <div className="space-y-4">
              <Field label="Title">
                <input
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                  placeholder="e.g. Green Cardamom"
                  className={inputClass}
                />
              </Field>
              <Field label="Urdu title">
                <input
                  dir="rtl"
                  lang="ur"
                  value={form.name_ur}
                  onChange={(e) => set("name_ur", e.target.value)}
                  placeholder="سبز الائچی"
                  className={`${inputClass} font-urdu text-lg sm:text-lg`}
                />
              </Field>
              <Field label="Description">
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                  placeholder="Grade, taste, how it's packed…"
                  className={`${inputClass} resize-y`}
                />
              </Field>
            </div>
          </Card>

          <Card title="Media">
            <div className="space-y-4">
              <AdminImageUploadField
                value={form.image_url}
                onChange={(url) => set("image_url", url)}
                label="Product Photo"
                help="Drag & drop any photo from your device, or choose from our existing store library. Images are automatically optimized to crisp WebP."
              />
              <Field
                label="Image Alt Text (optional)"
                help="Descriptive alt text for accessibility and Google Images. Leave blank to auto-generate from name and variant."
              >
                <input
                  value={form.image_alt}
                  onChange={(e) => set("image_alt", e.target.value)}
                  placeholder={`${displayName}${form.name_ur ? ` (${form.name_ur})` : ""} — Nadeem Traders`}
                  className={inputClass}
                />
              </Field>
            </div>
          </Card>

          <Card title="Pricing">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Default Price"
                help={
                  form.variants.length > 0
                    ? "Fallback rate — when variants exist below, storefront pricing uses variant prices."
                    : "Leave empty to show “Rate Poochein” (rate on WhatsApp)."
                }
              >
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-[#616161]">
                    Rs.
                  </span>
                  <input
                    inputMode="numeric"
                    value={form.price}
                    onChange={(e) => set("price", e.target.value.replace(/[^\d.]/g, ""))}
                    placeholder="0"
                    className={`${inputClass} pl-10`}
                  />
                </div>
              </Field>
              <Field label="Default Pack size" help="e.g. 250g, 500g, 1kg">
                <input
                  value={form.weight}
                  onChange={(e) => set("weight", e.target.value)}
                  placeholder="500g"
                  className={inputClass}
                />
              </Field>
            </div>
          </Card>

          <Card
            title={`Variants & Pack Sizes (${form.variants.length})`}
            action={
              <Button onClick={addVariant}>
                <Plus className="h-3.5 w-3.5" /> Add variant
              </Button>
            }
          >
            {form.variants.length === 0 ? (
              <p className="text-xs text-[#616161]">
                No variants yet. Add grades (e.g. With Cap / Without Cap, Powder / Whole) or pack sizes (250g, 500g, 1kg) to manage them directly here and in Daily Rates.
              </p>
            ) : (
              <div className="space-y-3">
                {form.variants.map((v, idx) => (
                  <div key={v.id ?? `new-${idx}`} className="rounded-xl border border-[#EBEBEB] bg-[#FAFAFA] p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#303030]">
                          Variant #{idx + 1} {v.name ? `— ${v.name}` : ""}
                        </span>
                        {v.status === "draft" && (
                          <span className="rounded-full bg-[#EBEBEB] px-2 py-0.5 text-[10px] font-semibold text-[#616161]">
                            Draft
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <select
                          aria-label={`Status for ${v.name || `variant ${idx + 1}`}`}
                          value={v.status}
                          onChange={(e) => updateVariant(idx, "status", e.target.value === "draft" ? "draft" : "active")}
                          className="h-7 rounded border border-[#E3E3E3] bg-white px-2 text-xs font-medium text-[#303030]"
                        >
                          <option value="active">Active</option>
                          <option value="draft">Draft</option>
                        </select>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveVariant(idx, -1)}
                          className="grid h-7 w-7 place-items-center rounded text-[#616161] hover:bg-black/5 disabled:opacity-30"
                          aria-label="Move variant up"
                        >
                          <ChevronUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === form.variants.length - 1}
                          onClick={() => moveVariant(idx, 1)}
                          className="grid h-7 w-7 place-items-center rounded text-[#616161] hover:bg-black/5 disabled:opacity-30"
                          aria-label="Move variant down"
                        >
                          <ChevronDown className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeVariant(idx)}
                          className="grid h-7 w-7 place-items-center rounded text-[#C70A24] hover:bg-[#FEE2E2]"
                          aria-label="Remove variant"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <Field label="Name *">
                        <input
                          value={v.name}
                          onChange={(e) => updateVariant(idx, "name", e.target.value)}
                          placeholder="e.g. Without Cap / 500g"
                          className={inputClass}
                        />
                      </Field>
                      <Field label="Urdu label">
                        <input
                          dir="rtl"
                          lang="ur"
                          value={v.name_ur}
                          onChange={(e) => updateVariant(idx, "name_ur", e.target.value)}
                          placeholder="بغیر چھلکا"
                          className={`${inputClass} font-urdu`}
                        />
                      </Field>
                      <Field label="Pack weight">
                        <input
                          value={v.weight}
                          onChange={(e) => updateVariant(idx, "weight", e.target.value)}
                          placeholder="250g"
                          className={inputClass}
                        />
                      </Field>
                      <Field label="Price (Rs.)">
                        <input
                          inputMode="numeric"
                          value={v.price}
                          onChange={(e) => updateVariant(idx, "price", e.target.value.replace(/[^\d.]/g, ""))}
                          placeholder="Rate Poochein"
                          className={inputClass}
                        />
                      </Field>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 items-end">
                      <Field label="Short chip label (optional)">
                        <input
                          value={v.short_name}
                          onChange={(e) => updateVariant(idx, "short_name", e.target.value)}
                          placeholder="e.g. Giri, Powder, Whole"
                          className={inputClass}
                        />
                      </Field>
                      <div className="flex items-center justify-between gap-2 rounded-lg border border-[#E3E3E3] bg-white px-3 py-2">
                        <span className="truncate text-xs text-[#616161]">
                          {v.image_url ? "Variant image set" : "Uses main product photo"}
                        </span>
                        <button
                          type="button"
                          onClick={() => setOpenVariantImg(openVariantImg === idx ? null : idx)}
                          className="shrink-0 text-xs font-semibold text-[#1A1A1A] underline"
                        >
                          {openVariantImg === idx ? "Hide photo" : "Set photo"}
                        </button>
                      </div>
                    </div>

                    {openVariantImg === idx && (
                      <div className="rounded-lg bg-white p-3 ring-1 ring-black/5">
                        <AdminImageUploadField
                          value={v.image_url}
                          onChange={(url) => updateVariant(idx, "image_url", url)}
                          label={`Photo for ${v.name || `Variant #${idx + 1}`}`}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title="Search Engine Listing (SEO)">
            <div className="space-y-4">
              <SerpPreview title={effectiveSeoTitle} description={effectiveSeoDesc} path={previewPath} />
              <Field
                label="Custom SEO Title (optional)"
                help="Leave blank to auto-generate with pack size and live PKR price."
              >
                <div className="space-y-1">
                  <input
                    value={form.seo_title}
                    onChange={(e) => set("seo_title", e.target.value)}
                    placeholder={autoSeoTitle}
                    className={inputClass}
                  />
                  <div className="flex justify-end">
                    <CharCount value={effectiveSeoTitle} idealMax={60} hardMax={68} />
                  </div>
                </div>
              </Field>
              <Field
                label="Custom Meta Description (optional)"
                help="Aim for 120–155 characters with Urdu/English keywords and COD delivery."
              >
                <div className="space-y-1">
                  <textarea
                    rows={3}
                    value={form.seo_description}
                    onChange={(e) => set("seo_description", e.target.value)}
                    placeholder={autoSeoDesc}
                    className={`${inputClass} resize-y`}
                  />
                  <div className="flex justify-end">
                    <CharCount value={effectiveSeoDesc} idealMax={155} hardMax={165} />
                  </div>
                </div>
              </Field>
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card title="Status">
            <select value={form.status} onChange={(e) => set("status", e.target.value as Form["status"])} className={inputClass}>
              <option value="active">Active</option>
              <option value="draft">Draft</option>
            </select>
            <p className="mt-2 text-xs text-[#616161]">Drafts are hidden from the store and sitemap.</p>
          </Card>

          <Card title="Product organization">
            <div className="space-y-4">
              <Field label="Category">
                <select value={form.category_id} onChange={(e) => set("category_id", e.target.value)} className={inputClass}>
                  {(categories.data as any[] | undefined)?.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Origin" help="Country or region, e.g. Iran, Sindh, Pakistan">
                <input value={form.origin} onChange={(e) => set("origin", e.target.value)} className={inputClass} />
              </Field>
            </div>
          </Card>

          <Card title="Inventory">
            <label className="flex items-center gap-2 text-[13px]">
              <input
                type="checkbox"
                checked={form.stock}
                onChange={(e) => set("stock", e.target.checked)}
                className="h-4 w-4 accent-[#303030]"
              />
              In stock
            </label>
          </Card>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-[#E3E3E3] pt-4">
        {!isNew ? (
          <Button variant="critical" onClick={remove}>
            Delete product
          </Button>
        ) : (
          <span />
        )}
        <Button variant="primary" onClick={save} loading={saving} disabled={!dirty && !isNew}>
          Save
        </Button>
      </div>
    </>
  );
}
