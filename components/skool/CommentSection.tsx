"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, Loader2 } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import CommentRow from "./CommentRow";
import { friendlyDbError } from "@/lib/errors";
import { displayName, initialsFrom, relativeTime, type PublicProfile } from "@/lib/format";

export type CommentItem = {
  id: string;
  content: string;
  created_at: string;
  author: PublicProfile | null;
  parent_comment_id?: string | null;
  likes_count?: number | null;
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
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [likedIds, setLikedIds] = useState<string[]>([]);

  // Which of these comments the viewer already liked.
  useEffect(() => {
    if (!viewer) return;
    let cancelled = false;
    void (async () => {
      const { data } = await supabase
        .from("reactions")
        .select("target_id")
        .eq("user_id", viewer.id)
        .eq("target_type", "comment");
      if (!cancelled) setLikedIds(((data ?? []) as Array<{ target_id: string }>).map((row) => row.target_id));
    })();
    return () => {
      cancelled = true;
    };
  }, [viewer, supabase]);

  const toggleLike = async (comment: CommentItem, next: boolean) => {
    if (!viewer) return;
    const wasLiked = likedIds.includes(comment.id);
    if (wasLiked === next) return;

    setLikedIds((ids) => (next ? [...ids, comment.id] : ids.filter((id) => id !== comment.id)));
    setComments((list) =>
      list.map((item) =>
        item.id === comment.id ? { ...item, likes_count: Math.max(0, (item.likes_count ?? 0) + (next ? 1 : -1)) } : item
      )
    );

    const { error: likeError } = next
      ? await supabase
          .from("reactions")
          .insert({ user_id: viewer.id, target_type: "comment", target_id: comment.id, emoji: "❤️" })
      : await supabase
          .from("reactions")
          .delete()
          .eq("user_id", viewer.id)
          .eq("target_type", "comment")
          .eq("target_id", comment.id);

    if (likeError) {
      setLikedIds((ids) => (next ? ids.filter((id) => id !== comment.id) : [...ids, comment.id]));
      setComments((list) =>
        list.map((item) =>
          item.id === comment.id
            ? { ...item, likes_count: Math.max(0, (item.likes_count ?? 0) + (next ? -1 : 1)) }
            : item
        )
      );
      setError(friendlyDbError(likeError.message));
    }
  };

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

  const submitReply = async (parentId: string, content: string) => {
    if (!viewer) return "Log in to reply.";
    const { data, error: insertError } = await supabase
      .from("comments")
      .insert({ post_id: postId, author_id: viewer.id, content, parent_comment_id: parentId })
      .select("id, content, created_at, parent_comment_id")
      .single();

    if (insertError || !data) return friendlyDbError(insertError?.message);
    setComments((list) => [...list, { ...(data as CommentItem), author: viewer }]);
    router.refresh();
    return null;
  };

  const removeComment = async (id: string) => {
    setDeletingId(id);
    // Hard delete: the soft delete (is_deleted = true) can never pass the
    // "Hide deleted comments" SELECT policy check, so every attempt returned
    // 403 / 42501. The "Comment owners delete" policy already allows this.
    const { error: deleteError } = await supabase.from("comments").delete().eq("id", id);
    setDeletingId(null);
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

          {comments
            .filter((comment) => !comment.parent_comment_id)
            .map((comment) => (
              <CommentRow
                key={comment.id}
                comment={comment}
                viewer={viewer}
                detail={detail}
                canModerate={canModerate}
                liked={likedIds.includes(comment.id)}
                onToggleLike={toggleLike}
                onReply={submitReply}
                onDelete={(id) => void removeComment(id)}
                deleting={deletingId === comment.id}
              >
                {comments
                  .filter((reply) => reply.parent_comment_id === comment.id)
                  .map((reply) => (
                    <CommentRow
                      key={reply.id}
                      comment={reply}
                      viewer={viewer}
                      detail={detail}
                      canModerate={canModerate}
                      liked={likedIds.includes(reply.id)}
                      onToggleLike={toggleLike}
                      onReply={submitReply}
                      onDelete={(id) => void removeComment(id)}
                      deleting={deletingId === reply.id}
                    />
                  ))}
              </CommentRow>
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
