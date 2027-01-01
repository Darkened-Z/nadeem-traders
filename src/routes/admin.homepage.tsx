import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Loader2, RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import { adminGetSettings, adminListCategories, adminListProducts, adminSaveSettings } from "../lib/admin";
import { DEFAULT_STORE_SETTINGS, parseCsvIds } from "../lib/store-settings";
import { useAdminQuery } from "../components/admin-shell";
import { Button, Card, Field, PageHeader, errorMessage, inputClass } from "../components/admin-ui";
import { TempHeroCard } from "../components/admin-temp-hero-card";

export const Route = createFileRoute("/admin/homepage")({
  component: HomepagePage,
});

interface SimpleCategory {
  id: number;
  name: string;
}

interface SimpleProduct {
  id: number;
  name: string;
  status: string;
}

function toggleCsvId(raw: string, id: number): string {
  const current = parseCsvIds(raw);
  const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
  return next.join(",");
}

function HomepagePage() {
  const qc = useQueryClient();
  const { data: settings, isLoading } = useAdminQuery(["settings"], () => adminGetSettings());
  const { data: catRows } = useAdminQuery(["categories"], () => adminListCategories());
  const { data: prodRows } = useAdminQuery(["products"], () => adminListProducts());
  const [form, setForm] = useState<Record<string, string>>(DEFAULT_STORE_SETTINGS);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) {
      setForm((prev) => ({ ...prev, ...settings }));
    }
  }, [settings]);

  const update = (key: string, val: string) => {
    setForm((prev) => ({ ...prev, [key]: val }));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminSaveSettings({ data: form });
      toast.success("Homepage updated and published!");
      await qc.invalidateQueries({ queryKey: ["admin"] });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (isLoading && !settings) {
    return <Loader2 className="mx-auto mt-20 h-6 w-6 animate-spin text-[#616161]" />;
  }

  const categories = (catRows ?? []) as unknown as SimpleCategory[];
  const products = ((prodRows ?? []) as unknown as SimpleProduct[]).filter((p) => p.status === "active");
  const selectedCats = parseCsvIds(form.featured_category_ids);
  const selectedProds = parseCsvIds(form.trending_product_ids);

  return (
    <form onSubmit={handleSave} className="space-y-5">
      <PageHeader
        title="Homepage Editor"
        actions={
          <div className="flex items-center gap-2">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#303030] ring-1 ring-black/10 hover:bg-[#FAFAFA]"
            >
              Preview Home <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <Button type="submit" variant="primary" loading={saving}>
              <Save className="h-4 w-4" /> Publish Homepage
            </Button>
          </div>
        }
      />

      <TempHeroCard form={form} update={update} />

      <Card title="Hero Banner Copy &amp; Buttons">
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Eyebrow Tag">
              <input
                type="text"
                value={form.hero_eyebrow ?? ""}
                onChange={(e) => update("hero_eyebrow", e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Main Hero Headline">
              <input
                type="text"
                required
                value={form.hero_title ?? ""}
                onChange={(e) => update("hero_title", e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>
          <Field label="Hero Subtitle">
            <textarea
              rows={2}
              value={form.hero_subtitle ?? ""}
              onChange={(e) => update("hero_subtitle", e.target.value)}
              className={inputClass}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Primary CTA Button">
              <input
                type="text"
                value={form.hero_primary_cta ?? ""}
                onChange={(e) => update("hero_primary_cta", e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Secondary CTA Button">
              <input
                type="text"
                value={form.hero_secondary_cta ?? ""}
                onChange={(e) => update("hero_secondary_cta", e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>
        </div>
      </Card>

      <Card
        title="Shop By Category — Featured Order"
        action={
          selectedCats.length > 0 ? (
            <button
              type="button"
              onClick={() => update("featured_category_ids", "")}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#005BD3] hover:underline"
            >
              <RotateCcw className="h-3 w-3" /> Show all (default)
            </button>
          ) : null
        }
      >
        <p className="mb-3 text-xs text-[#616161]">
          Click categories to choose which collections appear first in &ldquo;Shop By Category&rdquo; on the homepage (leave empty to show all in catalog order).
        </p>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => {
            const active = selectedCats.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => update("featured_category_ids", toggleCsvId(form.featured_category_ids ?? "", c.id))}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active ? "bg-[#0B4A36] text-white" : "bg-[#F4F4F5] text-[#303030] hover:bg-[#E4E4E7]"
                }`}
              >
                {c.name}
              </button>
            );
          })}
        </div>
      </Card>

      <Card
        title="Trending Commodities Rail"
        action={
          selectedProds.length > 0 ? (
            <button
              type="button"
              onClick={() => update("trending_product_ids", "")}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#005BD3] hover:underline"
            >
              <RotateCcw className="h-3 w-3" /> Auto-select (1 per category)
            </button>
          ) : null
        }
      >
        <p className="mb-3 text-xs text-[#616161]">
          Pick custom products for the Trending rail ({selectedProds.length} selected; leave empty for automatic pick).
        </p>
        <div className="flex max-h-56 flex-wrap gap-1.5 overflow-y-auto rounded-lg border border-[#EBEBEB] p-2.5">
          {products.map((p) => {
            const active = selectedProds.includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => update("trending_product_ids", toggleCsvId(form.trending_product_ids ?? "", p.id))}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  active ? "bg-[#1A1A1A] text-white" : "bg-[#F4F4F5] text-[#303030] hover:bg-[#E4E4E7]"
                }`}
              >
                {p.name}
              </button>
            );
          })}
        </div>
      </Card>

      <Card title="Wholesale / Bulk Quotation Band">
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Section Title">
              <input
                type="text"
                value={form.wholesale_band_title ?? ""}
                onChange={(e) => update("wholesale_band_title", e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="WhatsApp Button Label">
              <input
                type="text"
                value={form.wholesale_band_cta ?? ""}
                onChange={(e) => update("wholesale_band_cta", e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Lead Description">
              <input
                type="text"
                value={form.wholesale_band_subtitle ?? ""}
                onChange={(e) => update("wholesale_band_subtitle", e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Highlighted Tagline">
              <input
                type="text"
                value={form.wholesale_band_highlight ?? ""}
                onChange={(e) => update("wholesale_band_highlight", e.target.value)}
                className={inputClass}
              />
            </Field>
          </div>
        </div>
      </Card>
    </form>
  );
}
