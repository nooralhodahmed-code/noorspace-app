"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BarChart3, Bell, Film, ImagePlus, Loader2, MessageCircle, MoreHorizontal, Paperclip, Pencil, Pin, PinOff, ThumbsUp, Trash2, X } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import ReportButton from "./ReportButton";
import { displayName, initialsFrom, relativeTime, type PublicProfile } from "@/lib/format";

type Props = {
  postId: string;
  slug: string;
  likes: number;
  comments: number;
  linkComments?: boolean;
  canModerate?: boolean;
  isAuthor?: boolean;
  isPinned?: boolean;
  content?: string;
  title?: string | null;
  images?: string[];
  videoUrl?: string | null;
  poll?: Array<{ id: string; label: string }>;
  attachments?: Array<{ name: string; url: string; size?: number }>;
  commenters?: PublicProfile[];
  lastCommentAt?: string | null;
  variant?: "feed" | "detail";
};

export default function PostActions({
  postId,
  slug,
  likes,
  comments,
  linkComments = true,
  canModerate = false,
  isAuthor = false,
  isPinned = false,
  content = "",
  title = null,
  images = [],
  videoUrl = null,
  poll = [],
  attachments = [],
  commenters = [],
  lastCommentAt = null,
  variant = "feed",
}: Props) {
  const router = useRouter();
  const detail = variant === "detail";
  const [liked, setLiked] = useState(false);
  const [following, setFollowing] = useState(false);
  const [count, setCount] = useState(likes ?? 0);
  const [userId, setUserId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pinned, setPinned] = useState(isPinned);
  const [deleted, setDeleted] = useState(false);
  const [working, setWorking] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(content);
  const [titleDraft, setTitleDraft] = useState(title ?? "");
  const [imageDraft, setImageDraft] = useState<string[]>(images);
  const [videoDraft, setVideoDraft] = useState(videoUrl ?? "");
  const [pollDraft, setPollDraft] = useState<Array<{ id: string; label: string }>>(poll);
  const [attachmentDraft, setAttachmentDraft] = useState<Array<{ name: string; url: string; size?: number }>>(attachments);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const supabase = createClient();
    void (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      setUserId(user.id);
      const [{ data }, followsResult] = await Promise.all([
        supabase
          .from("reactions")
          .select("id")
          .eq("user_id", user.id)
          .eq("target_type", "post")
          .eq("target_id", postId)
          .limit(1),
        detail
          ? supabase.from("post_follows").select("post_id").eq("user_id", user.id).eq("post_id", postId).limit(1)
          : Promise.resolve({ data: null }),
      ]);
      if (data && data.length > 0) setLiked(true);
      if (followsResult.data && followsResult.data.length > 0) setFollowing(true);
    })();
  }, [postId, detail]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const toggle = async () => {
    if (!userId) {
      router.push("/login");
      return;
    }
    if (busy) return;

    const supabase = createClient();
    const next = !liked;
    setBusy(true);
    setLiked(next);
    setCount((value) => Math.max(0, value + (next ? 1 : -1)));

    const { error } = next
      ? await supabase.from("reactions").insert({
          user_id: userId,
          target_type: "post",
          target_id: postId,
          emoji: "❤️",
        })
      : await supabase
          .from("reactions")
          .delete()
          .eq("user_id", userId)
          .eq("target_type", "post")
          .eq("target_id", postId);

    if (error) {
      setLiked(!next);
      setCount((value) => Math.max(0, value + (next ? -1 : 1)));
    }

    setBusy(false);
  };

  const toggleFollow = async () => {
    if (!userId) {
      router.push("/login");
      return;
    }

    const supabase = createClient();
    const next = !following;
    setFollowing(next);

    const { error } = next
      ? await supabase
          .from("post_follows")
          .upsert({ post_id: postId, user_id: userId }, { onConflict: "post_id,user_id", ignoreDuplicates: true })
      : await supabase.from("post_follows").delete().eq("post_id", postId).eq("user_id", userId);

    if (error) setFollowing(!next);
  };

  const togglePin = async () => {
    if (!canModerate) return;
    setWorking(true);
    const supabase = createClient();
    const { error } = await supabase.from("posts").update({ is_pinned: !pinned }).eq("id", postId);
    setWorking(false);
    if (!error) {
      setPinned(!pinned);
      router.refresh();
    }
    setMenuOpen(false);
  };

  const openEditor = () => {
    setDraft(content);
    setTitleDraft(title ?? "");
    setImageDraft(images);
    setVideoDraft(videoUrl ?? "");
    setPollDraft(poll);
    setAttachmentDraft(attachments);
    setEditError("");
    setEditing(true);
    setMenuOpen(false);
  };

  const uploadEditMedia = async (files: File[], kind: "image" | "video" | "file") => {
    const supabase = createClient();
    setUploadingMedia(true);
    setEditError("");

    for (const file of files) {
      const extension = file.name.split(".").pop() ?? "bin";
      const bucket = kind === "video" ? "post-videos" : kind === "file" ? "post-files" : "post-images";
      const safeName = file.name.replace(/[^\w.\-]+/g, "_");
      const path = `edits/${postId}/${Date.now()}-${safeName}`;
      const { error: uploadError } = await supabase.storage.from(bucket).upload(path, file, { upsert: false });
      if (uploadError) {
        setEditError(`Upload failed: ${uploadError.message}`);
        continue;
      }
      const { data } = supabase.storage.from(bucket).getPublicUrl(path);
      if (kind === "video") setVideoDraft(data.publicUrl);
      else if (kind === "file") {
        setAttachmentDraft((current) => [...current, { name: file.name, url: data.publicUrl, size: file.size }].slice(0, 5));
      } else setImageDraft((current) => [...current, data.publicUrl].slice(0, 4));
    }

    setUploadingMedia(false);
  };

  const saveEdit = async () => {
    if (!draft.trim() && imageDraft.length === 0 && !videoDraft.trim() && pollDraft.length < 2) return;
    setSavingEdit(true);
    setEditError("");
    const supabase = createClient();
    const options = pollDraft.map((option) => option.label.trim()).filter(Boolean);
    const payload = {
      title: titleDraft.trim() || null,
      content: draft.trim(),
      image_urls: imageDraft.length > 0 ? imageDraft : null,
      video_url: videoDraft.trim() || null,
      attachments: attachmentDraft.length > 0 ? attachmentDraft : null,
      poll:
        options.length >= 2
          ? {
              options: pollDraft
                .filter((option) => option.label.trim())
                .map((option) => ({ id: option.id, label: option.label.trim() })),
            }
          : null,
    };

    const { error } = await supabase.from("posts").update(payload).eq("id", postId);
    setSavingEdit(false);
    if (error) {
      setEditError(error.message);
      return;
    }
    setEditing(false);
    router.refresh();
  };

  const remove = async () => {
    setWorking(true);
    const supabase = createClient();
    const { error } = await supabase.rpc("delete_post", { p_post: postId });
    setWorking(false);
    setMenuOpen(false);
    setConfirmDelete(false);
    if (error) {
      setEditError(error.message);
      return;
    }
    setDeleted(true);
    router.refresh();
  };

  if (deleted) {
    return (
      <div className="mt-4 border-t border-white/[0.06] pt-3 text-[13px] text-dim">Post deleted.</div>
    );
  }

  return (
    <div
      className={
        detail
          ? "mt-3 flex flex-wrap items-center gap-[15px] text-[13.33px] text-[#909090]"
          : "mt-4 flex items-center gap-5 border-t border-white/[0.06] pt-3 text-[14px] text-mut"
      }
    >
      {detail ? (
        <button
          type="button"
          onClick={toggle}
          aria-pressed={liked}
          aria-label="Like"
          className={`flex h-10 items-center gap-2 rounded-[6px] border-[0.8px] px-[13px] text-[13.33px] transition-colors ${
            liked ? "border-[#f8d481]/70 text-[#f8d481]" : "border-[#444] text-[#909090] hover:text-[#e4e4e4]"
          }`}
        >
          <ThumbsUp size={16} className={liked ? "fill-current" : ""} />
          <span>Like</span>
          <span className="tabular-nums">{count}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={toggle}
          className={`flex items-center gap-1.5 transition-colors ${liked ? "text-link" : "hover:text-white"}`}
          aria-pressed={liked}
          aria-label="Like"
        >
          <ThumbsUp size={17} className={liked ? "fill-current" : ""} />
          {count}
        </button>
      )}

      {linkComments && !detail ? (
        <Link href={`/${slug}/${postId}`} className="flex items-center gap-1.5 hover:text-white">
          <MessageCircle size={17} />
          {comments ?? 0}
        </Link>
      ) : (
        <span className={detail ? "flex h-10 items-center gap-2" : "flex items-center gap-1.5"}>
          <MessageCircle size={detail ? 16 : 17} />
          {comments ?? 0}
          {detail ? ((comments ?? 0) === 1 ? " comment" : " comments") : null}
        </span>
      )}

      {commenters.length > 0 && (
        <div className="flex items-center">
          {commenters.slice(0, 5).map((person, index) => (
            <span
              key={`${person.id}-${index}`}
              className="-ml-1 flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-surface-3 text-[10px] font-medium text-white ring-2 ring-surface first:ml-0"
            >
              {person.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={person.avatar_url} alt="" className="h-full w-full object-cover" />
              ) : (
                initialsFrom(displayName(person))
              )}
            </span>
          ))}
        </div>
      )}

      {lastCommentAt && (
        <Link href={`/${slug}/${postId}`} className="text-[13px] font-medium text-link hover:underline">
          New comment {relativeTime(lastCommentAt)} ago
        </Link>
      )}

      <div className={detail ? "absolute right-8 top-5 z-10 flex items-center gap-2" : "ml-auto flex items-center"}>
          {detail && pinned && (
            <span className="mr-1 flex items-center gap-2 text-[14px] font-bold text-[#e4e4e4]">
              <Pin size={16} />
              Pinned
            </span>
          )}
          {detail && (
            <button
              type="button"
              onClick={toggleFollow}
              aria-pressed={following}
              aria-label={following ? "Stop following this post" : "Follow this post"}
              title={following ? "You get notified of new comments" : "Notify me of new comments"}
              className={`flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/[0.07] ${
                following ? "text-accent" : "hover:text-white"
              }`}
            >
              <Bell size={18} className={following ? "fill-current" : ""} />
            </button>
          )}
          <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => {
              if (!userId) {
                router.push("/login");
                return;
              }
              setMenuOpen((value) => !value);
            }}
            aria-label="Post options"
            className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/[0.07] hover:text-white"
          >
            <MoreHorizontal size={17} />
          </button>

          {menuOpen && (
            <div
              className={`absolute right-0 z-30 w-max min-w-[156px] max-w-[240px] overflow-hidden rounded-lg border border-white/10 bg-surface-3 py-1 shadow-xl ${
                detail ? "top-full mt-1" : "bottom-full mb-1"
              }`}
            >
              {isAuthor && (
                <button
                  type="button"
                  onClick={openEditor}
                  className="flex w-full items-center gap-2 whitespace-nowrap px-3 py-2 text-left text-[13px] text-fg hover:bg-white/[0.07]"
                >
                  <Pencil size={14} />
                  Edit post
                </button>
              )}
              {canModerate && (
                <button
                  type="button"
                  onClick={togglePin}
                  disabled={working}
                  className="flex w-full items-center gap-2 whitespace-nowrap px-3 py-2 text-left text-[13px] text-fg hover:bg-white/[0.07]"
                >
                  {pinned ? <PinOff size={14} /> : <Pin size={14} />}
                  {pinned ? "Unpin post" : "Pin post"}
                </button>
              )}
              {(isAuthor || canModerate) && !confirmDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  disabled={working}
                  className="flex w-full items-center gap-2 whitespace-nowrap px-3 py-2 text-left text-[13px] text-danger hover:bg-white/[0.07]"
                >
                  <Trash2 size={14} />
                  Delete post
                </button>
              )}
              {(isAuthor || canModerate) && confirmDelete && (
                <div className="border-t border-white/10 px-3 py-2">
                  <p className="text-[12px] text-mut">Delete this post?</p>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => void remove()}
                      disabled={working}
                      className="flex-1 rounded-md bg-danger px-2 py-1.5 text-[12px] font-semibold text-white hover:opacity-90"
                    >
                      {working ? "Deleting…" : "Delete"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="flex-1 rounded-md border border-white/15 px-2 py-1.5 text-[12px] text-fg hover:bg-white/[0.06]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
              {!isAuthor && <ReportButton targetType="post" targetId={postId} label="Report post" />}
            </div>
          )}
          </div>
        </div>

      {editing && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setEditing(false)} />
          <div className="relative max-h-[88vh] w-full max-w-[620px] overflow-y-auto rounded-xl border border-white/10 bg-surface p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-medium text-fg">Edit post</h2>
              <button type="button" onClick={() => setEditing(false)} aria-label="Close" className="text-dim hover:text-fg">
                <X size={18} />
              </button>
            </div>

            <input
              value={titleDraft}
              onChange={(event) => setTitleDraft(event.target.value)}
              placeholder="Title"
              className="mt-4 w-full border-b border-white/10 bg-transparent pb-2 text-[21px] font-semibold text-fg outline-none placeholder:text-dim focus:border-white/25"
            />

            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              rows={5}
              placeholder="Write something..."
              className="mt-3 w-full resize-none bg-transparent text-[15px] leading-7 text-fg outline-none placeholder:text-dim"
            />

            {imageDraft.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {imageDraft.map((src) => (
                  <div key={src} className="relative overflow-hidden rounded-lg border border-white/10">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt="" className="h-24 w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setImageDraft((current) => current.filter((item) => item !== src))}
                      aria-label="Remove image"
                      className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black"
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {videoDraft && (
              <div className="mt-3 flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2">
                <Film size={14} className="shrink-0 text-mut" />
                <span className="min-w-0 flex-1 truncate text-[13px] text-mut">{videoDraft}</span>
                <button type="button" onClick={() => setVideoDraft("")} aria-label="Remove video" className="text-dim hover:text-danger">
                  <X size={14} />
                </button>
              </div>
            )}

            {pollDraft.length > 0 && (
              <div className="mt-3 space-y-2">
                {pollDraft.map((option, index) => (
                  <div key={option.id} className="flex items-center gap-2">
                    <input
                      value={option.label}
                      onChange={(event) =>
                        setPollDraft((current) =>
                          current.map((item, position) =>
                            position === index ? { ...item, label: event.target.value } : item
                          )
                        )
                      }
                      placeholder={`Option ${index + 1}`}
                      className="sk-input h-9 flex-1 text-[13px]"
                    />
                    <button
                      type="button"
                      onClick={() => setPollDraft((current) => current.filter((_, position) => position !== index))}
                      aria-label="Remove option"
                      className="text-dim hover:text-danger"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))}
                {pollDraft.length < 4 && (
                  <button
                    type="button"
                    onClick={() =>
                      setPollDraft((current) => [
                        ...current,
                        { id: (globalThis.crypto?.randomUUID?.() ?? String(Date.now())).replace(/-/g, "").slice(0, 12), label: "" },
                      ])
                    }
                    className="text-[13px] font-medium text-link hover:underline"
                  >
                    + Add option
                  </button>
                )}
              </div>
            )}

            {attachmentDraft.length > 0 && (
              <div className="mt-3 space-y-1.5">
                {attachmentDraft.map((file) => (
                  <div
                    key={file.url}
                    className="flex items-center gap-2 rounded-md border border-white/10 bg-surface px-3 py-2"
                  >
                    <span className="min-w-0 flex-1 truncate text-[13px] text-fg">{file.name}</span>
                    <span className="shrink-0 text-[11px] text-dim">
                      {file.size ? `${Math.max(1, Math.round(file.size / 1024))} KB` : ""}
                    </span>
                    <button
                      type="button"
                      onClick={() => setAttachmentDraft((current) => current.filter((item) => item.url !== file.url))}
                      aria-label={`Remove ${file.name}`}
                      className="text-dim hover:text-danger"
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.07] pt-3">
              <label className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-mut hover:bg-white/[0.06] hover:text-fg">
                {uploadingMedia ? <Loader2 size={16} className="animate-spin" /> : <Paperclip size={16} />}
                <input
                  type="file"
                  multiple
                  className="hidden"
                  disabled={uploadingMedia}
                  onChange={(event) => {
                    const picked = Array.from(event.target.files ?? []);
                    event.target.value = "";
                    if (picked.length) void uploadEditMedia(picked, "file");
                  }}
                />
              </label>

              <label className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-mut hover:bg-white/[0.06] hover:text-fg">
                {uploadingMedia ? <Loader2 size={16} className="animate-spin" /> : <ImagePlus size={16} />}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  disabled={uploadingMedia}
                  onChange={(event) => {
                    const picked = Array.from(event.target.files ?? []);
                    event.target.value = "";
                    if (picked.length) void uploadEditMedia(picked, "image");
                  }}
                />
              </label>

              <label className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md text-mut hover:bg-white/[0.06] hover:text-fg">
                <Film size={16} />
                <input
                  type="file"
                  accept="video/*"
                  className="hidden"
                  disabled={uploadingMedia}
                  onChange={(event) => {
                    const picked = Array.from(event.target.files ?? []);
                    event.target.value = "";
                    if (picked.length) void uploadEditMedia(picked, "video");
                  }}
                />
              </label>

              <input
                value={videoDraft.startsWith("http") ? "" : videoDraft}
                onChange={(event) => setVideoDraft(event.target.value)}
                placeholder="…or paste a video link"
                className="h-9 min-w-0 flex-1 rounded-md border border-white/10 bg-ink px-3 text-[13px] text-fg outline-none placeholder:text-dim focus:border-white/25"
              />

              <button
                type="button"
                onClick={() =>
                  setPollDraft((current) =>
                    current.length >= 2
                      ? []
                      : [
                          { id: (globalThis.crypto?.randomUUID?.() ?? String(Date.now())).replace(/-/g, "").slice(0, 12), label: "" },
                          { id: (globalThis.crypto?.randomUUID?.() ?? String(Date.now() + 1)).replace(/-/g, "").slice(0, 12), label: "" },
                        ]
                  )
                }
                aria-label={pollDraft.length >= 2 ? "Remove poll" : "Add poll"}
                className={`flex h-9 w-9 items-center justify-center rounded-md hover:bg-white/[0.06] ${
                  pollDraft.length >= 2 ? "text-accent" : "text-mut hover:text-fg"
                }`}
              >
                <BarChart3 size={16} />
              </button>
            </div>

            {editError && <p className="mt-2 text-[12px] text-danger">{editError}</p>}

            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(false)} className="sk-btn h-9 px-4 text-[12px]">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void saveEdit()}
                disabled={savingEdit || uploadingMedia}
                className="sk-btn sk-btn-accent h-9 px-4 text-[12px]"
              >
                {savingEdit && <Loader2 size={13} className="animate-spin" />}
                Save changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
