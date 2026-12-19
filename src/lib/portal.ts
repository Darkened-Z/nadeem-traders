import { createServerFn } from "@tanstack/react-start";
import { sql } from "./db";
import { assertAdmin, logAdminAction } from "./admin";
import { ensurePortalTables } from "./portal-tables";
import type { AdminRole, AdminUserView } from "./admin-roles";

export type PortalPriority = "low" | "medium" | "high" | "urgent";
export type PortalTaskStatus = "todo" | "in_progress" | "blocked" | "done";

export interface PortalMember {
  id: number;
  name: string;
  email: string;
  role: AdminRole;
  job_title: string | null;
  department: string | null;
  avatar_color: string | null;
  status_text: string | null;
  active: boolean;
}

export interface PortalChannelView {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  kind: "public" | "announcements" | "dm";
  department: string | null;
  dm_pair: string | null;
  unread_count: number;
  last_message_at: string | null;
  last_message_preview: string | null;
}

export interface PortalMessageView {
  id: number;
  channel_id: number;
  parent_id: number | null;
  author_id: number;
  author_name: string;
  author_role: string;
  author_title: string | null;
  body: string;
  pinned: boolean;
  reactions: Record<string, number[]>;
  ref_type: string | null;
  ref_label: string | null;
  reply_count: number;
  created_at: string;
}

export interface PortalTaskView {
  id: number;
  template_id: number | null;
  work_date: string;
  title: string;
  description: string | null;
  assignee_id: number;
  assignee_name: string;
  assigned_by_name: string;
  department: string;
  priority: PortalPriority;
  status: PortalTaskStatus;
  due_time: string | null;
  blocker_note: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface PortalTaskTemplateView {
  id: number;
  title: string;
  description: string | null;
  department: string;
  assigned_role: string | null;
  assigned_user_id: number | null;
  priority: PortalPriority;
  due_time: string | null;
  active: boolean;
}

export interface PortalReportView {
  id: number;
  work_date: string;
  user_id: number;
  user_name: string;
  user_role: string;
  department: string | null;
  completed_summary: string;
  in_progress_summary: string | null;
  blockers: string | null;
  metrics_note: string | null;
  tasks_completed_count: number;
  tasks_total_count: number;
  status: "submitted" | "reviewed";
  reviewer_name: string | null;
  reviewer_note: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

const AVATAR_COLORS = ["#0B4A36", "#303030", "#C9A24A", "#9A3412", "#8E0B21", "#0C5132", "#4F4700"];

function db() {
  if (!sql) throw new Error("Database not connected");
  return sql;
}

export function todayPktDate(): string {
  return new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10);
}

function actorUid(actor: AdminUserView): number {
  return actor.id ?? 0;
}

function isLead(role: AdminRole): boolean {
  return role === "owner" || role === "manager";
}

function parseReactions(raw: unknown): Record<string, number[]> {
  if (!raw) return {};
  let obj: unknown = raw;
  if (typeof raw === "string") {
    try {
      obj = JSON.parse(raw);
    } catch {
      return {};
    }
  }
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return {};
  const out: Record<string, number[]> = {};
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    if (Array.isArray(v)) out[k] = v.map(Number).filter((n) => Number.isFinite(n));
  }
  return out;
}

async function fetchActiveMembers(currentActor: AdminUserView): Promise<PortalMember[]> {
  const q = db();
  const rows = await q`
    SELECT id, name, email, role, job_title, department, avatar_color, status_text, active
    FROM admin_users
    WHERE active = TRUE
    ORDER BY CASE role WHEN 'owner' THEN 0 WHEN 'manager' THEN 1 ELSE 2 END, name ASC
  `;
  const members: PortalMember[] = rows.map((r, idx) => ({
    id: Number(r.id),
    name: String(r.name),
    email: String(r.email),
    role: (r.role as AdminRole) || "staff",
    job_title: (r.job_title as string | null) ?? null,
    department: (r.department as string | null) ?? null,
    avatar_color: (r.avatar_color as string | null) || AVATAR_COLORS[idx % AVATAR_COLORS.length],
    status_text: (r.status_text as string | null) ?? null,
    active: r.active !== false,
  }));

  // Ensure master-password Owner (id 0) appears cleanly if logged in via master password
  if (currentActor.id === null) {
    members.unshift({
      id: 0,
      name: currentActor.name,
      email: currentActor.email,
      role: "owner",
      job_title: "Store Owner",
      department: "Management",
      avatar_color: "#0B4A36",
      status_text: "Online",
      active: true,
    });
  }
  return members;
}

/** Materializes today's recurring daily task templates once per (template_id, work_date, assignee_id). */
async function materializeDailyTasks(workDate: string, members: PortalMember[]): Promise<void> {
  const q = db();
  const templates =
    await q`SELECT * FROM portal_task_templates WHERE active = TRUE ORDER BY id ASC`;
  if (templates.length === 0 || members.length === 0) return;

  const existing = await q`
    SELECT template_id, assignee_id
    FROM portal_tasks
    WHERE work_date = ${workDate} AND template_id IS NOT NULL
  `;
  const seen = new Set(existing.map((r) => `${r.template_id}:${r.assignee_id}`));

  for (const tpl of templates) {
    const tplId = Number(tpl.id);
    const assignedUserId = tpl.assigned_user_id != null ? Number(tpl.assigned_user_id) : null;
    const assignedRole = (tpl.assigned_role as string | null) ?? null;

    let targets: PortalMember[] = [];
    if (assignedUserId != null) {
      targets = members.filter((m) => m.id === assignedUserId);
    } else if (assignedRole) {
      targets = members.filter((m) => m.role === assignedRole);
      // If no member has that specific role yet (e.g. solo owner testing), fall back to owner(s) so daily checklist still shows
      if (targets.length === 0) targets = members.filter((m) => m.role === "owner").slice(0, 1);
    } else {
      targets = members;
    }

    for (const m of targets) {
      const key = `${tplId}:${m.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      await q`
        INSERT INTO portal_tasks (
          template_id, work_date, title, description, assignee_id, assignee_name,
          assigned_by_name, department, priority, status, due_time
        )
        VALUES (
          ${tplId}, ${workDate}, ${String(tpl.title)}, ${(tpl.description as string | null) ?? null},
          ${m.id}, ${m.name}, 'Daily Schedule', ${String(tpl.department || "Operations")},
          ${String(tpl.priority || "medium")}, 'todo', ${(tpl.due_time as string | null) ?? null}
        )
      `;
    }
  }
}

async function fetchChannelsForUser(
  uid: number,
  members: PortalMember[],
): Promise<PortalChannelView[]> {
  const q = db();
  const rows = await q`
    SELECT
      c.id, c.slug, c.name, c.description, c.kind, c.department, c.dm_pair,
      (
        SELECT count(*)::int
        FROM portal_messages m
        LEFT JOIN portal_channel_reads r ON r.channel_id = c.id AND r.user_id = ${uid}
        WHERE m.channel_id = c.id
          AND m.parent_id IS NULL
          AND m.author_id <> ${uid}
          AND (r.last_read_at IS NULL OR m.created_at > r.last_read_at)
      ) AS unread_count,
      (
        SELECT max(m.created_at)
        FROM portal_messages m
        WHERE m.channel_id = c.id AND m.parent_id IS NULL
      ) AS last_message_at,
      (
        SELECT m.body
        FROM portal_messages m
        WHERE m.channel_id = c.id AND m.parent_id IS NULL
        ORDER BY m.created_at DESC
        LIMIT 1
      ) AS last_message_preview
    FROM portal_channels c
    WHERE c.kind <> 'dm'
       OR c.dm_pair LIKE ${`${uid}:%`}
       OR c.dm_pair LIKE ${`%:${uid}`}
    ORDER BY
      CASE c.kind WHEN 'announcements' THEN 0 WHEN 'public' THEN 1 ELSE 2 END,
      c.id ASC
  `;

  const memberById = new Map(members.map((m) => [m.id, m]));
  return rows.map((r) => {
    let displayName = String(r.name);
    const kind = (r.kind as PortalChannelView["kind"]) || "public";
    const dmPair = (r.dm_pair as string | null) ?? null;
    if (kind === "dm" && dmPair) {
      const ids = dmPair.split(":").map(Number);
      const otherId = ids[0] === uid ? ids[1] : ids[0];
      const other = memberById.get(otherId);
      if (other) displayName = other.name;
    }
    return {
      id: Number(r.id),
      slug: String(r.slug),
      name: displayName,
      description: (r.description as string | null) ?? null,
      kind,
      department: (r.department as string | null) ?? null,
      dm_pair: dmPair,
      unread_count: Number(r.unread_count ?? 0),
      last_message_at: r.last_message_at ? new Date(String(r.last_message_at)).toISOString() : null,
      last_message_preview: (r.last_message_preview as string | null) ?? null,
    };
  });
}

function mapTask(r: Record<string, unknown>): PortalTaskView {
  return {
    id: Number(r.id),
    template_id: r.template_id != null ? Number(r.template_id) : null,
    work_date: String(r.work_date),
    title: String(r.title),
    description: (r.description as string | null) ?? null,
    assignee_id: Number(r.assignee_id ?? 0),
    assignee_name: String(r.assignee_name ?? ""),
    assigned_by_name: String(r.assigned_by_name ?? ""),
    department: String(r.department ?? "Operations"),
    priority: (r.priority as PortalPriority) || "medium",
    status: (r.status as PortalTaskStatus) || "todo",
    due_time: (r.due_time as string | null) ?? null,
    blocker_note: (r.blocker_note as string | null) ?? null,
    completed_at: r.completed_at ? new Date(String(r.completed_at)).toISOString() : null,
    created_at: r.created_at
      ? new Date(String(r.created_at)).toISOString()
      : new Date().toISOString(),
  };
}

function mapReport(r: Record<string, unknown>): PortalReportView {
  return {
    id: Number(r.id),
    work_date: String(r.work_date),
    user_id: Number(r.user_id ?? 0),
    user_name: String(r.user_name ?? ""),
    user_role: String(r.user_role ?? "staff"),
    department: (r.department as string | null) ?? null,
    completed_summary: String(r.completed_summary ?? ""),
    in_progress_summary: (r.in_progress_summary as string | null) ?? null,
    blockers: (r.blockers as string | null) ?? null,
    metrics_note: (r.metrics_note as string | null) ?? null,
    tasks_completed_count: Number(r.tasks_completed_count ?? 0),
    tasks_total_count: Number(r.tasks_total_count ?? 0),
    status: r.status === "reviewed" ? "reviewed" : "submitted",
    reviewer_name: (r.reviewer_name as string | null) ?? null,
    reviewer_note: (r.reviewer_note as string | null) ?? null,
    reviewed_at: r.reviewed_at ? new Date(String(r.reviewed_at)).toISOString() : null,
    created_at: r.created_at
      ? new Date(String(r.created_at)).toISOString()
      : new Date().toISOString(),
    updated_at: r.updated_at
      ? new Date(String(r.updated_at)).toISOString()
      : new Date().toISOString(),
  };
}

export const portalGetDashboard = createServerFn({ method: "GET" }).handler(async () => {
  const actor = await assertAdmin("overview");
  await ensurePortalTables();
  const uid = actorUid(actor);
  const today = todayPktDate();
  const team = await fetchActiveMembers(actor);
  await materializeDailyTasks(today, team);

  const q = db();
  const [todayTaskRows, overdueRows, reportRows, channels, announcements] = await Promise.all([
    q`
      SELECT * FROM portal_tasks
      WHERE work_date = ${today}
      ORDER BY
        CASE status WHEN 'blocked' THEN 0 WHEN 'in_progress' THEN 1 WHEN 'todo' THEN 2 ELSE 3 END,
        CASE priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END,
        due_time NULLS LAST, id ASC
    `,
    q`
      SELECT * FROM portal_tasks
      WHERE work_date < ${today} AND status <> 'done' AND assignee_id = ${uid}
      ORDER BY work_date DESC, id ASC
      LIMIT 10
    `,
    q`SELECT * FROM portal_daily_reports WHERE work_date = ${today} ORDER BY updated_at DESC`,
    fetchChannelsForUser(uid, team),
    q`
      SELECT m.*, c.slug AS channel_slug
      FROM portal_messages m
      JOIN portal_channels c ON c.id = m.channel_id
      WHERE c.slug IN ('announcements', 'daily-reports') AND m.parent_id IS NULL
      ORDER BY m.created_at DESC
      LIMIT 6
    `,
  ]);

  const allTodayTasks = todayTaskRows.map((r) => mapTask(r as Record<string, unknown>));
  const myTodayTasks = allTodayTasks.filter((t) => t.assignee_id === uid);
  const myOverdueTasks = overdueRows.map((r) => mapTask(r as Record<string, unknown>));
  const reportsToday = reportRows.map((r) => mapReport(r as Record<string, unknown>));

  const myDone = myTodayTasks.filter((t) => t.status === "done").length;
  const teamDone = allTodayTasks.filter((t) => t.status === "done").length;
  const blockersCount =
    allTodayTasks.filter((t) => t.status === "blocked").length +
    reportsToday.filter((r) => Boolean(r.blockers && r.blockers.trim())).length;
  const unreadTotal = channels.reduce((s, c) => s + c.unread_count, 0);

  return {
    today,
    actor: { ...actor, uid },
    team,
    myTodayTasks,
    myOverdueTasks,
    allTodayTasks,
    reportsToday,
    myReportSubmitted: reportsToday.some((r) => r.user_id === uid),
    channels,
    recentFeed: announcements.map((m) => ({
      id: Number(m.id),
      channel_id: Number(m.channel_id),
      channel_slug: String(m.channel_slug),
      author_name: String(m.author_name),
      author_role: String(m.author_role),
      body: String(m.body),
      pinned: Boolean(m.pinned),
      created_at: new Date(String(m.created_at)).toISOString(),
    })),
    stats: {
      myDone,
      myTotal: myTodayTasks.length,
      teamDone,
      teamTotal: allTodayTasks.length,
      reportsSubmitted: reportsToday.length,
      teamCount: team.length,
      blockersCount,
      unreadTotal,
    },
  };
});

export const portalListChannels = createServerFn({ method: "GET" }).handler(async () => {
  const actor = await assertAdmin("overview");
  await ensurePortalTables();
  const uid = actorUid(actor);
  const team = await fetchActiveMembers(actor);
  const channels = await fetchChannelsForUser(uid, team);
  return { actor: { ...actor, uid }, team, channels };
});

export const portalCreateChannel = createServerFn({ method: "POST" })
  .validator(
    (data: {
      name: string;
      description?: string;
      kind?: "public" | "announcements";
      department?: string;
    }) => {
      const slug = data.name
        ?.trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "-")
        .replace(/^-|-$/g, "");
      if (!slug || slug.length < 2) throw new Error("Channel name must be at least 2 characters");
      return { ...data, slug };
    },
  )
  .handler(async ({ data }) => {
    const actor = await assertAdmin("overview");
    if (!isLead(actor.role)) throw new Error("Only Owners and Managers can create channels");
    await ensurePortalTables();
    const kind = data.kind === "announcements" ? "announcements" : "public";
    const [row] = await db()`
      INSERT INTO portal_channels (slug, name, description, kind, department, created_by_name)
      VALUES (${data.slug}, ${data.slug}, ${data.description?.trim() || null}, ${kind}, ${data.department?.trim() || "Operations"}, ${actor.name})
      ON CONFLICT (slug) DO UPDATE SET description = COALESCE(EXCLUDED.description, portal_channels.description)
      RETURNING *
    `;
    await logAdminAction(actor, "portal.channel.created", `#${data.slug}`);
    return { id: Number(row.id), slug: String(row.slug), name: String(row.name) };
  });

export const portalOpenDm = createServerFn({ method: "POST" })
  .validator((data: { targetUserId: number }) => data)
  .handler(async ({ data }) => {
    const actor = await assertAdmin("overview");
    await ensurePortalTables();
    const uid = actorUid(actor);
    const otherId = Number(data.targetUserId);
    if (!Number.isInteger(otherId) || otherId === uid)
      throw new Error("Choose another team member to message");
    const pair = [uid, otherId].sort((a, b) => a - b).join(":");
    const slug = `dm-${pair.replace(":", "-")}`;
    const [existing] =
      await db()`SELECT id, slug FROM portal_channels WHERE dm_pair = ${pair} LIMIT 1`;
    if (existing) return { id: Number(existing.id), slug: String(existing.slug) };
    const [created] = await db()`
      INSERT INTO portal_channels (slug, name, description, kind, dm_pair, created_by_name)
      VALUES (${slug}, 'Direct Message', 'Private 1-on-1 conversation', 'dm', ${pair}, ${actor.name})
      RETURNING id, slug
    `;
    return { id: Number(created.id), slug: String(created.slug) };
  });

export const portalGetMessages = createServerFn({ method: "POST" })
  .validator((data: { channelId: number; parentId?: number | null }) => data)
  .handler(async ({ data }) => {
    const actor = await assertAdmin("overview");
    await ensurePortalTables();
    const uid = actorUid(actor);
    const q = db();
    const [ch] =
      await q`SELECT id, kind, dm_pair FROM portal_channels WHERE id = ${data.channelId} LIMIT 1`;
    if (!ch) throw new Error("Channel not found");
    if (ch.kind === "dm") {
      const allowed = String(ch.dm_pair ?? "")
        .split(":")
        .map(Number);
      if (!allowed.includes(uid)) throw new Error("Forbidden");
    }

    const rows = data.parentId
      ? await q`
          SELECT m.*, 0::int AS reply_count
          FROM portal_messages m
          WHERE m.channel_id = ${data.channelId} AND m.parent_id = ${data.parentId}
          ORDER BY m.created_at ASC
          LIMIT 100
        `
      : await q`
          SELECT m.*,
            (SELECT count(*)::int FROM portal_messages r WHERE r.parent_id = m.id) AS reply_count
          FROM portal_messages m
          WHERE m.channel_id = ${data.channelId} AND m.parent_id IS NULL
          ORDER BY m.created_at DESC
          LIMIT 80
        `;

    if (!data.parentId) {
      await q`
        INSERT INTO portal_channel_reads (channel_id, user_id, last_read_at)
        VALUES (${data.channelId}, ${uid}, NOW())
        ON CONFLICT (channel_id, user_id) DO UPDATE SET last_read_at = NOW()
      `;
    }

    const ordered = data.parentId ? rows : [...rows].reverse();
    return ordered.map((r): PortalMessageView => ({
      id: Number(r.id),
      channel_id: Number(r.channel_id),
      parent_id: r.parent_id != null ? Number(r.parent_id) : null,
      author_id: Number(r.author_id ?? 0),
      author_name: String(r.author_name),
      author_role: String(r.author_role ?? "staff"),
      author_title: (r.author_title as string | null) ?? null,
      body: String(r.body),
      pinned: Boolean(r.pinned),
      reactions: parseReactions(r.reactions),
      ref_type: (r.ref_type as string | null) ?? null,
      ref_label: (r.ref_label as string | null) ?? null,
      reply_count: Number(r.reply_count ?? 0),
      created_at: new Date(String(r.created_at)).toISOString(),
    }));
  });

export const portalSendMessage = createServerFn({ method: "POST" })
  .validator(
    (data: {
      channelId: number;
      parentId?: number | null;
      body: string;
      refType?: string | null;
      refLabel?: string | null;
    }) => {
      if (!data.body?.trim()) throw new Error("Message cannot be empty");
      return data;
    },
  )
  .handler(async ({ data }) => {
    const actor = await assertAdmin("overview");
    await ensurePortalTables();
    const uid = actorUid(actor);
    const q = db();
    const [ch] =
      await q`SELECT id, kind, dm_pair FROM portal_channels WHERE id = ${data.channelId} LIMIT 1`;
    if (!ch) throw new Error("Channel not found");
    if (ch.kind === "announcements" && !data.parentId && !isLead(actor.role)) {
      throw new Error(
        "Only Owners and Managers can post in #announcements (replies in threads are allowed)",
      );
    }
    if (ch.kind === "dm") {
      const allowed = String(ch.dm_pair ?? "")
        .split(":")
        .map(Number);
      if (!allowed.includes(uid)) throw new Error("Forbidden");
    }

    let authorTitle: string | null = actor.id === null ? "Store Owner" : null;
    if (actor.id != null) {
      const [u] = await q`SELECT job_title FROM admin_users WHERE id = ${actor.id} LIMIT 1`;
      authorTitle = (u?.job_title as string | null) ?? null;
    }

    const [row] = await q`
      INSERT INTO portal_messages (
        channel_id, parent_id, author_id, author_name, author_role, author_title, body, ref_type, ref_label
      )
      VALUES (
        ${data.channelId}, ${data.parentId ?? null}, ${uid}, ${actor.name}, ${actor.role}, ${authorTitle},
        ${data.body.trim().slice(0, 4000)}, ${data.refType?.trim() || null}, ${data.refLabel?.trim() || null}
      )
      RETURNING *
    `;

    await q`
      INSERT INTO portal_channel_reads (channel_id, user_id, last_read_at)
      VALUES (${data.channelId}, ${uid}, NOW())
      ON CONFLICT (channel_id, user_id) DO UPDATE SET last_read_at = NOW()
    `;

    return { id: Number(row.id) };
  });

export const portalToggleReaction = createServerFn({ method: "POST" })
  .validator((data: { messageId: number; emoji: string }) => data)
  .handler(async ({ data }) => {
    const actor = await assertAdmin("overview");
    await ensurePortalTables();
    const uid = actorUid(actor);
    const emoji = data.emoji.trim().slice(0, 8);
    if (!emoji) throw new Error("Invalid reaction");
    const q = db();
    const [msg] =
      await q`SELECT id, reactions FROM portal_messages WHERE id = ${data.messageId} LIMIT 1`;
    if (!msg) throw new Error("Message not found");
    const reactions = parseReactions(msg.reactions);
    const current = new Set(reactions[emoji] ?? []);
    if (current.has(uid)) current.delete(uid);
    else current.add(uid);
    if (current.size === 0) delete reactions[emoji];
    else reactions[emoji] = [...current];
    await q`UPDATE portal_messages SET reactions = ${JSON.stringify(reactions)}::jsonb WHERE id = ${data.messageId}`;
    return { ok: true, reactions };
  });

export const portalTogglePin = createServerFn({ method: "POST" })
  .validator((data: { messageId: number }) => data)
  .handler(async ({ data }) => {
    const actor = await assertAdmin("overview");
    await ensurePortalTables();
    const q = db();
    const [msg] =
      await q`SELECT id, author_id, pinned FROM portal_messages WHERE id = ${data.messageId} LIMIT 1`;
    if (!msg) throw new Error("Message not found");
    if (!isLead(actor.role) && Number(msg.author_id) !== actorUid(actor)) {
      throw new Error("Only Owners, Managers, or the message author can pin messages");
    }
    const next = !msg.pinned;
    await q`UPDATE portal_messages SET pinned = ${next} WHERE id = ${data.messageId}`;
    return { ok: true, pinned: next };
  });

export const portalListTasks = createServerFn({ method: "POST" })
  .validator((data: { date?: string; scope?: "day" | "all" }) => data)
  .handler(async ({ data }) => {
    const actor = await assertAdmin("overview");
    await ensurePortalTables();
    const uid = actorUid(actor);
    const today = todayPktDate();
    const workDate = data.date?.trim() || today;
    const team = await fetchActiveMembers(actor);
    if (workDate === today) await materializeDailyTasks(today, team);

    const q = db();
    const [taskRows, templateRows] = await Promise.all([
      data.scope === "all"
        ? q`
            SELECT * FROM portal_tasks
            ORDER BY work_date DESC, CASE status WHEN 'blocked' THEN 0 WHEN 'in_progress' THEN 1 WHEN 'todo' THEN 2 ELSE 3 END, id DESC
            LIMIT 120
          `
        : q`
            SELECT * FROM portal_tasks
            WHERE work_date = ${workDate}
            ORDER BY
              CASE status WHEN 'blocked' THEN 0 WHEN 'in_progress' THEN 1 WHEN 'todo' THEN 2 ELSE 3 END,
              CASE priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END,
              due_time NULLS LAST, id ASC
          `,
      q`SELECT * FROM portal_task_templates ORDER BY active DESC, due_time NULLS LAST, id ASC`,
    ]);

    return {
      today,
      workDate,
      actor: { ...actor, uid },
      team,
      tasks: taskRows.map((r) => mapTask(r as Record<string, unknown>)),
      templates: templateRows.map((t): PortalTaskTemplateView => ({
        id: Number(t.id),
        title: String(t.title),
        description: (t.description as string | null) ?? null,
        department: String(t.department ?? "Operations"),
        assigned_role: (t.assigned_role as string | null) ?? null,
        assigned_user_id: t.assigned_user_id != null ? Number(t.assigned_user_id) : null,
        priority: (t.priority as PortalPriority) || "medium",
        due_time: (t.due_time as string | null) ?? null,
        active: t.active !== false,
      })),
    };
  });

export const portalCreateTask = createServerFn({ method: "POST" })
  .validator(
    (data: {
      title: string;
      description?: string;
      assigneeId?: number;
      department?: string;
      priority?: PortalPriority;
      workDate?: string;
      dueTime?: string;
    }) => {
      if (!data.title?.trim()) throw new Error("Task title is required");
      return data;
    },
  )
  .handler(async ({ data }) => {
    const actor = await assertAdmin("overview");
    await ensurePortalTables();
    const uid = actorUid(actor);
    const team = await fetchActiveMembers(actor);
    const requestedAssignee = data.assigneeId != null ? Number(data.assigneeId) : uid;
    if (!isLead(actor.role) && requestedAssignee !== uid) {
      throw new Error("Only Owners and Managers can assign tasks to other team members");
    }
    const target = team.find((m) => m.id === requestedAssignee) ?? {
      id: uid,
      name: actor.name,
      department: "Operations",
    };
    const workDate = data.workDate?.trim() || todayPktDate();
    const priority: PortalPriority =
      data.priority && ["low", "medium", "high", "urgent"].includes(data.priority)
        ? data.priority
        : "medium";

    const [row] = await db()`
      INSERT INTO portal_tasks (
        work_date, title, description, assignee_id, assignee_name, assigned_by_name,
        department, priority, status, due_time
      )
      VALUES (
        ${workDate}, ${data.title.trim().slice(0, 200)}, ${data.description?.trim() || null},
        ${target.id}, ${target.name}, ${actor.name},
        ${data.department?.trim() || target.department || "Operations"}, ${priority}, 'todo',
        ${data.dueTime?.trim() || null}
      )
      RETURNING *
    `;
    await logAdminAction(actor, "portal.task.created", `${data.title.trim()} -> ${target.name}`);
    return mapTask(row as Record<string, unknown>);
  });

export const portalUpdateTaskStatus = createServerFn({ method: "POST" })
  .validator((data: { id: number; status: PortalTaskStatus; blockerNote?: string | null }) => {
    if (!["todo", "in_progress", "blocked", "done"].includes(data.status))
      throw new Error("Invalid status");
    return data;
  })
  .handler(async ({ data }) => {
    const actor = await assertAdmin("overview");
    await ensurePortalTables();
    const q = db();
    const [existing] =
      await q`SELECT id, assignee_id FROM portal_tasks WHERE id = ${data.id} LIMIT 1`;
    if (!existing) throw new Error("Task not found");
    if (!isLead(actor.role) && Number(existing.assignee_id) !== actorUid(actor)) {
      throw new Error("You can only update your own assigned tasks");
    }
    const completedAt = data.status === "done" ? new Date().toISOString() : null;
    const blockerNote =
      data.status === "blocked" ? data.blockerNote?.trim() || "Blocked — needs review" : null;
    const [row] = await q`
      UPDATE portal_tasks
      SET status = ${data.status},
          blocker_note = ${blockerNote},
          completed_at = ${completedAt},
          updated_at = NOW()
      WHERE id = ${data.id}
      RETURNING *
    `;
    return mapTask(row as Record<string, unknown>);
  });

export const portalDeleteTask = createServerFn({ method: "POST" })
  .validator((data: { id: number }) => data)
  .handler(async ({ data }) => {
    const actor = await assertAdmin("overview");
    await ensurePortalTables();
    const q = db();
    const [existing] =
      await q`SELECT id, assignee_id, assigned_by_name FROM portal_tasks WHERE id = ${data.id} LIMIT 1`;
    if (!existing) return { ok: true };
    if (!isLead(actor.role) && Number(existing.assignee_id) !== actorUid(actor)) {
      throw new Error("Forbidden");
    }
    await q`DELETE FROM portal_tasks WHERE id = ${data.id}`;
    return { ok: true };
  });

export const portalSaveTaskTemplate = createServerFn({ method: "POST" })
  .validator(
    (data: {
      id?: number;
      title: string;
      description?: string;
      department?: string;
      assignedRole?: string | null;
      assignedUserId?: number | null;
      priority?: PortalPriority;
      dueTime?: string | null;
      active?: boolean;
    }) => {
      if (!data.title?.trim()) throw new Error("Template title is required");
      return data;
    },
  )
  .handler(async ({ data }) => {
    const actor = await assertAdmin("overview");
    if (!isLead(actor.role))
      throw new Error("Only Owners and Managers can manage daily recurring templates");
    await ensurePortalTables();
    const q = db();
    const dept = data.department?.trim() || "Operations";
    const role = data.assignedRole?.trim() || null;
    const userId =
      data.assignedUserId != null && Number.isInteger(Number(data.assignedUserId))
        ? Number(data.assignedUserId)
        : null;
    const priority: PortalPriority =
      data.priority && ["low", "medium", "high", "urgent"].includes(data.priority)
        ? data.priority
        : "medium";
    const active = data.active !== false;

    if (data.id) {
      await q`
        UPDATE portal_task_templates
        SET title = ${data.title.trim()}, description = ${data.description?.trim() || null},
            department = ${dept}, assigned_role = ${role}, assigned_user_id = ${userId},
            priority = ${priority}, due_time = ${data.dueTime?.trim() || null}, active = ${active}
        WHERE id = ${data.id}
      `;
    } else {
      await q`
        INSERT INTO portal_task_templates (title, description, department, assigned_role, assigned_user_id, priority, due_time, active, created_by_name)
        VALUES (${data.title.trim()}, ${data.description?.trim() || null}, ${dept}, ${role}, ${userId}, ${priority}, ${data.dueTime?.trim() || null}, ${active}, ${actor.name})
      `;
    }
    const team = await fetchActiveMembers(actor);
    await materializeDailyTasks(todayPktDate(), team);
    await logAdminAction(actor, "portal.template.saved", data.title.trim());
    return { ok: true };
  });

export const portalDeleteTaskTemplate = createServerFn({ method: "POST" })
  .validator((data: { id: number }) => data)
  .handler(async ({ data }) => {
    const actor = await assertAdmin("overview");
    if (!isLead(actor.role)) throw new Error("Only Owners and Managers can delete templates");
    await ensurePortalTables();
    await db()`DELETE FROM portal_task_templates WHERE id = ${data.id}`;
    return { ok: true };
  });

export const portalGetReports = createServerFn({ method: "POST" })
  .validator((data: { date?: string }) => data)
  .handler(async ({ data }) => {
    const actor = await assertAdmin("overview");
    await ensurePortalTables();
    const uid = actorUid(actor);
    const today = todayPktDate();
    const workDate = data.date?.trim() || today;
    const team = await fetchActiveMembers(actor);
    if (workDate === today) await materializeDailyTasks(today, team);

    const last7Dates = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(Date.now() + 5 * 3_600_000 - (6 - i) * 86_400_000);
      return d.toISOString().slice(0, 10);
    });

    const q = db();
    const [dayReports, weekReports, myDayTasks] = await Promise.all([
      q`SELECT * FROM portal_daily_reports WHERE work_date = ${workDate} ORDER BY updated_at DESC`,
      q`
        SELECT work_date, user_id, status, blockers
        FROM portal_daily_reports
        WHERE work_date >= ${last7Dates[0]} AND work_date <= ${last7Dates[6]}
      `,
      q`
        SELECT * FROM portal_tasks
        WHERE work_date = ${workDate} AND assignee_id = ${uid}
        ORDER BY status DESC, id ASC
      `,
    ]);

    const reports = dayReports.map((r) => mapReport(r as Record<string, unknown>));
    const myReport = reports.find((r) => r.user_id === uid) ?? null;

    const matrix = team.map((m) => ({
      member: m,
      days: last7Dates.map((d) => {
        const hit = weekReports.find(
          (r) => String(r.work_date) === d && Number(r.user_id) === m.id,
        );
        return {
          date: d,
          state: !hit
            ? ("missing" as const)
            : hit.blockers && String(hit.blockers).trim()
              ? ("blocker" as const)
              : hit.status === "reviewed"
                ? ("reviewed" as const)
                : ("submitted" as const),
        };
      }),
    }));

    return {
      today,
      workDate,
      actor: { ...actor, uid },
      team,
      reports,
      myReport,
      myTasksForDate: myDayTasks.map((r) => mapTask(r as Record<string, unknown>)),
      last7Dates,
      matrix,
    };
  });

export const portalSubmitDailyReport = createServerFn({ method: "POST" })
  .validator(
    (data: {
      workDate?: string;
      completedSummary: string;
      inProgressSummary?: string;
      blockers?: string;
      metricsNote?: string;
    }) => {
      if (!data.completedSummary?.trim())
        throw new Error("Please summarize what you completed today");
      return data;
    },
  )
  .handler(async ({ data }) => {
    const actor = await assertAdmin("overview");
    await ensurePortalTables();
    const uid = actorUid(actor);
    const workDate = data.workDate?.trim() || todayPktDate();
    const q = db();

    const taskCounts = await q`
      SELECT
        count(*)::int AS total,
        count(*) FILTER (WHERE status = 'done')::int AS done
      FROM portal_tasks
      WHERE work_date = ${workDate} AND assignee_id = ${uid}
    `;
    const totalTasks = Number(taskCounts[0]?.total ?? 0);
    const doneTasks = Number(taskCounts[0]?.done ?? 0);

    let department: string | null = actor.id === null ? "Management" : null;
    if (actor.id != null) {
      const [u] = await q`SELECT department FROM admin_users WHERE id = ${actor.id} LIMIT 1`;
      department = (u?.department as string | null) ?? null;
    }

    const [saved] = await q`
      INSERT INTO portal_daily_reports (
        work_date, user_id, user_name, user_role, department,
        completed_summary, in_progress_summary, blockers, metrics_note,
        tasks_completed_count, tasks_total_count, status, updated_at
      )
      VALUES (
        ${workDate}, ${uid}, ${actor.name}, ${actor.role}, ${department},
        ${data.completedSummary.trim().slice(0, 3000)},
        ${data.inProgressSummary?.trim().slice(0, 2000) || null},
        ${data.blockers?.trim().slice(0, 2000) || null},
        ${data.metricsNote?.trim().slice(0, 500) || null},
        ${doneTasks}, ${totalTasks}, 'submitted', NOW()
      )
      ON CONFLICT (work_date, user_id) DO UPDATE SET
        completed_summary = EXCLUDED.completed_summary,
        in_progress_summary = EXCLUDED.in_progress_summary,
        blockers = EXCLUDED.blockers,
        metrics_note = EXCLUDED.metrics_note,
        tasks_completed_count = EXCLUDED.tasks_completed_count,
        tasks_total_count = EXCLUDED.tasks_total_count,
        updated_at = NOW()
      RETURNING *
    `;

    // Auto-post formatted report card into #daily-reports channel (Slack + Geekbot workflow)
    const [reportsChannel] =
      await q`SELECT id FROM portal_channels WHERE slug = 'daily-reports' LIMIT 1`;
    if (reportsChannel) {
      const parts = [
        `📋 Daily Report (${workDate}) — ${doneTasks}/${totalTasks} tasks done`,
        `Done: ${data.completedSummary.trim()}`,
      ];
      if (data.inProgressSummary?.trim()) parts.push(`Next: ${data.inProgressSummary.trim()}`);
      if (data.blockers?.trim()) parts.push(`🚨 Blocker: ${data.blockers.trim()}`);
      if (data.metricsNote?.trim()) parts.push(`Metrics: ${data.metricsNote.trim()}`);

      await q`
        INSERT INTO portal_messages (channel_id, author_id, author_name, author_role, author_title, body, ref_type, ref_label)
        VALUES (
          ${Number(reportsChannel.id)}, ${uid}, ${actor.name}, ${actor.role}, ${department},
          ${parts.join("\n")}, 'report', ${workDate}
        )
      `;
    }

    await logAdminAction(
      actor,
      "portal.report.submitted",
      `${workDate} (${doneTasks}/${totalTasks})`,
    );
    return mapReport(saved as Record<string, unknown>);
  });

export const portalReviewDailyReport = createServerFn({ method: "POST" })
  .validator((data: { id: number; reviewerNote?: string }) => data)
  .handler(async ({ data }) => {
    const actor = await assertAdmin("overview");
    if (!isLead(actor.role)) throw new Error("Only Owners and Managers can review daily reports");
    await ensurePortalTables();
    const [row] = await db()`
      UPDATE portal_daily_reports
      SET status = 'reviewed',
          reviewer_name = ${actor.name},
          reviewer_note = ${data.reviewerNote?.trim() || null},
          reviewed_at = NOW(),
          updated_at = NOW()
      WHERE id = ${data.id}
      RETURNING *
    `;
    if (!row) throw new Error("Report not found");
    return mapReport(row as Record<string, unknown>);
  });

export const portalListTeam = createServerFn({ method: "GET" }).handler(async () => {
  const actor = await assertAdmin("overview");
  await ensurePortalTables();
  const uid = actorUid(actor);
  const today = todayPktDate();
  const team = await fetchActiveMembers(actor);
  await materializeDailyTasks(today, team);

  const q = db();
  const [taskAgg, reportRows] = await Promise.all([
    q`
      SELECT
        assignee_id,
        count(*)::int AS total,
        count(*) FILTER (WHERE status = 'done')::int AS done,
        count(*) FILTER (WHERE status = 'blocked')::int AS blocked
      FROM portal_tasks
      WHERE work_date = ${today}
      GROUP BY assignee_id
    `,
    q`SELECT user_id, status, blockers FROM portal_daily_reports WHERE work_date = ${today}`,
  ]);

  const taskMap = new Map(taskAgg.map((r) => [Number(r.assignee_id), r]));
  const reportMap = new Map(reportRows.map((r) => [Number(r.user_id), r]));

  return {
    today,
    actor: { ...actor, uid },
    members: team.map((m) => {
      const t = taskMap.get(m.id);
      const rep = reportMap.get(m.id);
      return {
        ...m,
        tasksDone: Number(t?.done ?? 0),
        tasksTotal: Number(t?.total ?? 0),
        tasksBlocked: Number(t?.blocked ?? 0),
        reportStatus: !rep
          ? ("pending" as const)
          : rep.status === "reviewed"
            ? ("reviewed" as const)
            : ("submitted" as const),
        hasBlockerReport: Boolean(rep?.blockers && String(rep.blockers).trim()),
      };
    }),
  };
});

export const portalUpdateMemberProfile = createServerFn({ method: "POST" })
  .validator(
    (data: { id: number; jobTitle?: string; department?: string; statusText?: string }) => data,
  )
  .handler(async ({ data }) => {
    const actor = await assertAdmin("overview");
    await ensurePortalTables();
    const uid = actorUid(actor);
    if (!isLead(actor.role) && data.id !== uid) {
      throw new Error("You can only edit your own status");
    }
    if (data.id === 0) return { ok: true };
    if (isLead(actor.role)) {
      await db()`
        UPDATE admin_users
        SET job_title = ${data.jobTitle?.trim() || null},
            department = ${data.department?.trim() || null},
            status_text = ${data.statusText?.trim() || null},
            updated_at = NOW()
        WHERE id = ${data.id}
      `;
    } else {
      await db()`
        UPDATE admin_users
        SET status_text = ${data.statusText?.trim() || null}, updated_at = NOW()
        WHERE id = ${data.id}
      `;
    }
    return { ok: true };
  });
