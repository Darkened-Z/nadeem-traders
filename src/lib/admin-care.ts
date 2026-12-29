import { createServerFn } from "@tanstack/react-start";
import { sql } from "./db";
import { assertAdmin, logAdminAction } from "./admin";
import { productPath } from "./catalog";
import { ensureCareTables, syncProductRating } from "./care-tables";
import { escapeHtml, sendTransactionalEmail } from "./mailer";
import { serverCache } from "./server-cache";

const MESSAGE_STATUSES = ["Open", "In Progress", "Resolved", "Closed"] as const;

export interface AdminReviewRow {
  id: number;
  product_id: number;
  product_name: string;
  user_id: number | null;
  author_name: string;
  author_email: string | null;
  rating: number;
  comment: string | null;
  approved: boolean;
  admin_reply: string | null;
  admin_replied_at: string | Date | null;
  created_at: string | Date;
}

export interface AdminQuestionRow {
  id: number;
  product_id: number;
  product_name: string;
  author_name: string;
  author_email: string | null;
  question: string;
  answer: string | null;
  answered_by: string | null;
  answered_at: string | Date | null;
  published: boolean;
  created_at: string | Date;
}

export interface AdminMessageItem {
  source: "ticket" | "inquiry";
  id: number;
  kind: string;
  sender_name: string;
  sender_email: string | null;
  sender_phone: string | null;
  city: string | null;
  subject: string;
  message: string;
  status: string;
  reply: string | null;
  replied_by: string | null;
  replied_at: string | Date | null;
  created_at: string | Date;
  user_id: number | null;
}

function db() {
  if (!sql) throw new Error("Database not connected");
  return sql;
}

export const adminListReviewsAndQa = createServerFn({ method: "GET" }).handler(async () => {
  await assertAdmin("reviews");
  await ensureCareTables();
  const q = db();
  const [reviews, questions] = await Promise.all([
    q<AdminReviewRow[]>`
      SELECT
        r.id,
        r.product_id,
        COALESCE(p.name, 'Product #' || r.product_id) AS product_name,
        r.user_id,
        COALESCE(u.name, 'Verified Customer') AS author_name,
        u.email AS author_email,
        r.rating,
        r.comment,
        COALESCE(r.approved, TRUE) AS approved,
        r.admin_reply,
        r.admin_replied_at,
        r.created_at
      FROM reviews r
      LEFT JOIN products p ON p.id = r.product_id
      LEFT JOIN users u ON u.id = r.user_id
      ORDER BY r.created_at DESC, r.id DESC
    `,
    q<AdminQuestionRow[]>`
      SELECT
        pq.id,
        pq.product_id,
        COALESCE(p.name, 'Product #' || pq.product_id) AS product_name,
        pq.author_name,
        pq.author_email,
        pq.question,
        pq.answer,
        pq.answered_by,
        pq.answered_at,
        COALESCE(pq.published, TRUE) AS published,
        pq.created_at
      FROM product_questions pq
      LEFT JOIN products p ON p.id = pq.product_id
      ORDER BY pq.created_at DESC, pq.id DESC
    `,
  ]);
  return { reviews, questions };
});

export const adminUpdateReview = createServerFn({ method: "POST" })
  .validator((data: { id: number; approved: boolean; reply?: string }) => {
    if (!Number.isInteger(data.id)) throw new Error("Invalid review id");
    return { id: data.id, approved: Boolean(data.approved), reply: data.reply?.trim() || null };
  })
  .handler(async ({ data }) => {
    const actor = await assertAdmin("reviews");
    await ensureCareTables();
    const q = db();
    const [row] = await q`
      UPDATE reviews
      SET
        approved = ${data.approved},
        admin_reply = ${data.reply},
        admin_replied_at = CASE WHEN ${data.reply}::text IS NOT NULL THEN NOW() ELSE admin_replied_at END
      WHERE id = ${data.id}
      RETURNING id, product_id
    `;
    if (!row) throw new Error("Review not found");
    await syncProductRating(Number(row.product_id));
    serverCache.delete("products");
    serverCache.delete(`seo:product:${row.product_id}`);
    await logAdminAction(actor, "review.updated", `#${data.id}${data.approved ? " (approved)" : " (hidden)"}`);
    return { ok: true };
  });

export const adminDeleteReview = createServerFn({ method: "POST" })
  .validator((data: { id: number }) => data)
  .handler(async ({ data }) => {
    const actor = await assertAdmin("reviews");
    await ensureCareTables();
    const q = db();
    const [row] = await q`DELETE FROM reviews WHERE id = ${data.id} RETURNING id, product_id`;
    if (!row) throw new Error("Review not found");
    await syncProductRating(Number(row.product_id));
    serverCache.delete("products");
    serverCache.delete(`seo:product:${row.product_id}`);
    await logAdminAction(actor, "review.deleted", `#${data.id}`);
    return { ok: true };
  });

export const adminAnswerQuestion = createServerFn({ method: "POST" })
  .validator((data: { id: number; answer?: string; published: boolean }) => {
    if (!Number.isInteger(data.id)) throw new Error("Invalid question id");
    return { id: data.id, answer: data.answer?.trim() || null, published: Boolean(data.published) };
  })
  .handler(async ({ data }) => {
    const actor = await assertAdmin("reviews");
    await ensureCareTables();
    const q = db();
    const [row] = await q`
      UPDATE product_questions
      SET
        answer = ${data.answer},
        answered_by = CASE WHEN ${data.answer}::text IS NOT NULL THEN ${actor.name} ELSE answered_by END,
        answered_at = CASE WHEN ${data.answer}::text IS NOT NULL THEN NOW() ELSE answered_at END,
        published = ${data.published}
      WHERE id = ${data.id}
      RETURNING id, product_id, author_name, author_email, question, answer_emailed_at
    `;
    if (!row) throw new Error("Question not found");

    let emailed = false;
    const recipient = row.author_email ? String(row.author_email).trim() : "";
    if (data.published && data.answer && !row.answer_emailed_at && recipient && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
      const [prod] = await q`SELECT id, name FROM products WHERE id = ${row.product_id} LIMIT 1`;
      const prodName = prod ? String(prod.name) : `Product #${row.product_id}`;
      const prodUrl = `https://nadeemtraders.com${productPath({ id: Number(row.product_id), name: prodName })}#reviews`;
      const sent = await sendTransactionalEmail({
        to: recipient,
        subject: `Answer to your question on ${prodName} | Nadeem Traders`,
        html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;border:1px solid #e5e5e5;border-radius:10px;"><h2 style="margin-top:0;color:#0B4A36;">Nadeem Traders Q&amp;A</h2><p style="font-size:14px;color:#333;">Assalam-o-Alaikum <strong>${escapeHtml(String(row.author_name || "Customer"))}</strong>,</p><p style="font-size:13px;color:#555;">We answered your question about <strong>${escapeHtml(prodName)}</strong>:</p><blockquote style="margin:12px 0;padding:10px 14px;background:#f7f7f7;border-left:3px solid #d4d4d8;color:#333;font-size:13px;"><strong>Q:</strong> ${escapeHtml(String(row.question))}</blockquote><div style="margin:12px 0;padding:12px 14px;background:#f0fdf4;border-left:3px solid #0B4A36;color:#14532d;font-size:14px;white-space:pre-line;"><strong>A:</strong> ${escapeHtml(data.answer)}</div><p style="margin-top:18px;"><a href="${escapeHtml(prodUrl)}" style="display:inline-block;background:#0B4A36;color:#fff;padding:10px 16px;text-decoration:none;border-radius:6px;font-size:13px;font-weight:bold;">View Product &amp; Buy Now</a></p></div>`,
      }).catch(() => ({ ok: false }));
      emailed = sent.ok;
      if (emailed) await q`UPDATE product_questions SET answer_emailed_at = NOW() WHERE id = ${data.id}`;
    }

    serverCache.delete(`seo:product:${row.product_id}`);
    await logAdminAction(actor, "question.updated", `#${data.id}${data.published ? "" : " (hidden)"}${emailed ? " [emailed]" : ""}`);
    return { ok: true, emailed };
  });

export const adminDeleteQuestion = createServerFn({ method: "POST" })
  .validator((data: { id: number }) => data)
  .handler(async ({ data }) => {
    const actor = await assertAdmin("reviews");
    await ensureCareTables();
    const q = db();
    const [row] = await q`DELETE FROM product_questions WHERE id = ${data.id} RETURNING id, product_id`;
    if (!row) throw new Error("Question not found");
    serverCache.delete(`seo:product:${row.product_id}`);
    await logAdminAction(actor, "question.deleted", `#${data.id}`);
    return { ok: true };
  });

export const adminListMessages = createServerFn({ method: "GET" }).handler(async () => {
  await assertAdmin("messages");
  await ensureCareTables();
  const q = db();

  const [tickets, inquiries] = await Promise.all([
    q<AdminMessageItem[]>`
      SELECT
        'ticket'::text AS source,
        t.id,
        'ticket'::text AS kind,
        COALESCE(u.name, 'Customer') AS sender_name,
        u.email AS sender_email,
        u.phone_number AS sender_phone,
        u.city AS city,
        t.subject,
        t.message,
        t.status,
        t.admin_reply AS reply,
        t.replied_by,
        t.replied_at,
        t.created_at,
        t.user_id
      FROM support_tickets t
      LEFT JOIN users u ON u.id = t.user_id
      ORDER BY t.created_at DESC, t.id DESC
    `,
    q<AdminMessageItem[]>`
      SELECT
        'inquiry'::text AS source,
        i.id,
        i.kind,
        i.sender_name,
        i.sender_email,
        i.sender_phone,
        i.city,
        i.subject,
        i.message,
        i.status,
        i.admin_notes AS reply,
        i.replied_by,
        i.replied_at,
        i.created_at,
        NULL::int AS user_id
      FROM store_inquiries i
      ORDER BY i.created_at DESC, i.id DESC
    `,
  ]);

  const items = [...tickets, ...inquiries].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );
  return { items };
});

export const adminUpdateMessage = createServerFn({ method: "POST" })
  .validator((data: { source: "ticket" | "inquiry"; id: number; status: string; reply?: string }) => {
    if (data.source !== "ticket" && data.source !== "inquiry") throw new Error("Invalid source");
    if (!Number.isInteger(data.id)) throw new Error("Invalid message id");
    if (!(MESSAGE_STATUSES as readonly string[]).includes(data.status)) throw new Error("Invalid message status");
    return {
      source: data.source,
      id: data.id,
      status: data.status,
      reply: data.reply?.trim() || null,
    };
  })
  .handler(async ({ data }) => {
    const actor = await assertAdmin("messages");
    await ensureCareTables();
    const q = db();
    let recipientEmail: string | null = null;
    let subject = "";
    let senderName = "Customer";

    if (data.source === "ticket") {
      const rows = await q`
        UPDATE support_tickets
        SET
          status = ${data.status},
          admin_reply = COALESCE(${data.reply}::text, admin_reply),
          replied_by = CASE WHEN ${data.reply}::text IS NOT NULL THEN ${actor.name} ELSE replied_by END,
          replied_at = CASE WHEN ${data.reply}::text IS NOT NULL THEN NOW() ELSE replied_at END,
          updated_at = NOW()
        WHERE id = ${data.id}
        RETURNING id, user_id, subject
      `;
      const ticket = rows[0];
      if (!ticket) throw new Error("Support ticket not found");
      subject = String(ticket.subject);

      const userRows = await q`SELECT name, email FROM users WHERE id = ${ticket.user_id} LIMIT 1`;
      if (userRows[0]) {
        senderName = String(userRows[0].name || "Customer");
        recipientEmail = String(userRows[0].email || "");
      }

      if (data.reply) {
        await q`
          INSERT INTO notifications (user_id, title, message)
          VALUES (${ticket.user_id}, ${`Support Reply: ${subject}`}, ${data.reply})
        `;
      }
    } else {
      const rows = await q`
        UPDATE store_inquiries
        SET
          status = ${data.status},
          admin_notes = COALESCE(${data.reply}::text, admin_notes),
          replied_by = CASE WHEN ${data.reply}::text IS NOT NULL THEN ${actor.name} ELSE replied_by END,
          replied_at = CASE WHEN ${data.reply}::text IS NOT NULL THEN NOW() ELSE replied_at END
        WHERE id = ${data.id}
        RETURNING id, sender_name, sender_email, subject
      `;
      const inquiry = rows[0];
      if (!inquiry) throw new Error("Inquiry not found");
      senderName = String(inquiry.sender_name || "Customer");
      recipientEmail = inquiry.sender_email ? String(inquiry.sender_email) : null;
      subject = String(inquiry.subject);
    }

    let emailed = false;
    if (data.reply && recipientEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
      const sent = await sendTransactionalEmail({
        to: recipientEmail,
        subject: `Re: ${subject}`,
        html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;border:1px solid #e5e5e5;border-radius:10px;"><h2 style="margin-top:0;color:#0B4A36;">Nadeem Traders Support</h2><p style="font-size:14px;color:#333;">Assalam-o-Alaikum <strong>${escapeHtml(senderName)}</strong>,</p><p style="font-size:14px;color:#333;white-space:pre-line;line-height:1.6;">${escapeHtml(data.reply)}</p><hr style="border:0;border-top:1px solid #eee;margin:20px 0;"/><p style="font-size:12px;color:#666;">Ticket / Inquiry status: <strong>${escapeHtml(data.status)}</strong></p></div>`,
      }).catch(() => ({ ok: false }));
      emailed = sent.ok;
    }

    await logAdminAction(actor, `message.${data.source}.updated`, `#${data.id} -> ${data.status}`);
    return { ok: true, emailed };
  });
