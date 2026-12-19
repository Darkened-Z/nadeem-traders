import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Kanban,
  ListChecks,
  Loader2,
  Plus,
  Repeat,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  portalCreateTask,
  portalDeleteTask,
  portalDeleteTaskTemplate,
  portalListTasks,
  portalSaveTaskTemplate,
  portalUpdateTaskStatus,
  todayPktDate,
  type PortalPriority,
  type PortalTaskStatus,
  type PortalTaskView,
} from "../lib/portal";
import { PORTAL_DEPARTMENTS } from "../lib/portal-tables";
import { usePortalQuery, usePortalSession } from "../components/portal-shell";

export const Route = createFileRoute("/portal/tasks")({
  component: PortalTasksPage,
});

const COLUMNS: Array<{ status: PortalTaskStatus; label: string; accent: string }> = [
  { status: "todo", label: "To Do", accent: "border-t-[#616161]" },
  { status: "in_progress", label: "In Progress", accent: "border-t-[#C9A24A]" },
  { status: "blocked", label: "Blocked", accent: "border-t-[#C70A24]" },
  { status: "done", label: "Completed", accent: "border-t-[#0B4A36]" },
];

const PRIORITY_BADGE: Record<PortalPriority, string> = {
  urgent: "bg-[#FEE8EB] text-[#8E0B21] ring-[#8E0B21]/15",
  high: "bg-[#FFEB78] text-[#4F4700] ring-[#4F4700]/15",
  medium: "bg-[#FDF8EC] text-[#7A5D18] ring-[#C9A24A]/35",
  low: "bg-[#EBEBEB] text-[#4A4A4A] ring-black/10",
};

function PortalTasksPage() {
  const { isLead } = usePortalSession();
  const qc = useQueryClient();

  const [tab, setTab] = useState<"board" | "list" | "templates">("board");
  const [date, setDate] = useState(todayPktDate());
  const [assigneeFilter, setAssigneeFilter] = useState<string>("all");
  const [deptFilter, setDeptFilter] = useState<string>("all");

  const query = usePortalQuery(
    ["tasks", date],
    () => portalListTasks({ data: { date, scope: "day" } }),
    20_000,
  );
  const team = useMemo(() => query.data?.team ?? [], [query.data]);
  const tasks = useMemo(() => query.data?.tasks ?? [], [query.data]);
  const templates = useMemo(() => query.data?.templates ?? [], [query.data]);
  const actorUid = query.data?.actor.uid ?? 0;

  const [showAssign, setShowAssign] = useState(false);
  const [assignForm, setAssignForm] = useState({
    title: "",
    description: "",
    assigneeId: "",
    department: "Operations",
    priority: "medium" as PortalPriority,
    dueTime: "14:00",
  });
  const [savingTask, setSavingTask] = useState(false);

  const [showTemplate, setShowTemplate] = useState(false);
  const [tplForm, setTplForm] = useState({
    title: "",
    description: "",
    department: "Operations",
    assignedRole: "staff",
    assignedUserId: "",
    priority: "high" as PortalPriority,
    dueTime: "14:00",
  });
  const [savingTpl, setSavingTpl] = useState(false);

  const [blockerTarget, setBlockerTarget] = useState<PortalTaskView | null>(null);
  const [blockerNote, setBlockerNote] = useState("");

  const refresh = () => qc.invalidateQueries({ queryKey: ["portal"] });

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (assigneeFilter === "mine" && t.assignee_id !== actorUid) return false;
      if (
        assigneeFilter !== "all" &&
        assigneeFilter !== "mine" &&
        String(t.assignee_id) !== assigneeFilter
      )
        return false;
      if (deptFilter !== "all" && t.department !== deptFilter) return false;
      return true;
    });
  }, [tasks, assigneeFilter, deptFilter, actorUid]);

  const setStatus = async (task: PortalTaskView, status: PortalTaskStatus) => {
    if (status === "blocked") {
      setBlockerTarget(task);
      setBlockerNote(task.blocker_note ?? "");
      return;
    }
    try {
      await portalUpdateTaskStatus({ data: { id: task.id, status } });
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update task");
    }
  };

  const confirmBlocker = async (e: FormEvent) => {
    e.preventDefault();
    if (!blockerTarget) return;
    try {
      await portalUpdateTaskStatus({
        data: {
          id: blockerTarget.id,
          status: "blocked",
          blockerNote: blockerNote.trim() || "Needs attention",
        },
      });
      toast.info("Blocker flagged for team leads");
      setBlockerTarget(null);
      setBlockerNote("");
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to flag blocker");
    }
  };

  const handleAssign = async (e: FormEvent) => {
    e.preventDefault();
    if (!assignForm.title.trim()) return;
    setSavingTask(true);
    try {
      await portalCreateTask({
        data: {
          title: assignForm.title.trim(),
          description: assignForm.description.trim() || undefined,
          assigneeId: assignForm.assigneeId ? Number(assignForm.assigneeId) : actorUid,
          department: assignForm.department,
          priority: assignForm.priority,
          workDate: date,
          dueTime: assignForm.dueTime || undefined,
        },
      });
      toast.success("Task assigned");
      setAssignForm({
        title: "",
        description: "",
        assigneeId: "",
        department: "Operations",
        priority: "medium",
        dueTime: "14:00",
      });
      setShowAssign(false);
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not assign task");
    } finally {
      setSavingTask(false);
    }
  };

  const handleDeleteTask = async (id: number) => {
    if (!confirm("Delete this task?")) return;
    try {
      await portalDeleteTask({ data: { id } });
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const handleSaveTemplate = async (e: FormEvent) => {
    e.preventDefault();
    if (!tplForm.title.trim()) return;
    setSavingTpl(true);
    try {
      await portalSaveTaskTemplate({
        data: {
          title: tplForm.title.trim(),
          description: tplForm.description.trim() || undefined,
          department: tplForm.department,
          assignedRole: tplForm.assignedUserId ? null : tplForm.assignedRole || null,
          assignedUserId: tplForm.assignedUserId ? Number(tplForm.assignedUserId) : null,
          priority: tplForm.priority,
          dueTime: tplForm.dueTime || null,
          active: true,
        },
      });
      toast.success("Recurring daily task saved & spawned for today");
      setTplForm({
        title: "",
        description: "",
        department: "Operations",
        assignedRole: "staff",
        assignedUserId: "",
        priority: "high",
        dueTime: "14:00",
      });
      setShowTemplate(false);
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save template");
    } finally {
      setSavingTpl(false);
    }
  };

  const toggleTemplateActive = async (tpl: (typeof templates)[number]) => {
    try {
      await portalSaveTaskTemplate({
        data: {
          id: tpl.id,
          title: tpl.title,
          description: tpl.description ?? undefined,
          department: tpl.department,
          assignedRole: tpl.assigned_role,
          assignedUserId: tpl.assigned_user_id,
          priority: tpl.priority,
          dueTime: tpl.due_time,
          active: !tpl.active,
        },
      });
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    }
  };

  const deleteTemplate = async (id: number) => {
    if (!confirm("Remove this recurring daily schedule?")) return;
    try {
      await portalDeleteTaskTemplate({ data: { id } });
      await refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Delete failed");
    }
  };

  if (query.isLoading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#0B4A36]" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="ghl-card ghl-animate-in flex flex-wrap items-center justify-between gap-3 p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl bg-slate-100 p-1">
            {[
              { id: "board" as const, label: "Kanban Board", icon: Kanban },
              { id: "list" as const, label: "List View", icon: ListChecks },
              {
                id: "templates" as const,
                label: `Daily Auto-Tasks (${templates.length})`,
                icon: Repeat,
              },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  tab === t.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <t.icon className="h-3.5 w-3.5" /> {t.label}
              </button>
            ))}
          </div>

          {tab !== "templates" && (
            <>
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-slate-700 outline-none"
                />
              </div>

              <select
                value={assigneeFilter}
                onChange={(e) => setAssigneeFilter(e.target.value)}
                className="rounded-lg border border-[#D4D4D4] bg-white px-2.5 py-1.5 text-xs font-medium text-[#303030] outline-none focus:border-[#303030]"
              >
                <option value="all">All team members</option>
                <option value="mine">Assigned to me</option>
                {team.map((m) => (
                  <option key={m.id} value={String(m.id)}>
                    {m.name}
                  </option>
                ))}
              </select>

              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="rounded-lg border border-[#D4D4D4] bg-white px-2.5 py-1.5 text-xs font-medium text-[#303030] outline-none focus:border-[#303030]"
              >
                <option value="all">All departments</option>
                {PORTAL_DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          {tab === "templates" && isLead ? (
            <button
              type="button"
              onClick={() => setShowTemplate(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#303030] px-3.5 py-2 text-xs font-semibold text-white shadow-[inset_0_-1px_0_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.18)] transition hover:bg-[#1A1A1A]"
            >
              <Plus className="h-3.5 w-3.5" /> Add Daily Schedule
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowAssign(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#303030] px-3.5 py-2 text-xs font-semibold text-white shadow-[inset_0_-1px_0_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.18)] transition hover:bg-[#1A1A1A]"
            >
              <Plus className="h-3.5 w-3.5" /> {isLead ? "Assign Work" : "Add Task"}
            </button>
          )}
        </div>
      </div>

      {/* Kanban View */}
      {tab === "board" && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {COLUMNS.map((col, colIdx) => {
            const items = filteredTasks.filter((t) => t.status === col.status);
            return (
              <div
                key={col.status}
                className={`ghl-card ghl-animate-in border-t-4 ${col.accent} flex flex-col p-3.5`}
                style={{ animationDelay: `${colIdx * 45}ms` }}
              >
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    {col.label}
                  </h3>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold tabular-nums text-slate-600">
                    {items.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {items.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-[11px] text-slate-400">
                      Empty
                    </p>
                  ) : (
                    items.map((t) => {
                      const canEdit = isLead || t.assignee_id === actorUid;
                      return (
                        <div
                          key={t.id}
                          className="rounded-xl border border-black/[0.08] bg-white p-3 shadow-xs transition-all hover:border-[#0B4A36]/40 hover:shadow-md"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase ring-1 ${PRIORITY_BADGE[t.priority]}`}
                            >
                              {t.priority}
                            </span>
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => handleDeleteTask(t.id)}
                                className="text-slate-300 transition hover:text-rose-600"
                                title="Delete task"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                          <p className="mt-2 text-[13px] font-semibold leading-snug text-slate-900">
                            {t.title}
                          </p>
                          {t.description && (
                            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                              {t.description}
                            </p>
                          )}
                          {t.blocker_note && t.status === "blocked" && (
                            <div className="mt-2 flex items-start gap-1 rounded-lg bg-rose-50 px-2 py-1.5 text-[11px] font-medium text-rose-700">
                              <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" /> {t.blocker_note}
                            </div>
                          )}
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px]">
                            <span className="font-semibold text-slate-700">{t.assignee_name}</span>
                            {t.due_time && (
                              <span className="inline-flex items-center gap-1 text-slate-400">
                                <Clock className="h-3 w-3" /> {t.due_time}
                              </span>
                            )}
                          </div>
                          {canEdit && (
                            <div className="mt-2.5 flex flex-wrap gap-1">
                              {COLUMNS.filter((c) => c.status !== t.status).map((nextCol) => (
                                <button
                                  key={nextCol.status}
                                  type="button"
                                  onClick={() => setStatus(t, nextCol.status)}
                                  className="rounded-md bg-[#EBEBEB] px-2 py-1 text-[10px] font-semibold text-[#4A4A4A] transition hover:bg-[#303030] hover:text-white"
                                >
                                  → {nextCol.label}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* List View */}
      {tab === "list" && (
        <div className="ghl-card overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-500">
              <tr>
                <th className="px-4 py-3">Task</th>
                <th className="px-3 py-3">Assignee</th>
                <th className="px-3 py-3">Department</th>
                <th className="px-3 py-3">Due</th>
                <th className="px-3 py-3">Priority</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTasks.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{t.title}</p>
                    {t.blocker_note && t.status === "blocked" && (
                      <p className="mt-0.5 text-[11px] font-medium text-rose-600">
                        Blocker: {t.blocker_note}
                      </p>
                    )}
                  </td>
                  <td className="px-3 py-3 font-medium text-slate-700">{t.assignee_name}</td>
                  <td className="px-3 py-3 text-slate-500">{t.department}</td>
                  <td className="px-3 py-3 tabular-nums text-slate-500">{t.due_time || "—"}</td>
                  <td className="px-3 py-3">
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ring-1 ${PRIORITY_BADGE[t.priority]}`}
                    >
                      {t.priority}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <select
                      disabled={!isLead && t.assignee_id !== actorUid}
                      value={t.status}
                      onChange={(e) => setStatus(t, e.target.value as PortalTaskStatus)}
                      className="rounded-lg border border-[#D4D4D4] bg-white px-2.5 py-1 text-xs font-semibold text-[#303030] outline-none focus:border-[#303030]"
                    >
                      <option value="todo">To Do</option>
                      <option value="in_progress">In Progress</option>
                      <option value="blocked">Blocked</option>
                      <option value="done">Completed</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Recurring Daily Templates */}
      {tab === "templates" && (
        <div className="ghl-card p-5">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900">Recurring Daily Role Schedules</h3>
            <p className="text-xs text-slate-500">
              Active schedules automatically spawn fresh tasks every morning (PKT) for matching
              roles or specific teammates.
            </p>
          </div>
          <div className="space-y-2.5">
            {templates.map((tpl) => {
              const targetMember =
                tpl.assigned_user_id != null
                  ? team.find((m) => m.id === tpl.assigned_user_id)
                  : null;
              return (
                <div
                  key={tpl.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 ${
                    tpl.active
                      ? "border-slate-200 bg-white"
                      : "border-slate-100 bg-slate-50 opacity-65"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[13px] font-bold text-slate-900">{tpl.title}</p>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase ring-1 ${PRIORITY_BADGE[tpl.priority]}`}
                      >
                        {tpl.priority}
                      </span>
                      <span className="rounded-md bg-[#EDF5F1] px-2 py-0.5 text-[10px] font-semibold text-[#0B4A36]">
                        {targetMember
                          ? targetMember.name
                          : tpl.assigned_role
                            ? `All ${tpl.assigned_role}s`
                            : "Whole Team"}
                      </span>
                    </div>
                    {tpl.description && (
                      <p className="mt-1 text-xs text-slate-500">{tpl.description}</p>
                    )}
                    <p className="mt-1 text-[11px] text-slate-400">
                      {tpl.department} {tpl.due_time ? `· Target time ${tpl.due_time} PKT` : ""}
                    </p>
                  </div>
                  {isLead && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleTemplateActive(tpl)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                          tpl.active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> {tpl.active ? "Active" : "Paused"}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTemplate(tpl.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Assign Task Modal */}
      {showAssign && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4 backdrop-blur-[2px]">
          <form
            onSubmit={handleAssign}
            className="ghl-pop-in w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Assign Daily Task ({date})</h3>
              <button
                type="button"
                onClick={() => setShowAssign(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Task Title *
              </label>
              <input
                required
                value={assignForm.title}
                onChange={(e) => setAssignForm({ ...assignForm, title: e.target.value })}
                placeholder="e.g. Call PostEx hub about pending Karachi parcels"
                className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2 text-xs outline-none focus:border-[#303030]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Details / Checklist
              </label>
              <textarea
                rows={2}
                value={assignForm.description}
                onChange={(e) => setAssignForm({ ...assignForm, description: e.target.value })}
                className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2 text-xs outline-none focus:border-[#303030]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              {isLead && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Assign To
                  </label>
                  <select
                    value={assignForm.assigneeId}
                    onChange={(e) => setAssignForm({ ...assignForm, assigneeId: e.target.value })}
                    className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2 text-xs outline-none focus:border-[#303030]"
                  >
                    <option value="">Myself</option>
                    {team.map((m) => (
                      <option key={m.id} value={String(m.id)}>
                        {m.name} ({m.role})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Department
                </label>
                <select
                  value={assignForm.department}
                  onChange={(e) => setAssignForm({ ...assignForm, department: e.target.value })}
                  className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2 text-xs outline-none focus:border-[#303030]"
                >
                  {PORTAL_DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Priority</label>
                <select
                  value={assignForm.priority}
                  onChange={(e) =>
                    setAssignForm({ ...assignForm, priority: e.target.value as PortalPriority })
                  }
                  className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2 text-xs outline-none focus:border-[#303030]"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Due Time (PKT)
                </label>
                <input
                  type="time"
                  value={assignForm.dueTime}
                  onChange={(e) => setAssignForm({ ...assignForm, dueTime: e.target.value })}
                  className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2 text-xs outline-none focus:border-[#303030]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAssign(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingTask}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#303030] px-4 py-2 text-xs font-semibold text-white shadow-[inset_0_-1px_0_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.18)] hover:bg-[#1A1A1A]"
              >
                {savingTask && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Save Task
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Recurring Template Modal */}
      {showTemplate && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4 backdrop-blur-[2px]">
          <form
            onSubmit={handleSaveTemplate}
            className="ghl-pop-in w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">New Daily Recurring Schedule</h3>
              <button
                type="button"
                onClick={() => setShowTemplate(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Daily Task Title *
              </label>
              <input
                required
                value={tplForm.title}
                onChange={(e) => setTplForm({ ...tplForm, title: e.target.value })}
                placeholder="e.g. Verify all PostEx tracking numbers sent by 5 PM"
                className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2 text-xs outline-none focus:border-[#303030]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Instructions
              </label>
              <textarea
                rows={2}
                value={tplForm.description}
                onChange={(e) => setTplForm({ ...tplForm, description: e.target.value })}
                className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2 text-xs outline-none focus:border-[#303030]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Assign By Role
                </label>
                <select
                  value={tplForm.assignedRole}
                  disabled={Boolean(tplForm.assignedUserId)}
                  onChange={(e) => setTplForm({ ...tplForm, assignedRole: e.target.value })}
                  className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2 text-xs outline-none focus:border-[#303030] disabled:opacity-50"
                >
                  <option value="staff">Staff</option>
                  <option value="manager">Manager</option>
                  <option value="owner">Owner</option>
                  <option value="">Whole Team</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Or Specific Member
                </label>
                <select
                  value={tplForm.assignedUserId}
                  onChange={(e) => setTplForm({ ...tplForm, assignedUserId: e.target.value })}
                  className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2 text-xs outline-none focus:border-[#303030]"
                >
                  <option value="">Use role above</option>
                  {team.map((m) => (
                    <option key={m.id} value={String(m.id)}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Department
                </label>
                <select
                  value={tplForm.department}
                  onChange={(e) => setTplForm({ ...tplForm, department: e.target.value })}
                  className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2 text-xs outline-none focus:border-[#303030]"
                >
                  {PORTAL_DEPARTMENTS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Daily Due Time
                </label>
                <input
                  type="time"
                  value={tplForm.dueTime}
                  onChange={(e) => setTplForm({ ...tplForm, dueTime: e.target.value })}
                  className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2 text-xs outline-none focus:border-[#303030]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowTemplate(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingTpl}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#303030] px-4 py-2 text-xs font-semibold text-white shadow-[inset_0_-1px_0_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.18)] hover:bg-[#1A1A1A]"
              >
                {savingTpl && <Loader2 className="h-3.5 w-3.5 animate-spin" />} Save Daily Schedule
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Blocker Note Modal */}
      {blockerTarget && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4 backdrop-blur-[2px]">
          <form
            onSubmit={confirmBlocker}
            className="ghl-pop-in w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <h3 className="text-base font-bold text-rose-700">
              Flag Blocker: {blockerTarget.title}
            </h3>
            <textarea
              required
              rows={3}
              value={blockerNote}
              onChange={(e) => setBlockerNote(e.target.value)}
              placeholder="Explain what is blocking this task (stock shortage, courier pickup delay, owner approval needed…)"
              className="w-full rounded-xl border border-rose-200 px-3 py-2 text-xs outline-none focus:border-rose-500"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBlockerTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                Mark Blocked
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
