import { sql } from "./db";
import { GUIDES, type Guide, type GuideSection } from "./guides";
import { ensureSeoTables } from "./seo-tables";
import { serverCache } from "./server-cache";

export type ManagedGuide = Guide & {
  status: "active" | "draft";
  source: "builtin" | "override" | "custom";
};

function parseJsonArray<T>(val: unknown): T[] {
  if (Array.isArray(val)) return val as T[];
  if (typeof val === "string") {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function rowToGuide(r: Record<string, unknown>, isBuiltin: boolean): ManagedGuide {
  return {
    slug: String(r.slug),
    title: String(r.title),
    metaTitle: String(r.meta_title),
    description: String(r.description),
    urduTitle: String(r.urdu_title ?? ""),
    published: String(r.published),
    updated: String(r.updated),
    image: String(r.image ?? ""),
    imageAlt: String(r.image_alt ?? ""),
    intro: parseJsonArray<string>(r.intro),
    sections: parseJsonArray<GuideSection>(r.sections),
    faq: parseJsonArray<{ q: string; a: string }>(r.faq),
    productIds: parseJsonArray<number>(r.product_ids).map(Number).filter((n) => Number.isInteger(n) && n > 0),
    status: r.status === "draft" ? "draft" : "active",
    source: isBuiltin ? "override" : "custom",
  };
}

/** Loads built-in guides merged with any DB overrides or custom guides created in Admin. */
export async function loadManagedGuides(options?: { includeDrafts?: boolean }): Promise<ManagedGuide[]> {
  const includeDrafts = Boolean(options?.includeDrafts);
  const builtinSlugs = new Set(GUIDES.map((g) => g.slug));

  if (!sql) {
    return GUIDES.map((g) => ({ ...g, status: "active" as const, source: "builtin" as const }));
  }

  const cacheKey = includeDrafts ? "guides:all" : "guides:active";
  const cached = serverCache.get(cacheKey);
  if (cached) return cached as ManagedGuide[];

  await ensureSeoTables();
  const rows = await sql`SELECT * FROM guides ORDER BY updated DESC, slug ASC`;
  const bySlug = new Map<string, ManagedGuide>();
  for (const r of rows) {
    const slug = String(r.slug);
    bySlug.set(slug, rowToGuide(r as Record<string, unknown>, builtinSlugs.has(slug)));
  }

  const merged: ManagedGuide[] = [];
  for (const g of GUIDES) {
    const override = bySlug.get(g.slug);
    if (override) {
      if (includeDrafts || override.status === "active") merged.push(override);
      bySlug.delete(g.slug);
    } else {
      merged.push({ ...g, status: "active", source: "builtin" });
    }
  }
  for (const custom of bySlug.values()) {
    if (includeDrafts || custom.status === "active") merged.push(custom);
  }

  serverCache.set(cacheKey, merged, 1_800_000);
  return merged;
}

export async function loadActiveGuideBySlug(slug: string): Promise<ManagedGuide | null> {
  const all = await loadManagedGuides({ includeDrafts: false });
  return all.find((g) => g.slug === slug) ?? null;
}
