import { sql } from "./db";

let seoTablesReady: Promise<unknown> | null = null;

/** Lazily ensures SEO override columns, products.updated_at, and the editable guides CMS table exist. */
export function ensureSeoTables(): Promise<unknown> {
  if (!sql) return Promise.resolve();
  seoTablesReady ??= (async () => {
    await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()`;
    await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS seo_title TEXT`;
    await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS seo_description TEXT`;
    await sql`ALTER TABLE products ADD COLUMN IF NOT EXISTS image_alt TEXT`;

    await sql`ALTER TABLE categories ADD COLUMN IF NOT EXISTS seo_title TEXT`;
    await sql`ALTER TABLE categories ADD COLUMN IF NOT EXISTS seo_description TEXT`;
    await sql`ALTER TABLE categories ADD COLUMN IF NOT EXISTS image_alt TEXT`;
    await sql`ALTER TABLE categories ADD COLUMN IF NOT EXISTS seo_intro TEXT`;
    await sql`ALTER TABLE categories ADD COLUMN IF NOT EXISTS seo_faq JSONB`;
    await sql`ALTER TABLE categories ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active'`;
    await sql`ALTER TABLE product_variants ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active'`;

    await sql`
      CREATE TABLE IF NOT EXISTS guides (
        slug TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        meta_title TEXT NOT NULL,
        description TEXT NOT NULL,
        urdu_title TEXT NOT NULL DEFAULT '',
        published TEXT NOT NULL,
        updated TEXT NOT NULL,
        image TEXT NOT NULL DEFAULT '',
        image_alt TEXT NOT NULL DEFAULT '',
        intro JSONB NOT NULL DEFAULT '[]'::jsonb,
        sections JSONB NOT NULL DEFAULT '[]'::jsonb,
        faq JSONB NOT NULL DEFAULT '[]'::jsonb,
        product_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
        status TEXT NOT NULL DEFAULT 'active',
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `;
  })().catch((err) => {
    seoTablesReady = null;
    throw err;
  });
  return seoTablesReady;
}
