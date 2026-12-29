import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

export function getMailFrom(): string {
  return process.env.MAIL_FROM || "Nadeem Traders <onboarding@resend.dev>";
}

export function isMailerConfigured(): boolean {
  return Boolean(resend);
}

export function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
}): Promise<{ ok: boolean; simulated?: boolean; error?: unknown }> {
  if (!resend) {
    return { ok: false, simulated: true, error: new Error("RESEND_API_KEY is not configured") };
  }
  const result = await resend.emails.send({
    from: getMailFrom(),
    to: params.to,
    ...(params.replyTo ? { replyTo: params.replyTo } : {}),
    subject: params.subject,
    html: params.html,
    ...(params.text ? { text: params.text } : {}),
  });
  if (result.error) {
    return { ok: false, error: result.error };
  }
  return { ok: true };
}
