import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Clock,
  Hash,
  Loader2,
  Megaphone,
  Plus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import {
  portalCreateTask,
  portalGetDashboard,
  portalUpdateTaskStatus,
  type PortalPriority,
  type PortalTaskStatus,
} from "../lib/portal";
import { memberInitials, usePortalQuery } from "../components/portal-shell";

export const Route = createFileRoute("/portal/")({
  component: PortalDashboardPage,
});

const PRIORITY_STYLE: Record<PortalPriority, string> = {
  urgent: "bg-rose-50 text-rose-700 ring-rose-200",
  high: "bg-amber-50 text-amber-700 ring-amber-200",
  medium: "bg-[#FDF8EC] text-[#7A5D18] ring-[#C9A24A]/35",
  low: "bg-slate-100 text-slate-600 ring-slate-200",
};

const NEXT_STATUS: Record<PortalTaskStatus, PortalTaskStatus> = {
  todo: "in_progress",
  in_progress: "done",
  blocked: "in_progress",
  done: "todo",
};

function PortalDashboardPage() {
  const qc = useQueryClient();
  const { data, isLoading, error } = usePortalQuery(
    ["dashboard"],
    () => portalGetDashboard(),
    25_000,
  );
  const [quickTitle, setQuickTitle] = useState("");
  const [adding, setAdding] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const refresh = () => qc.invalidateQueries({ queryKey: ["portal"] });

  const handleQuickAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    setAdding(true);
    try {
      await portalCreateTask({ data: { title: quickTitle.trim(), priority: "medium" } });
      setQuickTitle("");
      toast.success("Added to today's checklist");
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add task");
    } finally {
      setAdding(false);
    }
  };

  const toggleDone = async (id: number, current: PortalTaskStatus) => {
    setUpdatingId(id);
    try {
      const next: PortalTaskStatus = current === "done" ? "todo" : "done";
      await portalUpdateTaskStatus({ data: { id, status: next } });
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update task");
    } finally {
      setUpdatingId(null);
    }
  };

  const cycleStatus = async (id: number, current: PortalTaskStatus) => {
    setUpdatingId(id);
    try {
      await portalUpdateTaskStatus({ data: { id, status: NEXT_STATUS[current] } });
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update status");
    } finally {
      setUpdatingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#0B4A36]" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="ghl-card p-8 text-center">
        <p className="text-sm font-semibold text-slate-900">Could not load workspace dashboard</p>
        <p className="mt-1 text-xs text-slate-500">
          {error instanceof Error ? error.message : "Try refreshing."}
        </p>
      </div>
    );
  }

  const { stats, actor, myTodayTasks, myOverdueTasks, team, reportsToday, recentFeed, channels } =
    data;
  const myPct = stats.myTotal > 0 ? Math.round((stats.myDone / stats.myTotal) * 100) : 0;
  const teamPct = stats.teamTotal > 0 ? Math.round((stats.teamDone / stats.teamTotal) * 100) : 0;
  const reportByUser = new Map(reportsToday.map((r) => [r.user_id, r]));

  return (
    <div className="space-y-6">
      {/* Greeting Banner */}
      <div className="ghl-animate-in flex flex-wrap items-center justify-between gap-4 rounded-xl bg-gradient-to-r from-[#1A1A1A] via-[#262626] to-[#0B4A36] px-6 py-5 text-white shadow-[0_1px_0_0_rgba(26,26,26,0.12)]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#E8D29B]">
            Daily Operations Hub · {data.today} (PKT)
          </p>
          <h2 className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">
            Assalam o Alaikum, {actor.name}
          </h2>
          <p className="mt-1 text-xs text-white/75">
            {stats.myTotal - stats.myDone > 0
              ? `You have ${stats.myTotal - stats.myDone} task(s) left for today.`
              : "All of your scheduled tasks for today are complete!"}
            {!data.myReportSubmitted
              ? " Remember to submit your daily report before wrapping up."
              : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/portal/channels"
            className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3.5 py-2 text-xs font-semibold text-white ring-1 ring-white/15 transition hover:bg-white/20"
          >
            <Hash className="h-3.5 w-3.5" /> Open Channels
            {stats.unreadTotal > 0 && (
              <span className="rounded-full bg-[#C9A24A] px-1.5 py-0.5 text-[10px] font-bold text-[#1A1A1A]">
                {stats.unreadTotal}
              </span>
            )}
          </Link>
          <Link
            to="/portal/reports"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#C9A24A] px-4 py-2 text-xs font-semibold text-[#1A1A1A] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#d8b563]"
          >
            <ClipboardCheck className="h-3.5 w-3.5" />
            {data.myReportSubmitted ? "View Today's Report" : "Submit Daily Report"}
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div
          className="ghl-card ghl-card-interactive ghl-animate-in p-4"
          style={{ animationDelay: "40ms" }}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[#616161]">
            <span>My Tasks Today</span>
            <CheckCircle2 className="h-4 w-4 text-[#0B4A36]" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[#303030]">
            {stats.myDone}{" "}
            <span className="text-sm font-medium text-[#8A8A8A]">/ {stats.myTotal}</span>
          </p>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EBEBEB]">
            <div
              className="h-full rounded-full bg-[#0B4A36] transition-all duration-500"
              style={{ width: `${myPct}%` }}
            />
          </div>
        </div>

        <div
          className="ghl-card ghl-card-interactive ghl-animate-in p-4"
          style={{ animationDelay: "80ms" }}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[#616161]">
            <span>Team Completion</span>
            <Users className="h-4 w-4 text-[#0B4A36]" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[#303030]">
            {teamPct}%{" "}
            <span className="text-sm font-medium text-[#8A8A8A]">
              ({stats.teamDone}/{stats.teamTotal})
            </span>
          </p>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EBEBEB]">
            <div
              className="h-full rounded-full bg-[#C9A24A] transition-all duration-500"
              style={{ width: `${teamPct}%` }}
            />
          </div>
        </div>

        <div
          className="ghl-card ghl-card-interactive ghl-animate-in p-4"
          style={{ animationDelay: "120ms" }}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[#616161]">
            <span>Daily Reports</span>
            <ClipboardCheck className="h-4 w-4 text-[#C9A24A]" />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-[#303030]">
            {stats.reportsSubmitted}{" "}
            <span className="text-sm font-medium text-[#8A8A8A]">/ {stats.teamCount}</span>
          </p>
          <p className="mt-1.5 text-[11px] font-medium text-[#616161]">
            {stats.reportsSubmitted === stats.teamCount
              ? "Everyone reported today"
              : `${stats.teamCount - stats.reportsSubmitted} still pending`}
          </p>
        </div>

        <div
          className="ghl-card ghl-card-interactive ghl-animate-in p-4"
          style={{ animationDelay: "160ms" }}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-[#616161]">
            <span>Active Blockers</span>
            <AlertTriangle
              className={`h-4 w-4 ${stats.blockersCount > 0 ? "text-[#C70A24]" : "text-[#0B4A36]"}`}
            />
          </div>
          <p
            className={`mt-2 text-2xl font-bold tabular-nums ${stats.blockersCount > 0 ? "text-[#C70A24]" : "text-[#303030]"}`}
          >
            {stats.blockersCount}
          </p>
          <p className="mt-1.5 text-[11px] font-medium text-[#616161]">
            {stats.unreadTotal > 0
              ? `${stats.unreadTotal} unread channel msg(s)`
              : "All channels caught up"}
          </p>
        </div>
      </div>

      {/* Main 2-Column Workspace Grid */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: My Today Checklist */}
        <section
          className="ghl-card ghl-animate-in p-5 lg:col-span-7"
          style={{ animationDelay: "180ms" }}
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">My Daily Checklist</h3>
              <p className="text-xs text-slate-500">
                Auto-assigned from your role schedule + manager tasks
              </p>
            </div>
            <Link
              to="/portal/tasks"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B4A36] hover:underline"
            >
              All tasks <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <form onSubmit={handleQuickAdd} className="mt-4 flex gap-2">
            <input
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="Quick-add a task for today…"
              className="flex-1 rounded-lg border border-[#D4D4D4] bg-[#F7F7F7] px-3.5 py-2 text-xs text-[#303030] outline-none transition focus:border-[#303030] focus:bg-white focus:ring-2 focus:ring-[#303030]/15"
            />
            <button
              type="submit"
              disabled={adding || !quickTitle.trim()}
              className="inline-flex items-center gap-1 rounded-lg bg-[#303030] px-3.5 py-2 text-xs font-semibold text-white shadow-[inset_0_-1px_0_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.18)] transition hover:bg-[#1A1A1A] disabled:opacity-40"
            >
              {adding ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}{" "}
              Add
            </button>
          </form>

          <div className="mt-4 space-y-2">
            {myTodayTasks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#D4D4D4] py-10 text-center text-xs text-[#616161]">
                No tasks assigned to you for today yet. Add one above or check{" "}
                <Link to="/portal/tasks" className="font-semibold text-[#0B4A36] underline">
                  Tasks Board
                </Link>
                .
              </div>
            ) : (
              myTodayTasks.map((t) => {
                const done = t.status === "done";
                return (
                  <div
                    key={t.id}
                    className={`group flex items-start gap-3 rounded-xl border p-3 transition-all ${
                      done
                        ? "border-black/[0.05] bg-[#F7F7F7] opacity-75"
                        : t.status === "blocked"
                          ? "border-rose-200 bg-rose-50/40"
                          : "border-black/[0.08] bg-white hover:border-[#0B4A36]/40 hover:shadow-sm"
                    }`}
                  >
                    <button
                      type="button"
                      disabled={updatingId === t.id}
                      onClick={() => toggleDone(t.id, t.status)}
                      className="mt-0.5 shrink-0 text-[#8A8A8A] transition hover:text-[#0B4A36]"
                      aria-label={done ? "Mark incomplete" : "Mark complete"}
                    >
                      {done ? (
                        <CheckCircle2 className="h-5 w-5 text-[#0B4A36]" />
                      ) : (
                        <Circle className="h-5 w-5" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-[13px] font-semibold ${done ? "line-through text-slate-500" : "text-slate-900"}`}
                      >
                        {t.title}
                      </p>
                      {t.description && (
                        <p className="mt-0.5 text-xs text-slate-500">{t.description}</p>
                      )}
                      {t.blocker_note && t.status === "blocked" && (
                        <p className="mt-1 text-xs font-medium text-rose-700">
                          Blocker: {t.blocker_note}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ring-1 ${PRIORITY_STYLE[t.priority]}`}
                        >
                          {t.priority}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          {t.department}
                        </span>
                        {t.due_time && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                            <Clock className="h-3 w-3" /> {t.due_time}
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={updatingId === t.id}
                      onClick={() => cycleStatus(t.id, t.status)}
                      className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold capitalize transition ${
                        t.status === "done"
                          ? "bg-[#CDFEE1] text-[#0C5132]"
                          : t.status === "in_progress"
                            ? "bg-[#FDF8EC] text-[#7A5D18]"
                            : t.status === "blocked"
                              ? "bg-[#FEE8EB] text-[#8E0B21]"
                              : "bg-[#EBEBEB] text-[#4A4A4A] hover:bg-[#E0E0E0]"
                      }`}
                    >
                      {t.status.replace("_", " ")}
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {myOverdueTasks.length > 0 && (
            <div className="mt-6 border-t border-slate-100 pt-4">
              <p className="text-xs font-bold uppercase tracking-wider text-rose-600">
                Carryover / Overdue ({myOverdueTasks.length})
              </p>
              <div className="mt-2 space-y-2">
                {myOverdueTasks.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/40 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900">{t.title}</p>
                      <p className="text-[11px] text-rose-600">From {t.work_date}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleDone(t.id, t.status)}
                      className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
                    >
                      Mark Done
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right: Team Pulse + Announcements Feed */}
        <div className="space-y-5 lg:col-span-5">
          {/* Team Reporting Status */}
          <section className="ghl-card ghl-animate-in p-5" style={{ animationDelay: "220ms" }}>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Team Check-in Pulse</h3>
              <Link
                to="/portal/reports"
                className="text-xs font-semibold text-[#0B4A36] hover:underline"
              >
                Full matrix
              </Link>
            </div>
            <ul className="mt-3.5 divide-y divide-black/[0.06]">
              {team.map((m) => {
                const rep = reportByUser.get(m.id);
                const hasBlocker = Boolean(rep?.blockers?.trim());
                return (
                  <li key={m.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                    <div
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[11px] font-bold text-white"
                      style={{ backgroundColor: m.avatar_color || "#0B4A36" }}
                    >
                      {memberInitials(m.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-[#303030]">{m.name}</p>
                      <p className="truncate text-[11px] text-[#616161]">
                        {m.job_title || m.department || m.role}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        hasBlocker
                          ? "bg-[#FEE8EB] text-[#8E0B21]"
                          : rep?.status === "reviewed"
                            ? "bg-[#CDFEE1] text-[#0C5132]"
                            : rep
                              ? "bg-[#EDF5F1] text-[#0B4A36] ring-1 ring-[#0B4A36]/20"
                              : "bg-[#FFEB78] text-[#4F4700]"
                      }`}
                    >
                      {hasBlocker
                        ? "Blocker"
                        : rep?.status === "reviewed"
                          ? "Reviewed"
                          : rep
                            ? "Reported"
                            : "Pending"}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Latest Announcements & Reports Stream */}
          <section className="ghl-card ghl-animate-in p-5" style={{ animationDelay: "260ms" }}>
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-base font-bold text-[#303030]">
                <Megaphone className="h-4 w-4 text-[#0B4A36]" /> Recent Activity
              </h3>
              <Link
                to="/portal/channels"
                className="text-xs font-semibold text-[#0B4A36] hover:underline"
              >
                {channels.length} channels
              </Link>
            </div>
            <div className="mt-3.5 space-y-3">
              {recentFeed.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#616161]">
                  No announcements or reports posted yet.
                </p>
              ) : (
                recentFeed.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-black/[0.06] bg-[#F7F7F7] p-3"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-[#303030]">{item.author_name}</span>
                      <span className="rounded bg-white px-1.5 py-0.5 font-semibold text-[#0B4A36] ring-1 ring-black/[0.08]">
                        #{item.channel_slug}
                      </span>
                    </div>
                    <p className="mt-1.5 whitespace-pre-line line-clamp-3 text-xs leading-relaxed text-[#4A4A4A]">
                      {item.body}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
