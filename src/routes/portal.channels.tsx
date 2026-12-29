import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  AtSign,
  Hash,
  Loader2,
  Lock,
  Megaphone,
  MessageSquare,
  Pin,
  Plus,
  Send,
  Tag,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  portalCreateChannel,
  portalGetMessages,
  portalListChannels,
  portalOpenDm,
  portalSendMessage,
  portalTogglePin,
  portalToggleReaction,
  type PortalChannelView,
  type PortalMessageView,
} from "../lib/portal";
import { PORTAL_DEPARTMENTS } from "../lib/portal-tables";
import { memberInitials, usePortalQuery, usePortalSession } from "../components/portal-shell";

export const Route = createFileRoute("/portal/channels")({
  validateSearch: (s: Record<string, unknown>): { channel?: string } => ({
    channel: typeof s.channel === "string" && s.channel.trim() ? s.channel.trim() : undefined,
  }),
  component: PortalChannelsPage,
});

const QUICK_EMOJIS = ["✅", "👀", "👍", "🔥"];

function formatMsgTime(iso: string): string {
  return new Date(iso).toLocaleString("en-PK", {
    timeZone: "Asia/Karachi",
    hour: "numeric",
    minute: "2-digit",
    day: "numeric",
    month: "short",
  });
}

function renderMessageBody(body: string) {
  return body.split(/(@[A-Za-z0-9_.-]+)/g).map((part, i) =>
    part.startsWith("@") ? (
      <span key={i} className="rounded bg-[#EDF5F1] px-1 py-0.5 font-semibold text-[#0B4A36]">
        {part}
      </span>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}

function PortalChannelsPage() {
  const { channel: initialSlug } = Route.useSearch();
  const { isLead } = usePortalSession();
  const qc = useQueryClient();

  const listQuery = usePortalQuery(["channels"], () => portalListChannels(), 60_000);
  const channels = useMemo(() => listQuery.data?.channels ?? [], [listQuery.data]);
  const team = useMemo(() => listQuery.data?.team ?? [], [listQuery.data]);
  const actorUid = listQuery.data?.actor.uid ?? 0;

  const [activeId, setActiveId] = useState<number | null>(null);
  const [threadParent, setThreadParent] = useState<PortalMessageView | null>(null);
  const [draft, setDraft] = useState("");
  const [refLabel, setRefLabel] = useState("");
  const [showRefInput, setShowRefInput] = useState(false);
  const [showMentions, setShowMentions] = useState(false);
  const [threadDraft, setThreadDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [showPins, setShowPins] = useState(false);
  const [showNewChannel, setShowNewChannel] = useState(false);
  const [newCh, setNewCh] = useState({
    name: "",
    description: "",
    kind: "public" as "public" | "announcements",
    department: "Operations",
  });
  const [creatingCh, setCreatingCh] = useState(false);
  const feedEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (channels.length === 0) return;
    if (initialSlug) {
      const hit = channels.find((c) => c.slug === initialSlug);
      if (hit && activeId !== hit.id) {
        setActiveId(hit.id);
        return;
      }
    }
    if (activeId == null || !channels.some((c) => c.id === activeId)) {
      const preferred = channels.find((c) => c.slug === "general") ?? channels[0];
      setActiveId(preferred.id);
    }
  }, [channels, initialSlug, activeId]);

  const activeChannel: PortalChannelView | null = useMemo(
    () => channels.find((c) => c.id === activeId) ?? null,
    [channels, activeId],
  );

  const messagesQuery = usePortalQuery(
    ["messages", activeId],
    () => (activeId ? portalGetMessages({ data: { channelId: activeId } }) : Promise.resolve([])),
    30_000,
  );
  const messages = useMemo(() => messagesQuery.data ?? [], [messagesQuery.data]);

  const threadQuery = usePortalQuery(
    ["thread", activeId, threadParent?.id],
    () =>
      activeId && threadParent
        ? portalGetMessages({ data: { channelId: activeId, parentId: threadParent.id } })
        : Promise.resolve([]),
    30_000,
  );
  const threadReplies = threadQuery.data ?? [];

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeId, messages.length]);

  const pinnedMessages = useMemo(() => messages.filter((m) => m.pinned), [messages]);
  const publicChannels = useMemo(() => channels.filter((c) => c.kind !== "dm"), [channels]);
  const dmChannels = useMemo(() => channels.filter((c) => c.kind === "dm"), [channels]);

  const canPostTopLevel = activeChannel ? activeChannel.kind !== "announcements" || isLead : false;

  const sendTopLevel = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeId || !draft.trim()) return;
    setSending(true);
    try {
      await portalSendMessage({
        data: {
          channelId: activeId,
          body: draft.trim(),
          refType: refLabel.trim() ? "reference" : null,
          refLabel: refLabel.trim() || null,
        },
      });
      setDraft("");
      setRefLabel("");
      setShowRefInput(false);
      await qc.invalidateQueries({ queryKey: ["portal"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send message");
    } finally {
      setSending(false);
    }
  };

  const sendThreadReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeId || !threadParent || !threadDraft.trim()) return;
    setSending(true);
    try {
      await portalSendMessage({
        data: {
          channelId: activeId,
          parentId: threadParent.id,
          body: threadDraft.trim(),
        },
      });
      setThreadDraft("");
      await qc.invalidateQueries({ queryKey: ["portal", "thread", activeId, threadParent.id] });
      await qc.invalidateQueries({ queryKey: ["portal", "messages", activeId] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not post reply");
    } finally {
      setSending(false);
    }
  };

  const toggleReact = async (messageId: number, emoji: string) => {
    try {
      await portalToggleReaction({ data: { messageId, emoji } });
      await qc.invalidateQueries({ queryKey: ["portal", "messages", activeId] });
      if (threadParent)
        await qc.invalidateQueries({ queryKey: ["portal", "thread", activeId, threadParent.id] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Reaction failed");
    }
  };

  const togglePin = async (messageId: number) => {
    try {
      await portalTogglePin({ data: { messageId } });
      await qc.invalidateQueries({ queryKey: ["portal", "messages", activeId] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update pin");
    }
  };

  const openMemberDm = async (targetUserId: number) => {
    try {
      const dm = await portalOpenDm({ data: { targetUserId } });
      await qc.invalidateQueries({ queryKey: ["portal", "channels"] });
      setActiveId(dm.id);
      setThreadParent(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not open DM");
    }
  };

  const handleCreateChannel = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCh.name.trim()) return;
    setCreatingCh(true);
    try {
      const created = await portalCreateChannel({ data: newCh });
      toast.success(`Channel #${created.slug} ready`);
      setNewCh({ name: "", description: "", kind: "public", department: "Operations" });
      setShowNewChannel(false);
      await qc.invalidateQueries({ queryKey: ["portal", "channels"] });
      setActiveId(created.id);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create channel");
    } finally {
      setCreatingCh(false);
    }
  };

  if (listQuery.isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#0B4A36]" />
      </div>
    );
  }

  return (
    <div className="ghl-card ghl-animate-in flex h-[calc(100vh-8.5rem)] min-h-[540px] overflow-hidden">
      {/* Left Slack Channel & DM Rail */}
      <aside className="ghl-scroll flex w-60 shrink-0 flex-col border-r border-slate-200 bg-slate-50/80 overflow-y-auto">
        <div className="p-3">
          <div className="mb-1.5 flex items-center justify-between px-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
              Channels
            </span>
            {isLead && (
              <button
                type="button"
                onClick={() => setShowNewChannel(true)}
                className="grid h-5 w-5 place-items-center rounded text-slate-500 transition hover:bg-slate-200 hover:text-slate-900"
                title="Create channel"
                aria-label="Create channel"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <ul className="space-y-0.5">
            {publicChannels.map((c) => {
              const active = c.id === activeId;
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveId(c.id);
                      setThreadParent(null);
                      setShowPins(false);
                    }}
                    className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-all ${
                      active
                        ? "bg-[#1A1A1A] text-white shadow-sm"
                        : "text-[#4A4A4A] hover:bg-black/[0.05] hover:text-[#1A1A1A]"
                    }`}
                  >
                    {c.kind === "announcements" ? (
                      <Megaphone className="h-3.5 w-3.5 shrink-0 opacity-80" />
                    ) : (
                      <Hash className="h-3.5 w-3.5 shrink-0 opacity-75" />
                    )}
                    <span className="truncate flex-1">{c.name}</span>
                    {c.unread_count > 0 && !active && (
                      <span className="rounded-full bg-[#0B4A36] px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {c.unread_count}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="border-t border-slate-200/80 p-3">
          <p className="mb-1.5 px-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">
            Direct Messages
          </p>
          <ul className="space-y-0.5">
            {dmChannels.map((c) => {
              const active = c.id === activeId;
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveId(c.id);
                      setThreadParent(null);
                    }}
                    className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition-all ${
                      active ? "bg-[#1A1A1A] text-white" : "text-[#4A4A4A] hover:bg-black/[0.05]"
                    }`}
                  >
                    <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                    <span className="truncate flex-1">{c.name}</span>
                    {c.unread_count > 0 && !active && (
                      <span className="rounded-full bg-[#0B4A36] px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {c.unread_count}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
            {team
              .filter((m) => m.id !== actorUid)
              .map((m) => (
                <li key={`start-dm-${m.id}`}>
                  <button
                    type="button"
                    onClick={() => openMemberDm(m.id)}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-600 transition hover:bg-slate-200/60 hover:text-slate-900"
                  >
                    <span
                      className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-[9px] font-bold text-white"
                      style={{ backgroundColor: m.avatar_color || "#0B4A36" }}
                    >
                      {memberInitials(m.name)}
                    </span>
                    <span className="truncate flex-1">{m.name}</span>
                  </button>
                </li>
              ))}
          </ul>
        </div>
      </aside>

      {/* Main Message Stream */}
      <div className="flex min-w-0 flex-1 flex-col bg-white">
        {activeChannel ? (
          <>
            {/* Channel Header */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  {activeChannel.kind === "announcements" ? (
                    <Megaphone className="h-4 w-4 text-[#0B4A36]" />
                  ) : activeChannel.kind === "dm" ? (
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  ) : (
                    <Hash className="h-4 w-4 text-slate-400" />
                  )}
                  <h2 className="truncate text-sm font-bold text-slate-900">
                    {activeChannel.name}
                  </h2>
                  {activeChannel.department && activeChannel.kind !== "dm" && (
                    <span className="hidden rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 sm:inline">
                      {activeChannel.department}
                    </span>
                  )}
                </div>
                {activeChannel.description && (
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {activeChannel.description}
                  </p>
                )}
              </div>

              {pinnedMessages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowPins((s) => !s)}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    showPins
                      ? "bg-amber-100 text-amber-800"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <Pin className="h-3.5 w-3.5" /> {pinnedMessages.length} Pinned
                </button>
              )}
            </div>

            {/* Pinned Drawer Strip */}
            {showPins && pinnedMessages.length > 0 && (
              <div className="border-b border-amber-200 bg-amber-50/70 px-5 py-3 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                  Pinned SOPs &amp; Notices
                </p>
                {pinnedMessages.map((pm) => (
                  <div
                    key={pm.id}
                    className="rounded-lg bg-white p-2.5 text-xs ring-1 ring-amber-200/80"
                  >
                    <span className="font-bold text-slate-800">{pm.author_name}: </span>
                    <span className="text-slate-600">{pm.body}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Messages Feed */}
            <div className="ghl-scroll flex-1 space-y-3 overflow-y-auto px-5 py-4">
              {messagesQuery.isLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="h-6 w-6 animate-spin text-[#0B4A36]" />
                </div>
              ) : messages.length === 0 ? (
                <div className="py-16 text-center">
                  <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#EDF5F1] text-[#0B4A36]">
                    <Hash className="h-6 w-6" />
                  </div>
                  <p className="mt-3 text-sm font-bold text-slate-900">
                    Welcome to #{activeChannel.name}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Start the conversation with your team below.
                  </p>
                </div>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`group relative rounded-xl p-3 transition-colors hover:bg-slate-50 ${
                      m.pinned ? "border border-amber-200 bg-amber-50/30" : ""
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-900 text-xs font-bold text-white">
                        {memberInitials(m.author_name)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-2">
                          <span className="text-[13px] font-bold text-slate-900">
                            {m.author_name}
                          </span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold capitalize text-slate-600">
                            {m.author_title || m.author_role}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {formatMsgTime(m.created_at)}
                          </span>
                          {m.pinned && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-700">
                              <Pin className="h-3 w-3" /> Pinned
                            </span>
                          )}
                        </div>

                        {m.ref_label && (
                          <div className="mt-1">
                            <span className="inline-flex items-center gap-1 rounded-md bg-[#EDF5F1] px-2 py-0.5 text-[11px] font-semibold text-[#0B4A36] ring-1 ring-[#0B4A36]/20">
                              <Tag className="h-3 w-3" /> {m.ref_label}
                            </span>
                          </div>
                        )}

                        <p className="mt-1 whitespace-pre-wrap text-[13px] leading-relaxed text-slate-700">
                          {renderMessageBody(m.body)}
                        </p>

                        {/* Reactions + Thread Bar */}
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {Object.entries(m.reactions).map(([emoji, users]) => {
                            const reacted = users.includes(actorUid);
                            return (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => toggleReact(m.id, emoji)}
                                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold transition ${
                                  reacted
                                    ? "bg-[#EDF5F1] text-[#0B4A36] ring-1 ring-[#0B4A36]/35"
                                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                }`}
                              >
                                {emoji}{" "}
                                <span className="text-[11px] tabular-nums">{users.length}</span>
                              </button>
                            );
                          })}

                          <div className="inline-flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
                            {QUICK_EMOJIS.map((em) => (
                              <button
                                key={em}
                                type="button"
                                onClick={() => toggleReact(m.id, em)}
                                className="rounded px-1.5 py-0.5 text-xs hover:bg-slate-200"
                                title={`React with ${em}`}
                              >
                                {em}
                              </button>
                            ))}
                            {(isLead || m.author_id === actorUid) && (
                              <button
                                type="button"
                                onClick={() => togglePin(m.id)}
                                className="ml-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-slate-500 hover:bg-slate-200 hover:text-slate-900"
                              >
                                {m.pinned ? "Unpin" : "Pin"}
                              </button>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => setThreadParent(m)}
                            className={`ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                              m.reply_count > 0
                                ? "bg-[#EDF5F1] text-[#0B4A36] hover:bg-[#dcece4]"
                                : "text-slate-400 opacity-0 hover:bg-slate-200 hover:text-slate-700 group-hover:opacity-100"
                            }`}
                          >
                            <MessageSquare className="h-3 w-3" />
                            {m.reply_count > 0
                              ? `${m.reply_count} ${m.reply_count === 1 ? "reply" : "replies"}`
                              : "Reply in thread"}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
              <div ref={feedEndRef} />
            </div>

            {/* Composer */}
            <div className="border-t border-slate-200 bg-slate-50/60 p-3.5">
              {!canPostTopLevel ? (
                <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500">
                  <Lock className="h-4 w-4 text-slate-400" />
                  Only Owners &amp; Managers can post announcements here. You can still reply inside
                  any thread.
                </div>
              ) : (
                <form onSubmit={sendTopLevel} className="space-y-2">
                  {showRefInput && (
                    <div className="flex items-center gap-2">
                      <input
                        value={refLabel}
                        onChange={(e) => setRefLabel(e.target.value)}
                        placeholder="Link an Order or Reference (e.g. Order #104, Almonds 500g)"
                        className="flex-1 rounded-lg border border-[#D4D4D4] bg-white px-3 py-1.5 text-xs outline-none focus:border-[#303030]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setShowRefInput(false);
                          setRefLabel("");
                        }}
                        className="text-slate-400 hover:text-slate-700"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}

                  {showMentions && team.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 rounded-lg border border-slate-200 bg-white p-2">
                      {team.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setDraft(
                              (d) =>
                                `${d}${d && !d.endsWith(" ") ? " " : ""}@${m.name.replace(/\s+/g, "")} `,
                            );
                            setShowMentions(false);
                          }}
                          className="rounded-md bg-[#EDF5F1] px-2 py-1 text-[11px] font-semibold text-[#0B4A36] hover:bg-[#dcece4]"
                        >
                          @{m.name.replace(/\s+/g, "")}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="flex items-end gap-2 rounded-xl border border-[#D4D4D4] bg-white p-2 focus-within:border-[#303030] focus-within:ring-2 focus-within:ring-[#303030]/15">
                    <div className="flex items-center gap-1 pb-1">
                      <button
                        type="button"
                        onClick={() => setShowMentions((s) => !s)}
                        className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        title="Mention teammate"
                      >
                        <AtSign className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowRefInput((s) => !s)}
                        className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        title="Attach order/task tag"
                      >
                        <Tag className="h-4 w-4" />
                      </button>
                    </div>
                    <textarea
                      rows={1}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          void sendTopLevel(e);
                        }
                      }}
                      placeholder={`Message #${activeChannel.name}… (Enter to send)`}
                      className="max-h-28 flex-1 resize-none bg-transparent py-1.5 text-[13px] text-slate-900 outline-none placeholder:text-slate-400"
                    />
                    <button
                      type="submit"
                      disabled={sending || !draft.trim()}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#303030] px-3 text-xs font-semibold text-white shadow-[inset_0_-1px_0_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.18)] transition hover:bg-[#1A1A1A] disabled:opacity-40"
                    >
                      {sending ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      Send
                    </button>
                  </div>
                </form>
              )}
            </div>
          </>
        ) : (
          <div className="grid flex-1 place-items-center text-xs text-slate-400">
            Select a channel to start chatting
          </div>
        )}
      </div>

      {/* Right Slack Thread Side-Drawer */}
      {threadParent && (
        <aside className="ghl-drawer-in flex w-80 shrink-0 flex-col border-l border-slate-200 bg-slate-50/70">
          <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3">
            <div>
              <p className="text-xs font-bold text-slate-900">Thread</p>
              <p className="text-[11px] text-slate-500">#{activeChannel?.name}</p>
            </div>
            <button
              type="button"
              onClick={() => setThreadParent(null)}
              className="grid h-7 w-7 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close thread"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="ghl-scroll flex-1 space-y-3 overflow-y-auto p-4">
            {/* Parent message */}
            <div className="rounded-xl border border-slate-200 bg-white p-3">
              <p className="text-xs font-bold text-slate-900">{threadParent.author_name}</p>
              <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-700">
                {renderMessageBody(threadParent.body)}
              </p>
            </div>

            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <span>{threadReplies.length} Replies</span>
              <span className="h-px flex-1 bg-slate-200" />
            </div>

            {threadQuery.isLoading ? (
              <Loader2 className="mx-auto my-6 h-5 w-5 animate-spin text-[#0B4A36]" />
            ) : (
              threadReplies.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl bg-white p-3 shadow-xs ring-1 ring-slate-200/80"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">{r.author_name}</span>
                    <span className="text-[10px] text-slate-400">
                      {formatMsgTime(r.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed text-slate-700">
                    {renderMessageBody(r.body)}
                  </p>
                </div>
              ))
            )}
          </div>

          <form onSubmit={sendThreadReply} className="border-t border-slate-200 bg-white p-3">
            <div className="flex gap-2">
              <input
                value={threadDraft}
                onChange={(e) => setThreadDraft(e.target.value)}
                placeholder="Reply in thread…"
                className="flex-1 rounded-lg border border-[#D4D4D4] px-3 py-2 text-xs outline-none focus:border-[#303030]"
              />
              <button
                type="submit"
                disabled={sending || !threadDraft.trim()}
                className="rounded-lg bg-[#303030] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1A1A1A] disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </div>
          </form>
        </aside>
      )}

      {/* New Channel Modal */}
      {showNewChannel && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4 backdrop-blur-[2px]">
          <form
            onSubmit={handleCreateChannel}
            className="ghl-pop-in w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Create Workspace Channel</h3>
              <button
                type="button"
                onClick={() => setShowNewChannel(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Channel Name *
              </label>
              <input
                required
                value={newCh.name}
                onChange={(e) => setNewCh({ ...newCh, name: e.target.value })}
                placeholder="e.g. wholesale-desk"
                className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2 text-xs outline-none focus:border-[#303030]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Description</label>
              <input
                value={newCh.description}
                onChange={(e) => setNewCh({ ...newCh, description: e.target.value })}
                placeholder="What is this channel used for?"
                className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2 text-xs outline-none focus:border-[#303030]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Department
                </label>
                <select
                  value={newCh.department}
                  onChange={(e) => setNewCh({ ...newCh, department: e.target.value })}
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
                  Channel Type
                </label>
                <select
                  value={newCh.kind}
                  onChange={(e) =>
                    setNewCh({ ...newCh, kind: e.target.value as "public" | "announcements" })
                  }
                  className="w-full rounded-lg border border-[#D4D4D4] px-3 py-2 text-xs outline-none focus:border-[#303030]"
                >
                  <option value="public">Public (Team chat)</option>
                  <option value="announcements">Announcements (Leads post)</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewChannel(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingCh}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#303030] px-4 py-2 text-xs font-semibold text-white shadow-[inset_0_-1px_0_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.18)] hover:bg-[#1A1A1A] disabled:opacity-50"
              >
                {creatingCh && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Create Channel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
