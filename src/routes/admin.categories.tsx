import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, ChevronUp, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { adminDeleteCategory, adminListCategories, adminMoveCategory, adminSaveCategory, adminSetCategoryStatus } from "../lib/admin";
import { CATEGORY_COPY } from "../lib/category-copy";
import { categoryPath, slugify } from "../lib/catalog";
import { useAdminQuery } from "../components/admin-shell";
import { Badge, Button, EmptyState, Field, Modal, PageHeader, Thumb, errorMessage, inputClass } from "../components/admin-ui";
import { AdminImageUploadField } from "../components/admin-image-upload";
import { CharCount, SerpPreview } from "../components/admin-seo-preview";

export const Route = createFileRoute("/admin/categories")({
  component: CategoriesPage,
});

type FaqItem = { q: string; a: string };

type Editing = {
  id?: number;
  name: string;
  name_ur: string;
  image_url: string;
  status: "active" | "draft";
  seo_title: string;
  seo_description: string;
  image_alt: string;
  seo_intro: string;
  seo_faq: FaqItem[];
};

type CategoryRow = {
  id: number;
  name: string;
  name_ur?: string | null;
  image_url?: string | null;
  status?: string | null;
  seo_title?: string | null;
  seo_description?: string | null;
  image_alt?: string | null;
  seo_intro?: string | null;
  seo_faq?: unknown;
  product_count: number;
};

function parseFaq(raw: unknown): FaqItem[] {
  const normalize = (arr: unknown[]): FaqItem[] =>
    arr
      .filter((f): f is Record<string, unknown> => Boolean(f && typeof f === "object"))
      .filter((f) => Boolean(f.q || f.a))
      .map((f) => ({ q: String(f.q ?? ""), a: String(f.a ?? "") }));
  if (Array.isArray(raw)) return normalize(raw);
  if (typeof raw === "string") {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) return normalize(parsed);
    } catch {
      return [];
    }
  }
  return [];
}

function CategoriesPage() {
  const qc = useQueryClient();
  const { data: categories = [], isLoading } = useAdminQuery(["categories"], () => adminListCategories());
  const [editing, setEditing] = useState<Editing | null>(null);
  const [saving, setSaving] = useState(false);
  const [moving, setMoving] = useState<number | null>(null);
  const [toggling, setToggling] = useState<number | null>(null);

  const refresh = () => qc.invalidateQueries({ queryKey: ["admin"] });

  const openEditor = (c?: CategoryRow) => {
    if (!c) {
      setEditing({
        name: "",
        name_ur: "",
        image_url: "",
        status: "active",
        seo_title: "",
        seo_description: "",
        image_alt: "",
        seo_intro: "",
        seo_faq: [],
      });
      return;
    }
    setEditing({
      id: c.id,
      name: c.name ?? "",
      name_ur: c.name_ur ?? "",
      image_url: c.image_url ?? "",
      status: c.status === "draft" ? "draft" : "active",
      seo_title: c.seo_title ?? "",
      seo_description: c.seo_description ?? "",
      image_alt: c.image_alt ?? "",
      seo_intro: c.seo_intro ?? "",
      seo_faq: parseFaq(c.seo_faq),
    });
  };

  const save = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      await adminSaveCategory({
        data: {
          id: editing.id,
          name: editing.name,
          name_ur: editing.name_ur || null,
          image_url: editing.image_url || null,
          status: editing.status,
          seo_title: editing.seo_title.trim() || null,
          seo_description: editing.seo_description.trim() || null,
          image_alt: editing.image_alt.trim() || null,
          seo_intro: editing.seo_intro.trim() || null,
          seo_faq: editing.seo_faq.filter((f) => f.q.trim() && f.a.trim()),
        },
      });
      toast.success(editing.id ? "Category saved" : "Category added");
      setEditing(null);
      await refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (c: CategoryRow) => {
    const next: "active" | "draft" = c.status === "draft" ? "active" : "draft";
    setToggling(c.id);
    try {
      await adminSetCategoryStatus({ data: { id: c.id, status: next } });
      toast.success(next === "draft" ? `Moved “${c.name}” to drafts` : `Published “${c.name}”`);
      await refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setToggling(null);
    }
  };

  const move = async (id: number, direction: -1 | 1) => {
    setMoving(id);
    try {
      await adminMoveCategory({ data: { id, direction } });
      await refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setMoving(null);
    }
  };

  const remove = async (c: any) => {
    if (!confirm(`Delete category “${c.name}”?`)) return;
    try {
      await adminDeleteCategory({ data: { id: c.id } });
      toast.success("Category deleted");
      await refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const list = categories as any[];
  const editingSlug = editing ? slugify(editing.name || "category") : "";
  const defaultCopy = editingSlug ? CATEGORY_COPY[editingSlug] : undefined;
  const autoTitle = editing?.name ? `${editing.name} Price in Pakistan Today – Buy Online | Nadeem Traders` : "";
  const autoDesc = editing?.name
    ? `Shop fresh ${editing.name} online in Pakistan at Nadeem Traders. Cash on delivery across Pakistan.`
    : "";

  return (
    <>
      <PageHeader
        title="Categories"
        actions={
          <Button variant="primary" onClick={() => openEditor()}>
            <Plus className="h-4 w-4" /> Add category
          </Button>
        }
      />
      <p className="-mt-2 mb-4 text-[13px] text-[#616161]">
        Order, images, and editable SEO copy/FAQs per category (overrides built-in defaults without redeploying).
      </p>

      <div className="overflow-hidden rounded-xl bg-white shadow-[0_1px_0_0_rgba(26,26,26,0.07)] ring-1 ring-black/[0.06]">
        {isLoading ? (
          <Loader2 className="mx-auto my-16 h-6 w-6 animate-spin text-[#616161]" />
        ) : list.length === 0 ? (
          <EmptyState title="No categories yet" body="Add a category, then assign products to it." />
        ) : (
          <ul className="divide-y divide-[#EBEBEB]">
            {list.map((c, i) => {
              const hasCustomSeo = Boolean(c.seo_title || c.seo_description || c.seo_intro || parseFaq(c.seo_faq).length);
              return (
                <li key={c.id} className="flex items-center gap-3 px-3 py-2.5 sm:px-4">
                  <div className="flex flex-col">
                    <button
                      type="button"
                      disabled={i === 0 || moving !== null}
                      onClick={() => move(c.id, -1)}
                      className="grid h-6 w-6 place-items-center rounded text-[#616161] hover:bg-[#F1F1F1] disabled:opacity-30"
                      aria-label={`Move ${c.name} up`}
                    >
                      <ChevronUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={i === list.length - 1 || moving !== null}
                      onClick={() => move(c.id, 1)}
                      className="grid h-6 w-6 place-items-center rounded text-[#616161] hover:bg-[#F1F1F1] disabled:opacity-30"
                      aria-label={`Move ${c.name} down`}
                    >
                      <ChevronDown className="h-4 w-4" />
                    </button>
                  </div>
                  <Thumb src={c.image_url} alt={c.name} size={44} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-[13px] font-semibold">{c.name}</p>
                      {c.status === "draft" && <Badge tone="draft">Draft</Badge>}
                      {hasCustomSeo && <Badge tone="success">Custom SEO</Badge>}
                    </div>
                    {c.name_ur && <p lang="ur" className="font-urdu truncate text-xs text-[#616161]">{c.name_ur}</p>}
                  </div>
                  <Link
                    to={"/admin/products" as any}
                    className="hidden text-[13px] text-[#616161] hover:underline sm:block"
                  >
                    {c.product_count} {c.product_count === 1 ? "product" : "products"}
                  </Link>
                  <Button
                    onClick={() => toggleStatus(c)}
                    loading={toggling === c.id}
                  >
                    {c.status === "draft" ? "Publish" : "Move to draft"}
                  </Button>
                  <Button onClick={() => openEditor(c)}>Edit</Button>
                  <Button
                    variant="plain"
                    className="text-[#C70A24]"
                    onClick={() => remove(c)}
                    disabled={c.product_count > 0}
                    title={c.product_count > 0 ? "Move or delete its products first" : undefined}
                  >
                    Delete
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {editing && (
        <Modal
          title={editing.id ? `Edit category — ${editing.name}` : "Add category"}
          onClose={() => setEditing(null)}
          footer={
            <>
              <Button onClick={() => setEditing(null)}>Cancel</Button>
              <Button variant="primary" onClick={save} loading={saving} disabled={!editing.name.trim()}>
                Save
              </Button>
            </>
          }
        >
          <div className="max-h-[70vh] space-y-5 overflow-y-auto pr-1">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name">
                <input autoFocus value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className={inputClass} />
              </Field>
              <Field label="Urdu name">
                <input
                  dir="rtl"
                  lang="ur"
                  value={editing.name_ur}
                  onChange={(e) => setEditing({ ...editing, name_ur: e.target.value })}
                  className={`${inputClass} font-urdu text-lg sm:text-lg`}
                />
              </Field>
            </div>

            <Field label="Status">
              <select
                value={editing.status}
                onChange={(e) => setEditing({ ...editing, status: e.target.value === "draft" ? "draft" : "active" })}
                className={inputClass}
              >
                <option value="active">Active (visible in store)</option>
                <option value="draft">Draft (hidden from store)</option>
              </select>
            </Field>

            <AdminImageUploadField
              value={editing.image_url}
              onChange={(url) => setEditing({ ...editing, image_url: url })}
              label="Category Image"
              help="Drop a category photo, or select from store library."
            />

            <Field label="Image Alt Text (optional)">
              <input
                value={editing.image_alt}
                onChange={(e) => setEditing({ ...editing, image_alt: e.target.value })}
                placeholder={`${editing.name || "Category"} — Nadeem Traders`}
                className={inputClass}
              />
            </Field>

            <div className="border-t border-[#EBEBEB] pt-4 space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#616161]">SEO Metadata &amp; SERP Preview</p>
              <SerpPreview
                title={editing.seo_title.trim() || autoTitle}
                description={editing.seo_description.trim() || autoDesc}
                path={categoryPath({ name: editing.name || "category" })}
              />
              <Field label="Custom SEO Title (optional)">
                <div className="space-y-1">
                  <input
                    value={editing.seo_title}
                    onChange={(e) => setEditing({ ...editing, seo_title: e.target.value })}
                    placeholder={autoTitle}
                    className={inputClass}
                  />
                  <div className="flex justify-end">
                    <CharCount value={editing.seo_title.trim() || autoTitle} idealMax={60} hardMax={68} />
                  </div>
                </div>
              </Field>
              <Field label="Custom Meta Description (optional)">
                <div className="space-y-1">
                  <textarea
                    rows={2}
                    value={editing.seo_description}
                    onChange={(e) => setEditing({ ...editing, seo_description: e.target.value })}
                    placeholder={autoDesc}
                    className={`${inputClass} resize-y`}
                  />
                  <div className="flex justify-end">
                    <CharCount value={editing.seo_description.trim() || autoDesc} idealMax={155} hardMax={165} />
                  </div>
                </div>
              </Field>
            </div>

            <div className="border-t border-[#EBEBEB] pt-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#616161]">
                  Category Page Intro &amp; FAQs
                </p>
                {defaultCopy && !editing.seo_intro && editing.seo_faq.length === 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        seo_intro: defaultCopy.intro,
                        seo_faq: defaultCopy.faq.map((f) => ({ ...f })),
                      })
                    }
                    className="text-xs font-semibold text-[#1A1A1A] underline"
                  >
                    Load built-in defaults
                  </button>
                )}
              </div>

              <Field
                label="Category SEO Intro Copy"
                help="Shown at the bottom of the category page. Leave blank to keep built-in default copy."
              >
                <textarea
                  rows={3}
                  value={editing.seo_intro}
                  onChange={(e) => setEditing({ ...editing, seo_intro: e.target.value })}
                  placeholder={defaultCopy?.intro ?? "Describe sourcing, grades, and COD delivery for this category…"}
                  className={`${inputClass} resize-y`}
                />
              </Field>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-medium text-[#303030]">Category FAQs (emits FAQPage schema)</span>
                  <Button
                    onClick={() =>
                      setEditing({ ...editing, seo_faq: [...editing.seo_faq, { q: "", a: "" }] })
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Add FAQ
                  </Button>
                </div>
                {editing.seo_faq.length === 0 ? (
                  <p className="text-xs text-[#616161]">
                    {defaultCopy?.faq.length
                      ? `Using ${defaultCopy.faq.length} built-in default FAQ(s). Add custom FAQs or click "Load built-in defaults" to edit them.`
                      : "No FAQs configured yet."}
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {editing.seo_faq.map((faq, idx) => (
                      <div key={idx} className="rounded-lg border border-[#EBEBEB] bg-[#FAFAFA] p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-[#616161]">FAQ #{idx + 1}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setEditing({
                                ...editing,
                                seo_faq: editing.seo_faq.filter((_, i) => i !== idx),
                              })
                            }
                            className="text-[#C70A24] hover:underline text-xs inline-flex items-center gap-1"
                          >
                            <Trash2 className="h-3 w-3" /> Remove
                          </button>
                        </div>
                        <input
                          value={faq.q}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              seo_faq: editing.seo_faq.map((f, i) => (i === idx ? { ...f, q: e.target.value } : f)),
                            })
                          }
                          placeholder="Question"
                          className={inputClass}
                        />
                        <textarea
                          rows={2}
                          value={faq.a}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              seo_faq: editing.seo_faq.map((f, i) => (i === idx ? { ...f, a: e.target.value } : f)),
                            })
                          }
                          placeholder="Answer"
                          className={`${inputClass} resize-y`}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
