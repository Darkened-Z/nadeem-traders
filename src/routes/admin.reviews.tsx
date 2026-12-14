import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, Star, MessageSquare, Trash2, Eye, EyeOff, Save, Search } from "lucide-react";
import { toast } from "sonner";
import {
  adminAnswerQuestion,
  adminDeleteQuestion,
  adminDeleteReview,
  adminListReviewsAndQa,
  adminUpdateReview,
  type AdminQuestionRow,
  type AdminReviewRow,
} from "../lib/admin-care";
import { useAdminQuery } from "../components/admin-shell";
import { Badge, Button, EmptyState, PageHeader, errorMessage, inputClass } from "../components/admin-ui";

export const Route = createFileRoute("/admin/reviews")({
  component: ReviewsPage,
});

function ReviewsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useAdminQuery(["reviews-qa"], () => adminListReviewsAndQa());
  const [tab, setTab] = useState<"reviews" | "questions">("reviews");
  const [filter, setFilter] = useState<"all" | "pending" | "hidden">("all");
  const [search, setSearch] = useState("");
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const reviews = (data?.reviews ?? []) as AdminReviewRow[];
  const questions = (data?.questions ?? []) as AdminQuestionRow[];

  const qLower = search.trim().toLowerCase();
  const filteredReviews = reviews.filter((r) => {
    if (filter === "pending" && r.admin_reply) return false;
    if (filter === "hidden" && r.approved) return false;
    if (!qLower) return true;
    return (
      r.product_name.toLowerCase().includes(qLower) ||
      r.author_name.toLowerCase().includes(qLower) ||
      (r.comment ?? "").toLowerCase().includes(qLower)
    );
  });

  const filteredQuestions = questions.filter((qa) => {
    if (filter === "pending" && qa.answer) return false;
    if (filter === "hidden" && qa.published) return false;
    if (!qLower) return true;
    return (
      qa.product_name.toLowerCase().includes(qLower) ||
      qa.author_name.toLowerCase().includes(qLower) ||
      qa.question.toLowerCase().includes(qLower)
    );
  });

  const pendingReviewsCount = reviews.filter((r) => !r.admin_reply).length;
  const pendingQaCount = questions.filter((q) => !q.answer).length;

  const refresh = () => qc.invalidateQueries({ queryKey: ["admin"] });

  const saveReview = async (r: AdminReviewRow, nextApproved = r.approved) => {
    const key = `r-${r.id}`;
    setBusyKey(key);
    try {
      await adminUpdateReview({
        data: {
          id: r.id,
          approved: nextApproved,
          reply: replies[key] ?? r.admin_reply ?? "",
        },
      });
      toast.success("Review updated");
      await refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyKey(null);
    }
  };

  const removeReview = async (r: AdminReviewRow) => {
    if (!confirm(`Delete this review for ${r.product_name}?`)) return;
    const key = `r-${r.id}`;
    setBusyKey(key);
    try {
      await adminDeleteReview({ data: { id: r.id } });
      toast.success("Review removed");
      await refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyKey(null);
    }
  };

  const saveQuestion = async (qa: AdminQuestionRow, nextPublished = qa.published) => {
    const key = `q-${qa.id}`;
    setBusyKey(key);
    try {
      const res = await adminAnswerQuestion({
        data: {
          id: qa.id,
          published: nextPublished,
          answer: replies[key] ?? qa.answer ?? "",
        },
      });
      toast.success(res?.emailed ? "Answer published & emailed customer" : "Q&A updated");
      await refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyKey(null);
    }
  };

  const removeQuestion = async (qa: AdminQuestionRow) => {
    if (!confirm(`Delete this question on ${qa.product_name}?`)) return;
    const key = `q-${qa.id}`;
    setBusyKey(key);
    try {
      await adminDeleteQuestion({ data: { id: qa.id } });
      toast.success("Question deleted");
      await refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyKey(null);
    }
  };

  if (isLoading) {
    return <Loader2 className="mx-auto mt-20 h-6 w-6 animate-spin text-[#616161]" />;
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Q&A &amp; Reviews" />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTab("reviews")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              tab === "reviews" ? "bg-[#1A1A1A] text-white" : "bg-white text-[#4A4A4A] ring-1 ring-black/[0.08]"
            }`}
          >
            <Star className="h-3.5 w-3.5" />
            Reviews ({reviews.length})
            {pendingReviewsCount > 0 && (
              <span className="rounded-full bg-[#EA580C] px-1.5 py-0.5 text-[10px] font-bold text-white leading-none">
                {pendingReviewsCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab("questions")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              tab === "questions" ? "bg-[#1A1A1A] text-white" : "bg-white text-[#4A4A4A] ring-1 ring-black/[0.08]"
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Customer Q&amp;A ({questions.length})
            {pendingQaCount > 0 && (
              <span className="rounded-full bg-[#EA580C] px-1.5 py-0.5 text-[10px] font-bold text-white leading-none">
                {pendingQaCount}
              </span>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg bg-[#E5E5E5]/70 p-0.5">
            {(
              [
                { k: "all", label: "All" },
                { k: "pending", label: "Needs Reply" },
                { k: "hidden", label: "Hidden" },
              ] as const
            ).map((f) => (
              <button
                key={f.k}
                type="button"
                onClick={() => setFilter(f.k)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                  filter === f.k ? "bg-white text-[#1A1A1A] shadow-sm" : "text-[#616161]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="relative w-56">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8A8A8A]" />
            <input
              type="text"
              placeholder="Search product or customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`${inputClass} pl-8`}
            />
          </div>
        </div>
      </div>

      {tab === "reviews" ? (
        filteredReviews.length === 0 ? (
          <div className="rounded-xl bg-white ring-1 ring-black/[0.06]">
            <EmptyState
              title="No reviews to show"
              body="Customer ratings submitted on product pages appear here for moderation and replies."
            />
          </div>
        ) : (
          <div className="space-y-3">
            {filteredReviews.map((r) => {
              const key = `r-${r.id}`;
              const busy = busyKey === key;
              return (
                <div
                  key={r.id}
                  className="rounded-xl bg-white p-4 shadow-[0_1px_0_0_rgba(26,26,26,0.07)] ring-1 ring-black/[0.06] space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-[#1A1A1A]">{r.product_name}</span>
                        <Badge tone={r.approved ? "active" : "draft"}>{r.approved ? "Visible" : "Hidden"}</Badge>
                        <div className="flex items-center gap-0.5">
                          {Array.from({ length: 5 }, (_, idx) => (
                            <Star
                              key={idx}
                              className={`h-3.5 w-3.5 ${idx < r.rating ? "fill-amber-400 text-amber-400" : "text-[#D4D4D4]"}`}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="mt-1 text-[11px] text-[#616161]">
                        {r.author_name} {r.author_email ? `(${r.author_email})` : ""} ·{" "}
                        {new Date(r.created_at).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" })}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="secondary"
                        disabled={busy}
                        onClick={() => saveReview(r, !r.approved)}
                        title={r.approved ? "Hide from storefront" : "Show on storefront"}
                      >
                        {r.approved ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        {r.approved ? "Hide" : "Approve"}
                      </Button>
                      <Button variant="secondary" disabled={busy} onClick={() => removeReview(r)}>
                        <Trash2 className="h-3.5 w-3.5 text-[#C70A24]" />
                      </Button>
                    </div>
                  </div>

                  {r.comment && <p className="rounded-lg bg-[#F7F7F7] p-3 text-xs text-[#303030]">{r.comment}</p>}

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      placeholder="Write a public reply from Nadeem Traders..."
                      value={replies[key] ?? r.admin_reply ?? ""}
                      onChange={(e) => setReplies((prev) => ({ ...prev, [key]: e.target.value }))}
                      className={`${inputClass} flex-1`}
                    />
                    <Button variant="primary" loading={busy} onClick={() => saveReview(r, r.approved)}>
                      <Save className="h-3.5 w-3.5" /> Save Reply
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : filteredQuestions.length === 0 ? (
        <div className="rounded-xl bg-white ring-1 ring-black/[0.06]">
          <EmptyState
            title="No customer questions yet"
            body="Questions asked by shoppers on product pages appear here so you can answer them publicly."
          />
        </div>
      ) : (
        <div className="space-y-3">
          {filteredQuestions.map((qa) => {
            const key = `q-${qa.id}`;
            const busy = busyKey === key;
            return (
              <div
                key={qa.id}
                className="rounded-xl bg-white p-4 shadow-[0_1px_0_0_rgba(26,26,26,0.07)] ring-1 ring-black/[0.06] space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-[#1A1A1A]">{qa.product_name}</span>
                      <Badge tone={qa.published ? "active" : "draft"}>{qa.published ? "Published" : "Hidden"}</Badge>
                      {!qa.answer && <Badge tone="Pending">Needs answer</Badge>}
                    </div>
                    <p className="mt-1 text-[11px] text-[#616161]">
                      Asked by {qa.author_name} {qa.author_email ? `(${qa.author_email})` : ""} ·{" "}
                      {new Date(qa.created_at).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button variant="secondary" disabled={busy} onClick={() => saveQuestion(qa, !qa.published)}>
                      {qa.published ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      {qa.published ? "Hide" : "Publish"}
                    </Button>
                    <Button variant="secondary" disabled={busy} onClick={() => removeQuestion(qa)}>
                      <Trash2 className="h-3.5 w-3.5 text-[#C70A24]" />
                    </Button>
                  </div>
                </div>

                <p className="rounded-lg bg-[#F7F7F7] p-3 text-xs font-medium text-[#303030]">Q: {qa.question}</p>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <input
                    type="text"
                    placeholder="Write an answer to display on the product page..."
                    value={replies[key] ?? qa.answer ?? ""}
                    onChange={(e) => setReplies((prev) => ({ ...prev, [key]: e.target.value }))}
                    className={`${inputClass} flex-1`}
                  />
                  <Button variant="primary" loading={busy} onClick={() => saveQuestion(qa, true)}>
                    <Save className="h-3.5 w-3.5" /> Answer &amp; Publish
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
