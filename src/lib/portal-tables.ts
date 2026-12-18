import { sql } from "./db";

let portalReady: Promise<unknown> | null = null;

export const PORTAL_DEPARTMENTS = [
  "Operations",
  "Dispatch & Packing",
  "Daily Rates",
  "Customer Care",
  "Catalog & SEO",
  "Management",
] as const;

const DEFAULT_CHANNELS: Array<{
  slug: string;
  name: string;
  description: string;
  kind: "public" | "announcements";
  department: string;
}> = [
  {
    slug: "announcements",
    name: "announcements",
    description: "Owner & manager broadcasts, shift changes, and store-wide notices.",
    kind: "announcements",
    department: "Management",
  },
  {
    slug: "general",
    name: "general",
    description: "Everyday team coordination, quick questions, and handoffs.",
    kind: "public",
    department: "Operations",
  },
  {
    slug: "orders-dispatch",
    name: "orders-dispatch",
    description: "PostEx courier bookings, 2:00 PM cutoff tracking, and InDrive/Yango Faisalabad riders.",
    kind: "public",
    department: "Dispatch & Packing",
  },
  {
    slug: "daily-rates",
    name: "daily-rates",
    description: "Gala Mandi morning rates, price movements, and WhatsApp rate sheet updates.",
    kind: "public",
    department: "Daily Rates",
  },
  {
    slug: "customer-care",
    name: "customer-care",
    description: "WhatsApp inquiries, product Q&As, reviews, and 24-hour replacement requests.",
    kind: "public",
    department: "Customer Care",
  },
  {
    slug: "seo-catalog",
    name: "seo-catalog",
    description: "Product stock updates, variants, photos, SEO listings, and buying guides.",
    kind: "public",
    department: "Catalog & SEO",
  },
  {
    slug: "daily-reports",
    name: "daily-reports",
    description: "Automatic feed of end-of-day standups, completed checklists, and blockers.",
    kind: "public",
    department: "Management",
  },
];

const DEFAULT_TEMPLATES: Array<{
  title: string;
  description: string;
  department: string;
  assigned_role: "owner" | "manager" | "staff";
  priority: "low" | "medium" | "high" | "urgent";
  due_time: string;
}> = [
  {
    title: "Update Gala Mandi daily rates & publish to storefront",
    description: "Review market movements on Daily Rates Sheet, save changes, and share WhatsApp broadcast.",
    department: "Daily Rates",
    assigned_role: "staff",
    priority: "high",
    due_time: "10:30",
  },
  {
    title: "Confirm & dispatch pending COD orders before 2:00 PM cutoff",
    description: "Verify customer phone/address, seal moisture-barrier packs, and book PostEx or local Faisalabad rider.",
    department: "Dispatch & Packing",
    assigned_role: "staff",
    priority: "urgent",
    due_time: "14:00",
  },
  {
    title: "Reply to Customer Messages, Product Q&As & pending Reviews",
    description: "Clear open inbox inquiries and answer buyer questions on product pages to unlock FAQ rich results.",
    department: "Customer Care",
    assigned_role: "manager",
    priority: "high",
    due_time: "16:00",
  },
  {
    title: "Audit stock levels, Rate Poochein items & Search Console alerts",
    description: "Check out-of-stock SKUs, zero-result searches, and review team end-of-day reports.",
    department: "Catalog & SEO",
    assigned_role: "owner",
    priority: "medium",
    due_time: "18:00",
  },
];

/** Lazily ensures Team Portal tables, member profile columns, and default Slack-style channels/templates exist. */
export function ensurePortalTables(): Promise<unknown> {
  if (!sql) return Promise.resolve();
  portalReady ??= (async () => {
    await sql`ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS job_title TEXT`;
    await sql`ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS department TEXT`;
    await sql`ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS avatar_color TEXT`;
    await sql`ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS status_text TEXT`;

    await sql`
      CREATE TABLE IF NOT EXISTS portal_channels (
        id SERIAL PRIMARY KEY,
        slug TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        kind TEXT NOT NULL DEFAULT 'public',
        department TEXT,
        dm_pair TEXT UNIQUE,
        created_by_name TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS portal_messages (
        id SERIAL PRIMARY KEY,
        channel_id INTEGER NOT NULL REFERENCES portal_channels(id) ON DELETE CASCADE,
        parent_id INTEGER REFERENCES portal_messages(id) ON DELETE CASCADE,
        author_id INTEGER NOT NULL DEFAULT 0,
        author_name TEXT NOT NULL,
        author_role TEXT NOT NULL DEFAULT 'staff',
        author_title TEXT,
        body TEXT NOT NULL,
        pinned BOOLEAN NOT NULL DEFAULT FALSE,
        reactions JSONB NOT NULL DEFAULT '{}'::jsonb,
        ref_type TEXT,
        ref_label TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_portal_messages_channel ON portal_messages(channel_id, created_at DESC)`;
    await sql`CREATE INDEX IF NOT EXISTS idx_portal_messages_parent ON portal_messages(parent_id, created_at ASC)`;

    await sql`
      CREATE TABLE IF NOT EXISTS portal_channel_reads (
        channel_id INTEGER NOT NULL REFERENCES portal_channels(id) ON DELETE CASCADE,
        user_id INTEGER NOT NULL DEFAULT 0,
        last_read_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
        PRIMARY KEY (channel_id, user_id)
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS portal_task_templates (
        id SERIAL PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT,
        department TEXT NOT NULL DEFAULT 'Operations',
        assigned_role TEXT,
        assigned_user_id INTEGER,
        priority TEXT NOT NULL DEFAULT 'medium',
        due_time TEXT,
        active BOOLEAN NOT NULL DEFAULT TRUE,
        created_by_name TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS portal_tasks (
        id SERIAL PRIMARY KEY,
        template_id INTEGER REFERENCES portal_task_templates(id) ON DELETE SET NULL,
        work_date TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        assignee_id INTEGER NOT NULL DEFAULT 0,
        assignee_name TEXT NOT NULL,
        assigned_by_name TEXT NOT NULL,
        department TEXT NOT NULL DEFAULT 'Operations',
        priority TEXT NOT NULL DEFAULT 'medium',
        status TEXT NOT NULL DEFAULT 'todo',
        due_time TEXT,
        blocker_note TEXT,
        completed_at TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )
    `;
    await sql`CREATE INDEX IF NOT EXISTS idx_portal_tasks_date ON portal_tasks(work_date, assignee_id)`;

    await sql`
      CREATE TABLE IF NOT EXISTS portal_daily_reports (
        id SERIAL PRIMARY KEY,
        work_date TEXT NOT NULL,
        user_id INTEGER NOT NULL DEFAULT 0,
        user_name TEXT NOT NULL,
        user_role TEXT NOT NULL DEFAULT 'staff',
        department TEXT,
        completed_summary TEXT NOT NULL,
        in_progress_summary TEXT,
        blockers TEXT,
        metrics_note TEXT,
        tasks_completed_count INTEGER NOT NULL DEFAULT 0,
        tasks_total_count INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'submitted',
        reviewer_name TEXT,
        reviewer_note TEXT,
        reviewed_at TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        UNIQUE (work_date, user_id)
      )
    `;

    const [{ cCount }] = await sql`SELECT count(*)::int AS "cCount" FROM portal_channels`;
    if (cCount === 0) {
      for (const ch of DEFAULT_CHANNELS) {
        await sql`
          INSERT INTO portal_channels (slug, name, description, kind, department, created_by_name)
          VALUES (${ch.slug}, ${ch.name}, ${ch.description}, ${ch.kind}, ${ch.department}, 'System')
          ON CONFLICT (slug) DO NOTHING
        `;
      }
      const [ann] = await sql`SELECT id FROM portal_channels WHERE slug = 'announcements' LIMIT 1`;
      if (ann) {
        await sql`
          INSERT INTO portal_messages (channel_id, author_id, author_name, author_role, author_title, body, pinned)
          VALUES (
            ${Number(ann.id)},
            0,
            'Nadeem Traders HQ',
            'owner',
            'Operations Workspace',
            'Welcome to the Nadeem Traders Team Portal! Check your Daily Tasks each morning, coordinate in channels, and submit your Daily Report before shift end so everyone stays aligned.',
            TRUE
          )
        `;
      }
    }

    const [{ tCount }] = await sql`SELECT count(*)::int AS "tCount" FROM portal_task_templates`;
    if (tCount === 0) {
      for (const tpl of DEFAULT_TEMPLATES) {
        await sql`
          INSERT INTO portal_task_templates (title, description, department, assigned_role, priority, due_time, active, created_by_name)
          VALUES (${tpl.title}, ${tpl.description}, ${tpl.department}, ${tpl.assigned_role}, ${tpl.priority}, ${tpl.due_time}, TRUE, 'System')
        `;
      }
    }
  })().catch((err) => {
    portalReady = null;
    throw err;
  });
  return portalReady;
}
