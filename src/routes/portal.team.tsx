import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Edit3, Loader2, MessageSquare, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";
import { portalListTeam, portalOpenDm, portalUpdateMemberProfile } from "../lib/portal";
import { PORTAL_DEPARTMENTS } from "../lib/portal-tables";
import { roleLabel } from "../lib/admin-roles";
import { memberInitials, usePortalQuery, usePortalSession } from "../components/portal-shell";

export const Route = createFileRoute("/portal/team")({
  component: PortalTeamPage,
});

function PortalTeamPage() {
  const { isLead } = usePortalSession();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const query = usePortalQuery(["team"], () => portalListTeam(), 30_000);

  const [editing, setEditing] = useState<{
    id: number;
    name: string;
    jobTitle: string;
    department: string;
    statusText: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  const startDm = async (targetUserId: number) => {
    try {
      const dm = await portalOpenDm({ data: { targetUserId } });
      await qc.invalidateQueries({ queryKey: ["portal", "channels"] });
      navigate({ to: "/portal/channels", search: { channel: dm.slug } });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not start DM");
    }
  };

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await portalUpdateMemberProfile({
        data: {
          id: editing.id,
          jobTitle: editing.jobTitle,
          department: editing.department,
          statusText: editing.statusText,
        },
      });
      toast.success(`Updated ${editing.name}'s role profile`);
      setEditing(null);
      await qc.invalidateQueries({ queryKey: ["portal"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update profile");
    } finally {
      setSaving(false);
    }
  };

  if (query.isLoading || !query.data) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#0B4A36]" />
      </div>
    );
  }

  const { members, actor, today } = query.data;

  return (
    <div className="space-y-5">
      <div className="ghl-card ghl-animate-in flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Team Roles &amp; Daily Workload ({today})
          </h2>
          <p className="text-xs text-slate-500">
            Assign job titles and departments so recurring daily schedules and channels match each
            member&apos;s responsibilities.
          </p>
        </div>
        {isLead && (
          <Link
            to="/admin/team"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#303030] px-3.5 py-2 text-xs font-semibold text-white shadow-[inset_0_-1px_0_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.18)] transition hover:bg-[#1A1A1A]"
          >
            <ShieldCheck className="h-3.5 w-3.5" /> Add / Manage Logins
          </Link>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {members.map((m, idx) => {
          const pct = m.tasksTotal > 0 ? Math.round((m.tasksDone / m.tasksTotal) * 100) : 0;
          const canEdit = m.id !== 0 && (isLead || m.id === actor.uid);
          return (
            <div
              key={m.id}
              className="ghl-card ghl-card-interactive ghl-animate-in flex flex-col p-5"
              style={{ animationDelay: `${idx * 45}ms` }}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-sm font-bold text-white shadow-sm"
                    style={{ backgroundColor: m.avatar_color || "#0B4A36" }}
                  >
                    {memberInitials(m.name)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold text-[#303030]">{m.name}</h3>
                    <p className="truncate text-xs font-medium text-[#0B4A36]">
                      {m.job_title || roleLabel(m.role)}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                  {roleLabel(m.role)}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                <span className="rounded-md bg-[#EDF5F1] px-2 py-0.5 font-semibold text-[#0B4A36]">
                  {m.department || "Operations"}
                </span>
                {m.status_text && (
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">
                    {m.status_text}
                  </span>
                )}
              </div>

              <div className="mt-4 space-y-2 border-t border-slate-100 pt-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Today&apos;s Tasks</span>
                  <span className="font-bold tabular-nums text-slate-900">
                    {m.tasksDone}/{m.tasksTotal} ({pct}%)
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-[#0B4A36] transition-all duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-slate-500">Daily Report</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      m.hasBlockerReport
                        ? "bg-[#FEE8EB] text-[#8E0B21]"
                        : m.reportStatus === "reviewed"
                          ? "bg-[#CDFEE1] text-[#0C5132]"
                          : m.reportStatus === "submitted"
                            ? "bg-[#FDF8EC] text-[#7A5D18]"
                            : "bg-[#FFEB78] text-[#4F4700]"
                    }`}
                  >
                    {m.hasBlockerReport
                      ? "Blocker Flagged"
                      : m.reportStatus === "reviewed"
                        ? "Reviewed ✓"
                        : m.reportStatus === "submitted"
                          ? "Submitted"
                          : "Pending"}
                  </span>
                </div>
              </div>

              <div className="mt-auto flex items-center gap-2 pt-4">
                {m.id !== actor.uid && (
                  <button
                    type="button"
                    onClick={() => startDm(m.id)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#EBEBEB] px-3 py-2 text-xs font-semibold text-[#303030] transition hover:bg-[#303030] hover:text-white"
                  >
                    <MessageSquare className="h-3.5 w-3.5" /> Message
                  </button>
                )}
                {canEdit && (
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        id: m.id,
                        name: m.name,
                        jobTitle: m.job_title ?? "",
                        department: m.department ?? "Operations",
                        statusText: m.status_text ?? "",
                      })
                    }
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit Role
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4 backdrop-blur-[2px]">
          <form
            onSubmit={saveProfile}
            className="ghl-pop-in w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Edit Role — {editing.name}</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {isLead && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Job Title
                  </label>
                  <input
                    value={editing.jobTitle}
                    onChange={(e) => setEditing({ ...editing, jobTitle: e.target.value })}
                    placeholder="e.g. Dispatch Lead, Daily Rates Officer, Customer Care"
                    className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2 text-xs outline-none focus:border-[#303030]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Department
                  </label>
                  <select
                    value={editing.department}
                    onChange={(e) => setEditing({ ...editing, department: e.target.value })}
                    className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2 text-xs outline-none focus:border-[#303030]"
                  >
                    {PORTAL_DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Current Shift Status
              </label>
              <input
                value={editing.statusText}
                onChange={(e) => setEditing({ ...editing, statusText: e.target.value })}
                placeholder="e.g. Packing morning PostEx batch, At Gala Mandi"
                className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2 text-xs outline-none focus:border-[#303030]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#303030] px-4 py-2 text-xs font-semibold text-white shadow-[inset_0_-1px_0_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.18)] hover:bg-[#1A1A1A]"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
