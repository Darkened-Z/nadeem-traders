import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Mail, MessageCircle, Phone, Search, Send } from "lucide-react";
import { toast } from "sonner";
import { adminListMessages, adminUpdateMessage, type AdminMessageItem } from "../lib/admin-care";
import { useAdminQuery } from "../components/admin-shell";
import { Badge, Button, EmptyState, PageHeader, errorMessage, inputClass } from "../components/admin-ui";

export const Route = createFileRoute("/admin/messages")({
  component: MessagesPage,
});

const STATUS_TABS = ["All", "Open", "In Progress", "Resolved", "Closed"] as const;
const SOURCE_FILTERS = [
  { key: "all", label: "All sources" },
  { key: "ticket", label: "Customer Tickets" },
  { key: "contact", label: "Contact Form" },
  { key: "bulk", label: "Bulk Wholesale" },
  { key: "supplier", label: "Sell With Us" },
] as const;

const KIND_LABELS: Record<string, string> = {
  ticket: "Support Ticket",
  contact: "Contact Form",
  bulk: "Bulk Order Inquiry",
  supplier: "Supplier Application",
};

function waPhone(raw?: string | null): string {
  if (!raw) return "";
  const cleaned = raw.replace(/[^\d]/g, "");
  return cleaned.startsWith("0") ? `92${cleaned.slice(1)}` : cleaned;
}

function MessagesPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useAdminQuery(["messages"], () => adminListMessages());
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [kindFilter, setKindFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [draftReplies, setDraftReplies] = useState<Record<string, string>>({});
  const [draftStatuses, setDraftStatuses] = useState<Record<string, string>>({});
  const [savingKey, setSavingKey] = useState<string | null>(null);

  const items = (data?.items ?? []) as AdminMessageItem[];
  const qLower = search.trim().toLowerCase();

  const statusCounts = STATUS_TABS.reduce<Record<string, number>>((acc, s) => {
    acc[s] = s === "All" ? items.length : items.filter((it) => it.status === s).length;
    return acc;
  }, {});

  const filtered = items.filter((it) => {
    if (statusFilter !== "All" && it.status !== statusFilter) return false;
    if (kindFilter !== "all" && it.kind !== kindFilter) return false;
    if (!qLower) return true;
    return (
      it.subject.toLowerCase().includes(qLower) ||
      it.message.toLowerCase().includes(qLower) ||
      it.sender_name.toLowerCase().includes(qLower) ||
      (it.sender_email ?? "").toLowerCase().includes(qLower) ||
      (it.sender_phone ?? "").toLowerCase().includes(qLower)
    );
  });

  const saveMessage = async (it: AdminMessageItem) => {
    const key = `${it.source}-${it.id}`;
    const reply = draftReplies[key] ?? it.reply ?? "";
    const status = draftStatuses[key] ?? (reply.trim() && it.status === "Open" ? "Resolved" : it.status);
    setSavingKey(key);
    try {
      const res = await adminUpdateMessage({
        data: { source: it.source, id: it.id, status, reply },
      });
      toast.success(res.emailed ? "Updated and emailed reply to customer" : "Message updated");
      await qc.invalidateQueries({ queryKey: ["admin"] });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSavingKey(null);
    }
  };

  if (isLoading) {
    return <Loader2 className="mx-auto mt-20 h-6 w-6 animate-spin text-[#616161]" />;
  }

  return (
    <div className="space-y-4">
      <PageHeader title={`Messages &amp; Inquiries (${filtered.length})`} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((s) => {
            const active = statusFilter === s;
            const c = statusCounts[s] ?? 0;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  active ? "bg-[#1A1A1A] text-white" : "bg-white text-[#4A4A4A] ring-1 ring-black/[0.08]"
                }`}
              >
                <span>{s}</span>
                {s === "Open" && c > 0 ? (
                  <span className="rounded-full bg-[#EA580C] px-1.5 py-0.5 text-[10px] font-bold text-white leading-none">
                    {c}
                  </span>
                ) : c > 0 && s !== "All" ? (
                  <span className={`text-[11px] tabular-nums ${active ? "text-white/75" : "text-[#8A8A8A]"}`}>{c}</span>
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value)}
            className={`${inputClass} w-44`}
          >
            {SOURCE_FILTERS.map((sf) => (
              <option key={sf.key} value={sf.key}>
                {sf.label}
              </option>
            ))}
          </select>
          <div className="relative w-56">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8A8A]" />
            <input
              type="text"
              placeholder="Search sender, subject..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`${inputClass} pl-8`}
            />
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl bg-white ring-1 ring-black/[0.06]">
          <EmptyState
            title="No messages yet"
            body="Customer support tickets, Contact Us messages, Bulk Order inquiries, and Supplier applications appear here."
          />
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((it) => {
            const key = `${it.source}-${it.id}`;
            const currentStatus = draftStatuses[key] ?? it.status;
            const currentReply = draftReplies[key] ?? it.reply ?? "";
            const phone = waPhone(it.sender_phone);
            const busy = savingKey === key;

            return (
              <div
                key={key}
                className="rounded-xl bg-white p-4 shadow-[0_1px_0_0_rgba(26,26,26,0.07)] ring-1 ring-black/[0.06] space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#1A1A1A]">{it.subject}</span>
                      <Badge tone={it.status}>{it.status}</Badge>
                      <Badge tone="draft">{KIND_LABELS[it.kind] ?? it.kind}</Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#616161]">
                      <span className="font-semibold text-[#303030]">{it.sender_name}</span>
                      {it.city && <span>· {it.city}</span>}
                      {it.sender_email && (
                        <a href={`mailto:${it.sender_email}`} className="inline-flex items-center gap-1 text-[#005BD3] hover:underline">
                          <Mail className="h-3 w-3" /> {it.sender_email}
                        </a>
                      )}
                      {it.sender_phone && (
                        <a href={`tel:${it.sender_phone}`} className="inline-flex items-center gap-1 font-mono text-[#005BD3] hover:underline">
                          <Phone className="h-3 w-3" /> {it.sender_phone}
                        </a>
                      )}
                      <span>
                        ·{" "}
                        {new Date(it.created_at).toLocaleString("en-PK", {
                          day: "2-digit",
                          month: "short",
                          hour: "numeric",
                          minute: "2-digit",
                          hour12: true,
                        })}
                      </span>
                    </div>
                  </div>

                  {phone && (
                    <a
                      href={`https://wa.me/${phone}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#25D366]/15 px-3 py-1.5 text-xs font-semibold text-[#075E54] hover:bg-[#25D366]/25"
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                    </a>
                  )}
                </div>

                <p className="whitespace-pre-line rounded-lg bg-[#F7F7F7] p-3 text-xs leading-relaxed text-[#303030]">
                  {it.message}
                </p>

                <div className="grid gap-2 sm:grid-cols-12 sm:items-start">
                  <div className="sm:col-span-3">
                    <select
                      value={currentStatus}
                      onChange={(e) => setDraftStatuses((prev) => ({ ...prev, [key]: e.target.value }))}
                      className={inputClass}
                    >
                      {["Open", "In Progress", "Resolved", "Closed"].map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-7">
                    <textarea
                      rows={2}
                      placeholder={
                        it.sender_email
                          ? "Write reply (emailed & logged in customer portal)..."
                          : "Write internal handling note or follow-up summary..."
                      }
                      value={currentReply}
                      onChange={(e) => setDraftReplies((prev) => ({ ...prev, [key]: e.target.value }))}
                      className={`${inputClass} resize-y`}
                    />
                  </div>
                  <div className="sm:col-span-2 flex justify-end">
                    <Button variant="primary" loading={busy} onClick={() => saveMessage(it)} className="w-full py-2">
                      <Send className="h-3.5 w-3.5" /> Save
                    </Button>
                  </div>
                </div>
                {it.replied_by && (
                  <p className="text-[11px] text-[#8A8A8A]">
                    Last updated by {it.replied_by}
                    {it.replied_at
                      ? ` on ${new Date(it.replied_at).toLocaleDateString("en-PK", { day: "numeric", month: "short" })}`
                      : ""}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
