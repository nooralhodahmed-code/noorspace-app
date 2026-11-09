"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, Loader2, Trash2 } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import ReportButton from "./ReportButton";
import { friendlyDbError } from "@/lib/errors";
import { displayName, initialsFrom, relativeTime, type PublicProfile } from "@/lib/format";

export type CommentItem = {
  id: string;
  content: string;
  created_at: string;
  author: PublicProfile | null;
};

type Props = {
  postId: string;
  viewer: PublicProfile | null;
  initialComments: CommentItem[];
  canModerate?: boolean;
  variant?: "feed" | "detail";
};

export default function CommentSection({ postId, viewer, initialComments, canModerate = false, variant = "feed" }: Props) {
  const detail = variant === "detail";
  const endRef = useRef<HTMLDivElement | null>(null);
  const supabase = createClient();
  const router = useRouter();
  const [comments, setComments] = useState<CommentItem[]>(initialComments);
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!viewer) {
      router.push("/login");
      return;
    }
    const content = value.trim();
    if (!content) return;

    setLoading(true);
    setError(null);

    const { data, error: insertError } = await supabase
      .from("comments")
      .insert({ post_id: postId, author_id: viewer.id, content })
      .select("id, content, created_at")
      .single();

    setLoading(false);

    if (insertError || !data) {
      setError(friendlyDbError(insertError?.message));
      return;
    }

    setComments((list) => [...list, { ...(data as CommentItem), author: viewer }]);
    setValue("");
    router.refresh();
  };

  const removeComment = async (id: string) => {
    setDeletingId(id);
    // Hard delete: the soft delete (is_deleted = true) can never pass the
    // "Hide deleted comments" SELECT policy check, so every attempt returned
    // 403 / 42501. The "Comment owners delete" policy already allows this.
    const { error: deleteError } = await supabase.from("comments").delete().eq("id", id);
    setDeletingId(null);
    setConfirmId(null);
    if (deleteError) {
      setError(friendlyDbError(deleteError.message));
      return;
    }
    setComments((list) => list.filter((comment) => comment.id !== id));
    router.refresh();
  };

  return (
    <div className={detail ? "" : "mt-4"}>
      <div className={detail ? "" : "rounded-xl border border-white/[0.07] bg-surface-2"}>
        {!detail && (
          <div className="border-b border-white/[0.06] px-5 py-3 text-[13px] font-bold uppercase tracking-wide text-dim">
            Comments ({comments.length})
          </div>
        )}

        <div className="divide-y divide-white/[0.06]">
          {comments.length === 0 && (
            <p className="px-5 py-8 text-center text-[13px] text-mut">Be the first to comment.</p>
          )}

          {comments.map((comment) => (
            <div key={comment.id} className={`flex gap-3 ${detail ? "px-8 py-4" : "px-5 py-4"}`}>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-3 text-[11px] font-bold text-white">
                {comment.author?.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={comment.author.avatar_url} alt="" className="h-full w-full object-cover" />
                ) : (
                  initialsFrom(displayName(comment.author))
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] text-dim">
                  <span className="font-bold text-white">{displayName(comment.author)}</span>
                  <span className="px-1.5">•</span>
                  {relativeTime(comment.created_at)}
                </p>
                <p className="mt-1 whitespace-pre-wrap text-[15px] leading-6 text-white/85">{comment.content}</p>
              </div>
              {viewer && (canModerate || comment.author?.id === viewer.id) && confirmId === comment.id && (
                <div className="shrink-0 self-start rounded-[6px] border border-[#444] bg-[#2b2b2b] px-2 py-1.5 text-right">
                  <p className="text-[11px] leading-4 text-[#909090]">Delete this comment?</p>
                  <div className="mt-1.5 flex justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => setConfirmId(null)}
                      className="rounded px-2 py-1 text-[11px] font-bold uppercase text-[#909090] hover:text-white"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => void removeComment(comment.id)}
                      disabled={deletingId === comment.id}
                      className="rounded bg-danger px-2 py-1 text-[11px] font-bold uppercase text-white hover:opacity-90 disabled:opacity-60"
                    >
                      {deletingId === comment.id ? "…" : "Delete"}
                    </button>
                  </div>
                </div>
              )}
              {viewer && (canModerate || comment.author?.id === viewer.id) && confirmId !== comment.id && (
                <button
                  type="button"
                  onClick={() => setConfirmId(comment.id)}
                  aria-label="Delete comment"
                  className="shrink-0 self-start text-dim hover:text-danger"
                >
                  <Trash2 size={14} />
                </button>
              )}
              {viewer && comment.author?.id !== viewer.id && (
                <span className="shrink-0 self-start">
                  <ReportButton targetType="comment" targetId={comment.id} iconOnly />
                </span>
              )}
            </div>
          ))}
        </div>

        <div ref={endRef} />

        <form onSubmit={submit} className={`border-t border-[#444] ${detail ? "px-8 py-4" : "p-4"}`}>
          <textarea
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder={viewer ? "Add a comment..." : "Log in to comment"}
            rows={3}
            className="sk-input w-full resize-none"
          />
          {error && <p className="mt-2 text-[12px] text-danger">{error}</p>}
          <div className="mt-3 flex justify-end">
            <button type="submit" disabled={loading || !value.trim()} className="sk-btn sk-btn-accent h-9 px-4 text-xs">
              {loading ? <Loader2 size={14} className="animate-spin" /> : "Comment"}
            </button>
          </div>
        </form>
      </div>

      {detail && comments.length > 3 && (
        <button
          type="button"
          onClick={() => endRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })}
          className="fixed bottom-6 left-1/2 z-40 flex h-10 -translate-x-1/2 items-center gap-2 rounded-[20px] border border-[#444] bg-[#333] px-4 text-[14px] text-fg shadow-[0_8px_24px_rgba(0,0,0,0.45)] hover:bg-[#3a3a3a]"
        >
          <ArrowDown size={15} />
          Jump to latest comment
        </button>
      )}
    </div>
  );
}
