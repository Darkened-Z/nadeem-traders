import { sql } from "./db";

let orderColsReady: Promise<unknown> | null = null;
let careTablesReady: Promise<unknown> | null = null;

/** Lazily ensures payment columns exist on `orders` without requiring a manual initDb run. */
export function ensureOrderColumns(): Promise<unknown> {
  if (!sql) return Promise.resolve();
  orderColsReady ??= (async () => {
    await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'Unpaid'`;
    await sql`ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method TEXT NOT NULL DEFAULT 'COD'`;
  })().catch((err) => {
    orderColsReady = null;
    throw err;
  });
  return orderColsReady;
}

/** Lazily ensures Customer Care tables & moderation/reply columns exist across reviews, Q&A, tickets, and inquiries. */
export function ensureCareTables(): Promise<unknown> {
  if (!sql) return Promise.resolve();
  careTablesReady ??= (async () => {
    await sql`ALTER TABLE reviews ADD COLUMN IF NOT EXISTS approved BOOLEAN NOT NULL DEFAULT TRUE`;
    await sql`ALTER TABLE reviews ADD COLUMN IF NOT EXISTS admin_reply TEXT`;
    await sql`ALTER TABLE reviews ADD COLUMN IF NOT EXISTS admin_replied_at TIMESTAMP WITH TIME ZONE`;

    await sql`
      CREATE TABLE IF NOT EXISTS product_questions (
        id SERIAL PRIMARY KEY,
        product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
        user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
        author_name TEXT NOT NULL,
        author_email TEXT,
        question TEXT NOT NULL,
        answer TEXT,
        answered_by TEXT,
        answered_at TIMESTAMP WITH TIME ZONE,
        published BOOLEAN NOT NULL DEFAULT TRUE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `;

    await sql`ALTER TABLE product_questions ADD COLUMN IF NOT EXISTS answer_emailed_at TIMESTAMP WITH TIME ZONE`;

    await sql`ALTER TABLE support_tickets ADD COLUMN IF NOT EXISTS admin_reply TEXT`;
    await sql`ALTER TABLE support_tickets ADD COLUMN IF NOT EXISTS replied_by TEXT`;
    await sql`ALTER TABLE support_tickets ADD COLUMN IF NOT EXISTS replied_at TIMESTAMP WITH TIME ZONE`;
    await sql`ALTER TABLE support_tickets ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()`;

    await sql`
      CREATE TABLE IF NOT EXISTS store_inquiries (
        id SERIAL PRIMARY KEY,
        kind TEXT NOT NULL,
        sender_name TEXT NOT NULL,
        sender_email TEXT,
        sender_phone TEXT,
        city TEXT,
        subject TEXT NOT NULL,
        message TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'Open',
        admin_notes TEXT,
        replied_by TEXT,
        replied_at TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `;
  })().catch((err) => {
    careTablesReady = null;
    throw err;
  });
  return careTablesReady;
}

/** Recompute a product's approved review count and average rating. */
export async function syncProductRating(productId: number): Promise<void> {
  if (!sql) return;
  const rows = await sql`
    SELECT count(*)::int AS n, avg(rating) AS avg_rating
    FROM reviews
    WHERE product_id = ${productId} AND COALESCE(approved, TRUE) = TRUE
  `;
  const count = Number(rows[0]?.n ?? 0);
  const avgRating = count > 0 ? Number(Number(rows[0]?.avg_rating ?? 5).toFixed(1)) : 5.0;
  await sql`
    UPDATE products
    SET reviews = ${count}, rating = ${avgRating}
    WHERE id = ${productId}
  `;
}
