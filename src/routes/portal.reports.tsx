import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Send,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import {
  portalGetReports,
  portalReviewDailyReport,
  portalSubmitDailyReport,
  todayPktDate,
} from "../lib/portal";
import { memberInitials, usePortalQuery, usePortalSession } from "../components/portal-shell";

export const Route = createFileRoute("/portal/reports")({
  component: PortalReportsPage,
});

function PortalReportsPage() {
  const { isLead } = usePortalSession();
  const qc = useQueryClient();
  const [date, setDate] = useState(todayPktDate());
  const query = usePortalQuery(
    ["reports", date],
    () => portalGetReports({ data: { date } }),
    25_000,
  );

  const [completed, setCompleted] = useState("");
  const [inProgress, setInProgress] = useState("");
  const [blockers, setBlockers] = useState("");
  const [metricsNote, setMetricsNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [reviewNotes, setReviewNotes] = useState<Record<number, string>>({});
  const [reviewingId, setReviewingId] = useState<number | null>(null);

  useEffect(() => {
    const mine = query.data?.myReport;
    if (mine) {
      setCompleted(mine.completed_summary);
      setInProgress(mine.in_progress_summary ?? "");
      setBlockers(mine.blockers ?? "");
      setMetricsNote(mine.metrics_note ?? "");
    } else if (query.data) {
      const doneLines = query.data.myTasksForDate
        .filter((t) => t.status === "done")
        .map((t) => `• ${t.title}`)
        .join("\n");
      const openLines = query.data.myTasksForDate
        .filter((t) => t.status !== "done")
        .map((t) => `• ${t.title}`)
        .join("\n");
      setCompleted(doneLines);
      setInProgress(openLines);
      setBlockers("");
      setMetricsNote("");
    }
  }, [query.data?.workDate, query.data?.myReport?.id, query.data]);

  const submitReport = async (e: FormEvent) => {
    e.preventDefault();
    if (!completed.trim()) return toast.error("Summarize what you completed today");
    setSubmitting(true);
    try {
      await portalSubmitDailyReport({
        data: {
          workDate: date,
          completedSummary: completed.trim(),
          inProgressSummary: inProgress.trim() || undefined,
          blockers: blockers.trim() || undefined,
          metricsNote: metricsNote.trim() || undefined,
        },
      });
      toast.success("Daily report submitted & posted to #daily-reports!");
      await qc.invalidateQueries({ queryKey: ["portal"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not submit report");
    } finally {
      setSubmitting(false);
    }
  };

  const reviewReport = async (id: number) => {
    setReviewingId(id);
    try {
      await portalReviewDailyReport({ data: { id, reviewerNote: reviewNotes[id] ?? "" } });
      toast.success("Report marked as reviewed");
      await qc.invalidateQueries({ queryKey: ["portal"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Review failed");
    } finally {
      setReviewingId(null);
    }
  };

  if (query.isLoading || !query.data) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#0B4A36]" />
      </div>
    );
  }

  const { reports, myReport, myTasksForDate, last7Dates, matrix } = query.data;
  const doneCount = myTasksForDate.filter((t) => t.status === "done").length;

  return (
    <div className="space-y-6">
      {/* 7-Day Accountability Matrix */}
      <section className="ghl-card ghl-animate-in p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">7-Day Daily Reporting Matrix</h2>
            <p className="text-xs text-slate-500">
              Instant view of who submitted end-of-day reports, who flagged blockers, and who missed
              reporting.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs">
            <Calendar className="h-3.5 w-3.5 text-slate-500" />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="bg-transparent font-semibold text-slate-800 outline-none"
            />
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
              <tr>
                <th className="py-2 pr-4">Team Member</th>
                {last7Dates.map((d) => (
                  <th key={d} className="px-2 py-2 text-center">
                    <button
                      type="button"
                      onClick={() => setDate(d)}
                      className={`rounded-md px-2 py-0.5 tabular-nums ${
                        d === date ? "bg-[#1A1A1A] font-bold text-white" : "hover:bg-[#EBEBEB]"
                      }`}
                    >
                      {d.slice(5)}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {matrix.map((row) => (
                <tr key={row.member.id}>
                  <td className="py-2.5 pr-4">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[10px] font-bold text-white"
                        style={{ backgroundColor: row.member.avatar_color || "#0B4A36" }}
                      >
                        {memberInitials(row.member.name)}
                      </span>
                      <div>
                        <p className="font-semibold text-slate-900">{row.member.name}</p>
                        <p className="text-[10px] text-slate-400">
                          {row.member.job_title || row.member.role}
                        </p>
                      </div>
                    </div>
                  </td>
                  {row.days.map((cell) => (
                    <td key={cell.date} className="px-2 py-2.5 text-center">
                      <span
                        title={`${cell.date}: ${cell.state}`}
                        className={`inline-block h-3.5 w-3.5 rounded-full ${
                          cell.state === "reviewed"
                            ? "bg-[#0B4A36]"
                            : cell.state === "submitted"
                              ? "bg-[#C9A24A]"
                              : cell.state === "blocker"
                                ? "bg-[#C70A24]"
                                : "bg-[#D4D4D4]"
                        }`}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex flex-wrap gap-4 text-[11px] text-[#616161]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0B4A36]" /> Reviewed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#C9A24A]" /> Submitted
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#C70A24]" /> Blocker Flagged
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#D4D4D4]" /> Missing
          </span>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Submit My Daily Report */}
        <section
          className="ghl-card ghl-animate-in p-5 lg:col-span-5"
          style={{ animationDelay: "60ms" }}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-1.5 text-base font-bold text-slate-900">
                <ClipboardCheck className="h-4 w-4 text-[#0B4A36]" />
                {myReport ? "Update Your Daily Report" : "Submit Your Daily Report"}
              </h3>
              <p className="text-xs text-slate-500">
                Date: <strong>{date}</strong> · Auto-linked tasks: {doneCount}/
                {myTasksForDate.length} done
              </p>
            </div>
            {myReport && (
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                {myReport.status === "reviewed" ? "Reviewed ✓" : "Submitted"}
              </span>
            )}
          </div>

          <form onSubmit={submitReport} className="mt-4 space-y-3.5">
            <div>
              <label className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>1. Completed Today *</span>
                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#0B4A36]">
                  <Sparkles className="h-3 w-3" /> Auto-pulled from checklist
                </span>
              </label>
              <textarea
                required
                rows={4}
                value={completed}
                onChange={(e) => setCompleted(e.target.value)}
                placeholder="List parcels packed, rates updated, customers assisted, or tasks finished…"
                className="w-full rounded-lg border border-[#D4D4D4] bg-[#F7F7F7] px-3.5 py-2.5 text-xs text-[#303030] outline-none focus:border-[#303030] focus:bg-white focus:ring-2 focus:ring-[#303030]/15"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                2. In Progress / Tomorrow&apos;s Plan
              </label>
              <textarea
                rows={2}
                value={inProgress}
                onChange={(e) => setInProgress(e.target.value)}
                placeholder="Carryover items or priorities for next shift…"
                className="w-full rounded-lg border border-[#D4D4D4] bg-[#F7F7F7] px-3.5 py-2.5 text-xs text-[#303030] outline-none focus:border-[#303030] focus:bg-white focus:ring-2 focus:ring-[#303030]/15"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-rose-700">
                3. Blockers / Needs Owner Approval (optional)
              </label>
              <textarea
                rows={2}
                value={blockers}
                onChange={(e) => setBlockers(e.target.value)}
                placeholder="Stock shortage, courier issue, pricing question…"
                className="w-full rounded-xl border border-rose-200 bg-rose-50/30 px-3.5 py-2.5 text-xs text-slate-900 outline-none focus:border-rose-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                4. Shift Numbers (optional)
              </label>
              <input
                value={metricsNote}
                onChange={(e) => setMetricsNote(e.target.value)}
                placeholder="e.g. 14 parcels dispatched, 28 WhatsApp inquiries replied, 6 rates updated"
                className="w-full rounded-lg border border-[#D4D4D4] bg-[#F7F7F7] px-3.5 py-2 text-xs text-[#303030] outline-none focus:border-[#303030] focus:bg-white"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#303030] px-4 py-2.5 text-xs font-semibold text-white shadow-[inset_0_-1px_0_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.18)] transition hover:bg-[#1A1A1A] disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              {myReport
                ? "Update Report & Post to #daily-reports"
                : "Submit Report & Post to #daily-reports"}
            </button>
          </form>
        </section>

        {/* Right: Team Reports Feed for Selected Date */}
        <section
          className="ghl-card ghl-animate-in p-5 lg:col-span-7"
          style={{ animationDelay: "120ms" }}
        >
          <h3 className="text-base font-bold text-slate-900">
            Team Reports for {date} ({reports.length})
          </h3>
          <div className="mt-4 space-y-4">
            {reports.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 py-12 text-center text-xs text-slate-500">
                No reports submitted yet for {date}.
              </div>
            ) : (
              reports.map((rep) => (
                <article
                  key={rep.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-slate-900 text-[11px] font-bold text-white">
                        {memberInitials(rep.user_name)}
                      </span>
                      <div>
                        <p className="text-xs font-bold text-slate-900">{rep.user_name}</p>
                        <p className="text-[11px] text-slate-500">
                          {rep.department || rep.user_role} · Tasks: {rep.tasks_completed_count}/
                          {rep.tasks_total_count}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        rep.status === "reviewed"
                          ? "bg-[#CDFEE1] text-[#0C5132]"
                          : "bg-[#FDF8EC] text-[#7A5D18] ring-1 ring-[#C9A24A]/35"
                      }`}
                    >
                      {rep.status === "reviewed"
                        ? `Reviewed by ${rep.reviewer_name}`
                        : "Awaiting Review"}
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div>
                      <p className="font-bold text-slate-700">Completed:</p>
                      <p className="mt-0.5 whitespace-pre-line text-slate-600">
                        {rep.completed_summary}
                      </p>
                    </div>
                    {rep.in_progress_summary && (
                      <div>
                        <p className="font-bold text-slate-700">Next / In Progress:</p>
                        <p className="mt-0.5 whitespace-pre-line text-slate-600">
                          {rep.in_progress_summary}
                        </p>
                      </div>
                    )}
                    {rep.blockers && (
                      <div className="rounded-lg border border-rose-200 bg-rose-50/70 p-2.5 text-rose-800">
                        <p className="flex items-center gap-1 font-bold">
                          <AlertTriangle className="h-3.5 w-3.5" /> Blocker:
                        </p>
                        <p className="mt-0.5 whitespace-pre-line">{rep.blockers}</p>
                      </div>
                    )}
                    {rep.metrics_note && (
                      <p className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-700">
                        <strong>Shift metrics:</strong> {rep.metrics_note}
                      </p>
                    )}
                    {rep.reviewer_note && (
                      <p className="rounded-lg bg-emerald-50/70 px-2.5 py-1.5 text-[11px] text-emerald-800">
                        <strong>Manager note ({rep.reviewer_name}):</strong> {rep.reviewer_note}
                      </p>
                    )}
                  </div>

                  {isLead && rep.status !== "reviewed" && (
                    <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                      <input
                        value={reviewNotes[rep.id] ?? ""}
                        onChange={(e) =>
                          setReviewNotes((prev) => ({ ...prev, [rep.id]: e.target.value }))
                        }
                        placeholder="Optional manager feedback or approval note…"
                        className="flex-1 rounded-lg border border-[#D4D4D4] px-3 py-1.5 text-xs outline-none focus:border-[#303030]"
                      />
                      <button
                        type="button"
                        disabled={reviewingId === rep.id}
                        onClick={() => reviewReport(rep.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        {reviewingId === rep.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        Mark Reviewed
                      </button>
                    </div>
                  )}
                </article>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
