import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, ExternalLink, Loader2, Plus, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { adminDeleteGuide, adminListGuides, adminListProducts, adminSaveGuide, type GuideInput } from "../lib/admin";
import type { GuideSection } from "../lib/guides";
import type { ManagedGuide } from "../lib/guides-server";
import { useAdminQuery } from "../components/admin-shell";
import { Badge, Button, EmptyState, Field, Modal, PageHeader, Thumb, errorMessage, inputClass } from "../components/admin-ui";
import { AdminImageUploadField } from "../components/admin-image-upload";
import { CharCount, SerpPreview } from "../components/admin-seo-preview";

export const Route = createFileRoute("/admin/guides")({
  component: AdminGuidesPage,
});

type SectionDraft = {
  heading: string;
  paragraphsText: string;
  bulletsText: string;
  tableCaption: string;
  tableText: string; // pipe-delimited rows, first line = headers
};

type GuideDraft = {
  isNew: boolean;
  source: ManagedGuide["source"];
  slug: string;
  title: string;
  metaTitle: string;
  description: string;
  urduTitle: string;
  published: string;
  image: string;
  imageAlt: string;
  introText: string;
  sections: SectionDraft[];
  faq: { q: string; a: string }[];
  productIds: number[];
  status: "active" | "draft";
};

function tableToText(table?: GuideSection["table"]): string {
  if (!table || table.headers.length === 0) return "";
  return [table.headers.join(" | "), ...table.rows.map((r) => r.join(" | "))].join("\n");
}

function textToTable(text: string, caption: string): GuideSection["table"] | undefined {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return undefined;
  const headers = lines[0].split("|").map((c) => c.trim()).filter(Boolean);
  if (headers.length < 2) return undefined;
  const rows = lines.slice(1).map((line) => {
    const cells = line.split("|").map((c) => c.trim());
    while (cells.length < headers.length) cells.push("");
    return cells.slice(0, headers.length);
  });
  return { ...(caption.trim() ? { caption: caption.trim() } : {}), headers, rows };
}

function toDraft(g: ManagedGuide): GuideDraft {
  return {
    isNew: false,
    source: g.source,
    slug: g.slug,
    title: g.title,
    metaTitle: g.metaTitle,
    description: g.description,
    urduTitle: g.urduTitle,
    published: g.published,
    image: g.image,
    imageAlt: g.imageAlt,
    introText: g.intro.join("\n\n"),
    sections: g.sections.map((s) => ({
      heading: s.heading,
      paragraphsText: (s.paragraphs ?? []).join("\n\n"),
      bulletsText: (s.bullets ?? []).join("\n"),
      tableCaption: s.table?.caption ?? "",
      tableText: tableToText(s.table),
    })),
    faq: g.faq.map((f) => ({ ...f })),
    productIds: [...g.productIds],
    status: g.status,
  };
}

function emptyDraft(): GuideDraft {
  const today = new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10);
  return {
    isNew: true,
    source: "custom",
    slug: "",
    title: "",
    metaTitle: "",
    description: "",
    urduTitle: "",
    published: today,
    image: "/categories/dry-fruits.jpg",
    imageAlt: "",
    introText: "Quick answer: ",
    sections: [{ heading: "Benefits & Uses", paragraphsText: "", bulletsText: "", tableCaption: "", tableText: "" }],
    faq: [{ q: "", a: "" }],
    productIds: [],
    status: "active",
  };
}

function AdminGuidesPage() {
  const qc = useQueryClient();
  const { data: guides = [], isLoading } = useAdminQuery(["guides"], () => adminListGuides());
  const { data: products = [] } = useAdminQuery(["products"], () => adminListProducts());
  const [draft, setDraft] = useState<GuideDraft | null>(null);
  const [saving, setSaving] = useState(false);

  const refresh = () => qc.invalidateQueries({ queryKey: ["admin"] });

  const save = async () => {
    if (!draft) return;
    if (!draft.slug.trim()) return toast.error("Slug is required");
    if (!draft.title.trim()) return toast.error("Title is required");
    if (!draft.metaTitle.trim()) return toast.error("Meta title is required");
    if (!draft.description.trim()) return toast.error("Meta description is required");
    setSaving(true);
    try {
      const payload: GuideInput = {
        slug: draft.slug,
        title: draft.title,
        metaTitle: draft.metaTitle,
        description: draft.description,
        urduTitle: draft.urduTitle,
        published: draft.published,
        image: draft.image,
        imageAlt: draft.imageAlt,
        intro: draft.introText
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean),
        sections: draft.sections
          .map((s) => {
            const paragraphs = s.paragraphsText
              .split(/\n{2,}/)
              .map((p) => p.trim())
              .filter(Boolean);
            const bullets = s.bulletsText
              .split(/\r?\n/)
              .map((b) => b.replace(/^[-*•]\s*/, "").trim())
              .filter(Boolean);
            const table = textToTable(s.tableText, s.tableCaption);
            return {
              heading: s.heading.trim(),
              ...(paragraphs.length ? { paragraphs } : {}),
              ...(bullets.length ? { bullets } : {}),
              ...(table ? { table } : {}),
            };
          })
          .filter((s) => s.heading),
        faq: draft.faq.filter((f) => f.q.trim() && f.a.trim()),
        productIds: draft.productIds,
        status: draft.status,
      };
      await adminSaveGuide({ data: payload });
      toast.success(draft.isNew ? "Guide published" : "Guide updated");
      setDraft(null);
      await refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const removeOrReset = async (g: ManagedGuide) => {
    const msg =
      g.source === "override"
        ? `Reset “${g.title}” back to the built-in default version?`
        : `Delete custom guide “${g.title}”? This cannot be undone.`;
    if (!confirm(msg)) return;
    try {
      await adminDeleteGuide({ data: { slug: g.slug } });
      toast.success(g.source === "override" ? "Guide reset to default" : "Guide deleted");
      await refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const list = guides as ManagedGuide[];

  return (
    <>
      <PageHeader
        title="Buying Guides & SEO Content"
        actions={
          <Button variant="primary" onClick={() => setDraft(emptyDraft())}>
            <Plus className="h-4 w-4" /> New guide
          </Button>
        }
      />
      <p className="-mt-2 mb-4 text-[13px] text-[#616161]">
        Edit built-in guides or publish new bilingual Urdu/English guides without a code deploy. Changes update `/guides`, `/sitemap.xml`, and `/llms.txt` immediately.
      </p>

      <div className="overflow-hidden rounded-xl bg-white shadow-[0_1px_0_0_rgba(26,26,26,0.07)] ring-1 ring-black/[0.06]">
        {isLoading ? (
          <Loader2 className="mx-auto my-16 h-6 w-6 animate-spin text-[#616161]" />
        ) : list.length === 0 ? (
          <EmptyState title="No guides yet" body="Create your first bilingual guide to capture search & AI traffic." />
        ) : (
          <ul className="divide-y divide-[#EBEBEB]">
            {list.map((g) => (
              <li key={g.slug} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <Thumb src={g.image} alt={g.title} size={48} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="truncate text-[13px] font-semibold text-[#1A1A1A]">{g.title}</p>
                    <Badge tone={g.status === "active" ? "success" : "neutral"}>{g.status}</Badge>
                    {g.source === "override" && <Badge tone="info">Edited in CMS</Badge>}
                    {g.source === "custom" && <Badge tone="info">Custom</Badge>}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-[#616161]">
                    /guides/{g.slug} · Updated {g.updated} · {g.faq.length} FAQs
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`/guides/${g.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#616161] hover:bg-[#F5F5F5]"
                  >
                    View <ExternalLink className="h-3 w-3" />
                  </a>
                  <Button onClick={() => setDraft(toDraft(g))}>Edit</Button>
                  {g.source !== "builtin" && (
                    <Button
                      variant="plain"
                      className="text-[#C70A24]"
                      onClick={() => removeOrReset(g)}
                      title={g.source === "override" ? "Reset to built-in default" : "Delete custom guide"}
                    >
                      {g.source === "override" ? <RotateCcw className="h-3.5 w-3.5" /> : <Trash2 className="h-3.5 w-3.5" />}
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {draft && (
        <Modal
          title={draft.isNew ? "New buying guide" : `Edit guide — /guides/${draft.slug}`}
          onClose={() => setDraft(null)}
          footer={
            <>
              <Button onClick={() => setDraft(null)}>Cancel</Button>
              <Button variant="primary" onClick={save} loading={saving}>
                Save guide
              </Button>
            </>
          }
        >
          <div className="max-h-[75vh] space-y-5 overflow-y-auto pr-1">
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="URL Slug *" help="e.g. badam-ke-fayde">
                <input
                  value={draft.slug}
                  disabled={!draft.isNew}
                  onChange={(e) => setDraft({ ...draft, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, "-") })}
                  placeholder="my-guide-slug"
                  className={`${inputClass} ${!draft.isNew ? "bg-[#F5F5F5] text-[#616161]" : ""}`}
                />
              </Field>
              <Field label="Status">
                <select
                  value={draft.status}
                  onChange={(e) => setDraft({ ...draft, status: e.target.value as "active" | "draft" })}
                  className={inputClass}
                >
                  <option value="active">Active (Published)</option>
                  <option value="draft">Draft (Hidden)</option>
                </select>
              </Field>
              <Field label="Urdu Heading">
                <input
                  dir="rtl"
                  lang="ur"
                  value={draft.urduTitle}
                  onChange={(e) => setDraft({ ...draft, urduTitle: e.target.value })}
                  placeholder="بادام کے فائدے"
                  className={`${inputClass} font-urdu`}
                />
              </Field>
            </div>

            <Field label="Page H1 Title *">
              <input
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="Badam ke Fayde: Benefits, Uses & How Many to Eat"
                className={inputClass}
              />
            </Field>

            <div className="space-y-3 rounded-xl border border-[#EBEBEB] p-3.5">
              <SerpPreview
                title={draft.metaTitle || draft.title}
                description={draft.description}
                path={`/guides/${draft.slug || "guide-slug"}`}
              />
              <Field label="SEO Meta Title *" help="Aim for 45–65 chars with Urdu & English keywords.">
                <div className="space-y-1">
                  <input
                    value={draft.metaTitle}
                    onChange={(e) => setDraft({ ...draft, metaTitle: e.target.value })}
                    className={inputClass}
                  />
                  <div className="flex justify-end">
                    <CharCount value={draft.metaTitle} idealMax={60} hardMax={65} />
                  </div>
                </div>
              </Field>
              <Field label="SEO Meta Description *" help="Aim for 115–160 chars summarizing benefits and uses.">
                <div className="space-y-1">
                  <textarea
                    rows={2}
                    value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                    className={`${inputClass} resize-y`}
                  />
                  <div className="flex justify-end">
                    <CharCount value={draft.description} idealMax={155} hardMax={165} />
                  </div>
                </div>
              </Field>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <AdminImageUploadField
                value={draft.image}
                onChange={(url) => setDraft({ ...draft, image: url })}
                label="Hero Image"
              />
              <Field label="Hero Image Alt Text">
                <input
                  value={draft.imageAlt}
                  onChange={(e) => setDraft({ ...draft, imageAlt: e.target.value })}
                  placeholder="Descriptive alt text for image search"
                  className={inputClass}
                />
              </Field>
            </div>

            <Field
              label="Intro Paragraphs (separate with a blank line)"
              help='Start the first paragraph with "Quick answer: ..." to highlight it in the speakable AEO callout box.'
            >
              <textarea
                rows={5}
                value={draft.introText}
                onChange={(e) => setDraft({ ...draft, introText: e.target.value })}
                className={`${inputClass} resize-y`}
              />
            </Field>

            <div className="space-y-3 border-t border-[#EBEBEB] pt-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#616161]">
                  <BookOpen className="h-3.5 w-3.5" /> Article Sections ({draft.sections.length})
                </span>
                <Button
                  onClick={() =>
                    setDraft({
                      ...draft,
                      sections: [
                        ...draft.sections,
                        { heading: "", paragraphsText: "", bulletsText: "", tableCaption: "", tableText: "" },
                      ],
                    })
                  }
                >
                  <Plus className="h-3.5 w-3.5" /> Add section
                </Button>
              </div>
              {draft.sections.map((sec, idx) => (
                <div key={idx} className="rounded-xl border border-[#EBEBEB] bg-[#FAFAFA] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#303030]">Section #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({ ...draft, sections: draft.sections.filter((_, i) => i !== idx) })
                      }
                      className="text-xs text-[#C70A24] hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                  <input
                    value={sec.heading}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        sections: draft.sections.map((s, i) => (i === idx ? { ...s, heading: e.target.value } : s)),
                      })
                    }
                    placeholder="Section H2 heading"
                    className={inputClass}
                  />
                  <textarea
                    rows={3}
                    value={sec.paragraphsText}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        sections: draft.sections.map((s, i) =>
                          i === idx ? { ...s, paragraphsText: e.target.value } : s,
                        ),
                      })
                    }
                    placeholder="Paragraphs (separate paragraphs with a blank line)"
                    className={`${inputClass} resize-y`}
                  />
                  <textarea
                    rows={3}
                    value={sec.bulletsText}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        sections: draft.sections.map((s, i) =>
                          i === idx ? { ...s, bulletsText: e.target.value } : s,
                        ),
                      })
                    }
                    placeholder="Bullet points (one per line, optional)"
                    className={`${inputClass} resize-y`}
                  />
                  <textarea
                    rows={3}
                    value={sec.tableText}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        sections: draft.sections.map((s, i) =>
                          i === idx ? { ...s, tableText: e.target.value } : s,
                        ),
                      })
                    }
                    placeholder={"Optional table (pipe-separated, first row = headers):\nColumn 1 | Column 2\nValue A | Value B"}
                    className={`${inputClass} font-mono text-xs resize-y`}
                  />
                </div>
              ))}
            </div>

            <div className="space-y-3 border-t border-[#EBEBEB] pt-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#616161]">
                  FAQs ({draft.faq.length})
                </span>
                <Button onClick={() => setDraft({ ...draft, faq: [...draft.faq, { q: "", a: "" }] })}>
                  <Plus className="h-3.5 w-3.5" /> Add FAQ
                </Button>
              </div>
              {draft.faq.map((f, idx) => (
                <div key={idx} className="rounded-lg border border-[#EBEBEB] bg-[#FAFAFA] p-3 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-[11px] font-semibold text-[#616161]">FAQ #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, faq: draft.faq.filter((_, i) => i !== idx) })}
                      className="text-xs text-[#C70A24] hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                  <input
                    value={f.q}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        faq: draft.faq.map((item, i) => (i === idx ? { ...item, q: e.target.value } : item)),
                      })
                    }
                    placeholder="Question"
                    className={inputClass}
                  />
                  <textarea
                    rows={2}
                    value={f.a}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        faq: draft.faq.map((item, i) => (i === idx ? { ...item, a: e.target.value } : item)),
                      })
                    }
                    placeholder="Answer"
                    className={`${inputClass} resize-y`}
                  />
                </div>
              ))}
            </div>

            <div className="space-y-2 border-t border-[#EBEBEB] pt-4">
              <span className="text-xs font-bold uppercase tracking-wider text-[#616161]">
                Featured Products in Guide ({draft.productIds.length} selected)
              </span>
              <div className="grid max-h-40 grid-cols-2 gap-1.5 overflow-y-auto rounded-lg border border-[#EBEBEB] p-2.5 sm:grid-cols-3">
                {(products as Array<{ id: number; name: string }>).map((p) => {
                  const checked = draft.productIds.includes(Number(p.id));
                  return (
                    <label key={p.id} className="flex items-center gap-1.5 text-xs text-[#303030]">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setDraft({
                            ...draft,
                            productIds: checked
                              ? draft.productIds.filter((id) => id !== Number(p.id))
                              : [...draft.productIds, Number(p.id)],
                          })
                        }
                        className="h-3.5 w-3.5 accent-[#303030]"
                      />
                      <span className="truncate">{p.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
