"use client";

import { useState } from "react";
import { Heart, Loader2, Reply as ReplyIcon, Trash2 } from "lucide-react";
import ReportButton from "./ReportButton";
import { displayName, initialsFrom, relativeTime, type PublicProfile } from "@/lib/format";

export type CommentRowItem = {
  id: string;
  content: string;
  created_at: string;
  author: PublicProfile | null;
  parent_comment_id?: string | null;
  likes_count?: number | null;
};

type Props = {
  comment: CommentRowItem;
  viewer: PublicProfile | null;
  detail: boolean;
  canModerate: boolean;
  liked: boolean;
  onToggleLike: (comment: CommentRowItem, liked: boolean) => void;
  onReply: (parentId: string, content: string) => Promise<string | null>;
  onDelete: (id: string) => void;
  deleting?: boolean;
  children?: React.ReactNode;
};

/* One comment: avatar + name/time + text, and the action row Skool shows underneath:
   Like (with count), Reply, and the flag that opens the report dialog. The delete button
   only appears for the author (or a moderator). */
export default function CommentRow({
  comment,
  viewer,
  detail,
  canModerate,
  liked,
  onToggleLike,
  onReply,
  onDelete,
  deleting = false,
  children,
}: Props) {
  const [replying, setReplying] = useState(false);
  const [reply, setReply] = useState("");
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const isMine = Boolean(viewer && comment.author?.id === viewer.id);

  const sendReply = async (event: React.FormEvent) => {
    event.preventDefault();
    const content = reply.trim();
    if (!content || posting) return;
    setPosting(true);
    setError("");
    const failure = await onReply(comment.id, content);
    setPosting(false);
    if (failure) {
      setError(failure);
      return;
    }
    setReply("");
    setReplying(false);
  };

  return (
    <div className={detail ? "px-8 py-4" : "px-5 py-4"}>
      <div className="flex gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#df1a1a] avatar-shell text-[11px] font-bold text-white">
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

          <div className="mt-1.5 flex items-center gap-4 text-[13px] font-semibold text-dim">
            <button
              type="button"
              onClick={() => onToggleLike(comment, !liked)}
              disabled={!viewer}
              aria-pressed={liked}
              className={`flex items-center gap-1.5 hover:text-white disabled:hover:text-dim ${liked ? "text-accent" : ""}`}
            >
              <Heart size={14} className={liked ? "fill-accent" : ""} />
              Like{(comment.likes_count ?? 0) > 0 ? ` ${comment.likes_count}` : ""}
            </button>

            <button
              type="button"
              onClick={() => setReplying((open) => !open)}
              disabled={!viewer}
              className="flex items-center gap-1.5 hover:text-white disabled:hover:text-dim"
            >
              <ReplyIcon size={14} />
              Reply
            </button>

            {viewer && !isMine && (
              <span className="flex items-center">
                <ReportButton targetType="comment" targetId={comment.id} iconOnly />
              </span>
            )}

            {viewer && (canModerate || isMine) && (
              <>
                {confirmDelete ? (
                  <span className="flex items-center gap-1.5">
                    <button type="button" onClick={() => setConfirmDelete(false)} className="hover:text-white">
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(comment.id)}
                      disabled={deleting}
                      className="text-danger hover:opacity-80 disabled:opacity-60"
                    >
                      {deleting ? "…" : "Delete"}
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    aria-label="Delete comment"
                    className="flex items-center gap-1.5 hover:text-danger"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </>
            )}
          </div>

          {replying && viewer && (
            <form onSubmit={sendReply} className="mt-2">
              <textarea
                value={reply}
                onChange={(event) => setReply(event.target.value)}
                placeholder={`Reply to ${displayName(comment.author)}...`}
                rows={2}
                autoFocus
                className="sk-input w-full resize-none py-2 text-sm"
              />
              {error && <p className="mt-1 text-[12px] text-danger">{error}</p>}
              <div className="mt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReplying(false)}
                  className="rounded px-2 py-1 text-[11px] font-bold uppercase text-[#909090] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={posting || !reply.trim()}
                  className="sk-btn sk-btn-accent h-8 px-3 text-[11px]"
                >
                  {posting ? <Loader2 size={13} className="animate-spin" /> : "Reply"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {children && <div className="ml-12">{children}</div>}
    </div>
  );
}
