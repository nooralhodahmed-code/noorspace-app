"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Maximize2, Plus, X } from "lucide-react";
import EmojiPicker, { Theme } from "emoji-picker-react";
import GifPicker from "./GifPicker";
import { ChevronIcon, ClipIcon, EmojiIcon, LinkIcon, PollIcon, VideoIcon } from "./skool-icons";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { initialsFrom, type CommunityCategory } from "@/lib/format";
import { friendlyDbError } from "@/lib/errors";

type Props = {
  communityId: string;
  communityName: string;
  communityLabel?: string;
  categories?: CommunityCategory[];
  level: number;
  pointsToNext: number;
  minLevel: number;
  viewer: { name: string; avatar_url: string | null };
};

export default function ComposerGate({
  communityId,
  communityName,
  communityLabel,
  categories = [],
  level,
  pointsToNext,
  minLevel,
  viewer,
}: Props) {
  const router = useRouter();
  const supabase = createClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [categoryId, setCategoryId] = useState<string>("");
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [videoOpen, setVideoOpen] = useState(false);
  const [videoUrl, setVideoUrl] = useState("");
  const [pollOpen, setPollOpen] = useState(false);
  const [pollOptions, setPollOptions] = useState<string[]>(["", "", ""]);
  const [error, setError] = useState("");
  const [posting, setPosting] = useState(false);
  const [images, setImages] = useState<string[]>([]);
  const [attachments, setAttachments] = useState<Array<{ name: string; url: string; size?: number }>>([]);
  const [gifOpen, setGifOpen] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkLabel, setLinkLabel] = useState("");
  const [uploading, setUploading] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const id = window.requestAnimationFrame(() => bodyRef.current?.focus());
    return () => window.cancelAnimationFrame(id);
  }, [open]);

  // The "Write your first post" row in Skool's setup card opens the composer on the page.
  useEffect(() => {
    const openComposer = () => setOpen(true);
    window.addEventListener("noorspace:compose", openComposer);
    return () => window.removeEventListener("noorspace:compose", openComposer);
  }, []);

  const uploadImages = async (files: File[]) => {
    setError("");
    setUploading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setUploading(false);
      window.location.href = "/login";
      return;
    }

    const next: string[] = [];
    for (const file of files.slice(0, 4 - images.length)) {
      const extension = file.name.split(".").pop() ?? "png";
      const path = `${communityId}/${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
      const { error: uploadError } = await supabase.storage.from("post-images").upload(path, file, { upsert: false });
      if (uploadError) {
        setError(`Upload failed: ${uploadError.message}`);
        continue;
      }
      const { data } = supabase.storage.from("post-images").getPublicUrl(path);
      next.push(data.publicUrl);
    }

    setImages((current) => [...current, ...next].slice(0, 4));
    setUploading(false);
  };

  // Posting is open to every joined member; only the owner's own level rule can lock it.
  const locked = minLevel > 0 && level < minLevel;
  const selectedCategory = categories.find((category) => category.id === categoryId) ?? null;

  const uploadAttachments = async (files: File[]) => {
    setError("");
    setUploading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setUploading(false);
      window.location.href = "/login";
      return;
    }

    const next: Array<{ name: string; url: string; size?: number }> = [];
    for (const file of files.slice(0, 5 - attachments.length)) {
      const safeName = file.name.replace(/[^\w.\-]+/g, "_");
      const path = `${communityId}/${user.id}/files/${Date.now()}-${safeName}`;
      const { error: uploadError } = await supabase.storage.from("post-files").upload(path, file, { upsert: false });
      if (uploadError) {
        setError(`Upload failed: ${uploadError.message}`);
        continue;
      }
      const { data } = supabase.storage.from("post-files").getPublicUrl(path);
      next.push({ name: file.name, url: data.publicUrl, size: file.size });
    }

    setAttachments((current) => [...current, ...next].slice(0, 5));
    setUploading(false);
  };

  const uploadVideo = async (file: File) => {
    setError("");
    setUploading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setUploading(false);
      window.location.href = "/login";
      return;
    }

    const extension = file.name.split(".").pop() ?? "mp4";
    const path = `${communityId}/${user.id}/video-${Date.now()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from("post-videos").upload(path, file, { upsert: false });

    if (uploadError) {
      setError(`Video upload failed: ${uploadError.message}`);
      setUploading(false);
      return;
    }

    const { data } = supabase.storage.from("post-videos").getPublicUrl(path);
    setVideoUrl(data.publicUrl);
    setUploading(false);
  };

  const uploadMixed = async (files: File[]) => {
    const imageFiles = files.filter((file) => file.type.startsWith("image/"));
    const otherFiles = files.filter((file) => !file.type.startsWith("image/"));
    if (imageFiles.length) await uploadImages(imageFiles);
    if (otherFiles.length) await uploadAttachments(otherFiles);
  };

  const insertLink = () => {
    const url = linkUrl.trim();
    if (!/^https?:\/\/\S+$/.test(url)) {
      setError("Enter a full link starting with http:// or https://");
      return;
    }
    const label = linkLabel.trim() || url;
    setContent((value) => `${value}${value && !value.endsWith(" ") ? " " : ""}[${label}](${url})`);    setLinkOpen(false);
    setLinkUrl("");
    setLinkLabel("");
    setError("");
  };

  const submit = async () => {
    const options = pollOptions.map((label) => label.trim()).filter(Boolean);
    if (!content.trim() && images.length === 0 && !videoUrl.trim() && options.length < 2) return;
    setPosting(true);
    setError("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      window.location.href = "/login";
      return;
    }

    const { error: insertError } = await supabase.from("posts").insert({
      community_id: communityId,
      author_id: user.id,
      title: title.trim() || null,
      content: content.trim(),
      status: "published",
      type: "post",
      category_id: categoryId || null,
      video_url: videoUrl.trim() || null,
      attachments: attachments.length > 0 ? attachments : null,
      poll:
        options.length >= 2
          ? {
              options: options.map((label) => ({
                id: (globalThis.crypto?.randomUUID?.() ?? String(Date.now() + Math.random())).replace(/-/g, "").slice(0, 12),
                label,
              })),
            }
          : null,
      image_urls: images.length > 0 ? images : null,
    });

    if (insertError) {
      setError(friendlyDbError(insertError.message));
      setPosting(false);
      return;
    }

    setContent("");
    setTitle("");
    setCategoryId("");
    setImages([]);
    setAttachments([]);
    setVideoUrl("");
    setVideoOpen(false);
    setPollOptions(["", "", ""]);
    setPollOpen(false);
    setPosting(false);
    setOpen(false);
    router.refresh();
  };

  return (
    <>
      {!open && (
        <div className="rounded-[10px] bg-surface-2 px-4 py-4">
          <button type="button" onClick={() => setOpen(true)} className="flex w-full items-center gap-3 text-left">
            <span className="flex h-[25px] w-[25px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#df1a1a] avatar-shell text-[10px] font-bold text-[#ffffff]">
              {viewer.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={viewer.avatar_url} alt="" className="h-full w-full object-cover" />
              ) : (
                initialsFrom(viewer.name)
              )}
            </span>
            <span className="text-[16px] text-dim">Write something</span>
          </button>
        </div>
      )}

      {open && (
        <div className="rounded-[10px] bg-surface-2 px-4 pb-2 pt-4">
            {locked ? (
              <>
                <h2 className="text-[22px] font-bold text-white">Posting unlocks at Level {minLevel}</h2>
                <p className="mt-3 text-[15px] leading-6 text-mut">
                  You need <strong className="text-white">{pointsToNext} points</strong> to post in this community. Help
                  people out in the comments. When they like your comment, you&apos;ll get a point.
                </p>
                <p className="mt-2 text-[15px] leading-6 text-mut">
                  <strong className="text-white">{pointsToNext} points</strong> unlocks posts.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    window.location.href = `/${communityName}/-/leaderboards`;
                  }}
                  className="sk-btn mt-6 w-full"
                >
                  Check level on leaderboards
                </button>
              </>
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <span className="flex h-[25px] w-[25px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#df1a1a] avatar-shell text-[10px] font-bold text-[#ffffff]">
                    {viewer.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={viewer.avatar_url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      initialsFrom(viewer.name)
                    )}
                  </span>
                  <p className="text-[14px] leading-5 text-mut">
                    <span className="font-medium text-fg">{viewer.name}</span> posting in{" "}
                    <span className="font-medium text-fg">{communityLabel ?? communityName}</span>
                  </p>
                </div>

                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Title"
                  className="mt-4 w-full bg-transparent pt-2 text-[23px] font-bold leading-[35px] text-fg outline-none placeholder:text-dim"
                />

                <textarea
                  ref={bodyRef}
                  value={content}
                  onChange={(event) => setContent(event.target.value)}
                  rows={3}
                  placeholder="Write something..."
                  className="mt-1 min-h-[80px] w-full resize-none bg-transparent text-[16px] leading-[26px] text-fg outline-none placeholder:text-dim"
                />

                {error && <p className="mt-2 text-[13px] text-red-300">{error}</p>}

                {(images.length > 0 || attachments.length > 0) && (
                  <div className="mt-3 flex flex-wrap gap-4">
                    {images.map((src) => (
                      <div
                        key={src}
                        className="relative h-[210px] w-[210px] overflow-hidden rounded-[10px] border border-[#444]"
                        style={{ backgroundImage: `url(${src})`, backgroundSize: "cover", backgroundPosition: "center" }}
                      >
                        <a
                          href={src}
                          target="_blank"
                          rel="noreferrer"
                          aria-label="Expand image"
                          className="absolute left-1 top-1 flex h-10 w-10 items-center justify-center rounded-full bg-[#333] text-fg hover:bg-[#3d3d3d]"
                        >
                          <Maximize2 size={16} />
                        </a>
                        <button
                          type="button"
                          onClick={() => setImages((current) => current.filter((item) => item !== src))}
                          aria-label="Remove image"
                          className="absolute right-1 top-1 flex h-10 w-10 items-center justify-center rounded-full bg-[#333] text-fg hover:bg-[#3d3d3d]"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ))}

                    {attachments.map((file) => (
                      <div
                        key={file.url}
                        className="relative flex h-[210px] w-[210px] flex-col items-center justify-center gap-2 overflow-hidden rounded-[10px] border border-[#444] bg-[#2f2f2f] p-4 text-center"
                      >
                        <a
                          href={file.url}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Open ${file.name}`}
                          className="absolute left-1 top-1 flex h-10 w-10 items-center justify-center rounded-full bg-[#333] text-fg hover:bg-[#3d3d3d]"
                        >
                          <Maximize2 size={16} />
                        </a>
                        <button
                          type="button"
                          onClick={() => setAttachments((current) => current.filter((item) => item.url !== file.url))}
                          aria-label={`Remove ${file.name}`}
                          className="absolute right-1 top-1 flex h-10 w-10 items-center justify-center rounded-full bg-[#333] text-fg hover:bg-[#3d3d3d]"
                        >
                          <X size={16} />
                        </button>
                        <ClipIcon size={26} className="text-mut" />
                        <span className="line-clamp-3 break-all text-[13px] leading-[18px] text-fg">{file.name}</span>
                        <span className="text-[11px] text-dim">
                          {file.size ? `${Math.max(1, Math.round(file.size / 1024))} KB` : ""}
                        </span>
                      </div>
                    ))}

                    {images.length + attachments.length < 4 && (
                      <label
                        aria-label="Add image or file"
                        className="flex h-[210px] w-[210px] cursor-pointer items-center justify-center rounded-[10px] border-2 border-dashed border-[#444] text-mut hover:border-[#5a5a5a] hover:text-fg"
                      >
                        {uploading ? <Loader2 size={30} className="animate-spin" /> : <Plus size={34} strokeWidth={1.4} />}
                        <input
                          type="file"
                          accept="*"
                          multiple
                          className="hidden"
                          disabled={uploading}
                          onChange={(event) => {
                            const picked = Array.from(event.target.files ?? []);
                            event.target.value = "";
                            if (picked.length) void uploadMixed(picked);
                          }}
                        />
                      </label>
                    )}
                  </div>
                )}

                {pollOpen && (
                  <div className="mt-3 rounded-lg border border-[#444] p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-bold text-fg">Poll</span>
                      <button
                        type="button"
                        onClick={() => {
                          setPollOpen(false);
                          setPollOptions(["", "", ""]);
                        }}
                        className="text-[13px] text-[#909090] hover:text-fg"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="mt-3 space-y-2">
                      {pollOptions.map((option, index) => (
                        <div key={index} className="flex items-center gap-2">
                          <input
                            value={option}
                            onChange={(event) =>
                              setPollOptions((current) =>
                                current.map((item, position) => (position === index ? event.target.value : item))
                              )
                            }
                            placeholder={`Option ${index + 1}`}
                            className="h-[52px] min-w-0 flex-1 rounded-[4px] border border-[#3f3f3f] bg-transparent px-[14px] text-[16px] text-fg outline-none placeholder:text-dim focus:border-white/30"
                          />
                          <button
                            type="button"
                            onClick={() => setPollOptions((current) => current.filter((_, position) => position !== index))}
                            aria-label={`Remove option ${index + 1}`}
                            className="flex h-10 w-10 items-center justify-center rounded text-dim hover:bg-white/[0.06] hover:text-fg"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      ))}
                      {pollOptions.length < 6 && (
                        <button
                          type="button"
                          onClick={() => setPollOptions((current) => [...current, ""])}
                          className="h-[60px] w-full max-w-[227px] rounded-[4px] border border-[#3f3f3f] text-[13px] font-bold uppercase tracking-[1px] text-mut hover:text-fg"
                        >
                          Add option
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-2 sm:flex-nowrap">
                  <label
                    aria-label="Attach image or file"
                    className="group relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-mut hover:bg-white/[0.07] hover:text-fg"
                  >
                    {uploading ? <Loader2 size={17} className="animate-spin" /> : <ClipIcon size={17} />}
                    <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#2b2b2b] px-2 py-1 text-[12px] text-fg opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                      Add file
                    </span>
                    <input
                      type="file"
                      accept="*"
                      multiple
                      className="hidden"
                      disabled={uploading}
                      onChange={(event) => {
                        const picked = Array.from(event.target.files ?? []);
                        event.target.value = "";
                        if (picked.length) void uploadMixed(picked);
                      }}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      setLinkUrl("");
                      setLinkLabel("");
                      setLinkOpen(true);
                    }}
                    aria-label="Add link"
                    className="group relative flex h-10 w-10 items-center justify-center rounded-full text-mut hover:bg-white/[0.07] hover:text-fg"
                  >
                    <LinkIcon size={17} />
                    <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#2b2b2b] px-2 py-1 text-[12px] text-fg opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                      Add link
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setVideoOpen(true)}
                    aria-label="Add video"
                    className={`group relative flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/[0.07] ${
                      videoUrl ? "text-accent" : "text-mut hover:text-fg"
                    }`}
                  >
                    <VideoIcon size={17} />
                    <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#2b2b2b] px-2 py-1 text-[12px] text-fg opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                      Add video
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPollOpen((value) => !value)}
                    aria-label={pollOpen ? "Remove poll" : "Add poll"}
                    className={`group relative flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/[0.07] ${
                      pollOpen ? "text-accent" : "text-mut hover:text-fg"
                    }`}
                  >
                    <PollIcon size={17} />
                    <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#2b2b2b] px-2 py-1 text-[12px] text-fg opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                      {pollOpen ? "Remove poll" : "Add poll"}
                    </span>
                  </button>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setEmojiOpen((value) => !value)}
                      aria-label="Add emoji"
                      className="group flex h-10 w-10 items-center justify-center rounded-full text-mut hover:bg-white/[0.07] hover:text-fg"
                    >
                      <EmojiIcon size={17} />
                      <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#2b2b2b] px-2 py-1 text-[12px] text-fg opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                        Add emoji
                      </span>
                    </button>
                    {emojiOpen && (
                      <div className="fixed left-1/2 top-1/2 z-[60] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-lg shadow-[0_4px_8.4px_rgba(0,0,0,0.75)] sm:absolute sm:left-auto sm:right-0 sm:top-[44px] sm:translate-x-0 sm:translate-y-0">
                        <EmojiPicker
                          theme={Theme.DARK}
                          width={288}
                          height={370}
                          lazyLoadEmojis
                          previewConfig={{ showPreview: false }}
                          onEmojiClick={(emoji) => {
                            setContent((value) => value + emoji.emoji);
                            setEmojiOpen(false);
                          }}
                        />
                      </div>
                    )}
                  </div>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setGifOpen((value) => !value)}
                      aria-label="Add gif"
                      className="group flex h-10 w-10 items-center justify-center rounded-full text-mut hover:bg-white/[0.07] hover:text-fg"
                    >
                      <span className="flex h-[17px] w-[17px] items-center justify-center text-[10px] font-extrabold leading-none tracking-tight">
                        GIF
                      </span>
                      <span className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#2b2b2b] px-2 py-1 text-[12px] text-fg opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                        Add gif
                      </span>
                    </button>
                    {gifOpen && (
                      <div className="fixed left-1/2 top-1/2 z-[60] -translate-x-1/2 -translate-y-1/2 sm:absolute sm:left-auto sm:right-0 sm:top-[44px] sm:translate-x-0 sm:translate-y-0">
                        <GifPicker
                          onPick={(url) => {
                            setImages((current) => [...current, url].slice(0, 4));
                            setGifOpen(false);
                          }}
                        />
                      </div>
                    )}
                  </div>

                  <div className="relative ml-1">
                    <button
                      type="button"
                      onClick={() => setCategoryOpen((value) => !value)}
                      className="flex h-10 w-[165px] items-center justify-between rounded-[33px] bg-[#333] pl-4 pr-3 text-[13px] text-[#909090] hover:text-fg"
                    >
                      <span className="truncate">
                        {selectedCategory ? (
                          <span className="text-fg">
                            {selectedCategory.emoji ? `${selectedCategory.emoji} ` : ""}
                            {selectedCategory.name}
                          </span>
                        ) : (
                          "Select a category"
                        )}
                      </span>
                      {categoryOpen ? <ChevronIcon size={10} className="rotate-180" /> : <ChevronIcon size={10} />}
                    </button>
                    {categoryOpen && (
                      <div className="absolute right-0 top-[44px] z-30 max-h-[500px] w-[194px] overflow-y-auto rounded-[10px] bg-[#333] py-4 shadow-[0_4px_8.4px_rgba(0,0,0,0.75)]">
                        {categories.length === 0 && (
                          <p className="px-[15px] py-2 text-[16px] text-dim">No categories yet.</p>
                        )}
                        {categories.map((category) => (
                          <button
                            key={category.id}
                            type="button"
                            onClick={() => {
                              setCategoryId(category.id);
                              setCategoryOpen(false);
                            }}
                            className={`flex h-[52px] w-full items-center gap-2 px-[15px] text-left text-[16px] hover:bg-white/[0.06] ${
                              categoryId === category.id ? "text-accent" : "text-fg"
                            }`}
                          >
                            <span>{category.emoji ?? "•"}</span>
                            <span className="truncate">{category.name}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="ml-auto flex w-full items-center justify-end sm:w-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        setCategoryOpen(false);
                        setEmojiOpen(false);
                        setGifOpen(false);
                        setPollOpen(false);
                        setVideoUrl("");
                      }}
                      className="flex h-10 w-[117px] items-center justify-center rounded-[4px] text-[16px] font-bold uppercase text-[#909090] hover:text-fg"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={submit}
                      disabled={
                        posting ||
                        uploading ||
                        (!title.trim() &&
                          !content.trim() &&
                          images.length === 0 &&
                          attachments.length === 0 &&
                          !videoUrl.trim() &&
                          pollOptions.filter((option) => option.trim()).length < 2)
                      }
                      className={`flex h-10 w-[106px] items-center justify-center gap-2 rounded-[4px] text-[16px] font-bold uppercase ${
                        posting ||
                        uploading ||
                        (!title.trim() &&
                          !content.trim() &&
                          images.length === 0 &&
                          attachments.length === 0 &&
                          !videoUrl.trim() &&
                          pollOptions.filter((option) => option.trim()).length < 2)
                          ? "cursor-not-allowed bg-[#444] text-[#909090]"
                          : "bg-orange text-[#222222] hover:brightness-[0.97]"
                      }`}
                    >
                      {posting && <Loader2 size={15} className="animate-spin" />}
                      Post
                    </button>
                  </div>
                </div>

                {error && <p className="mt-2 pb-1 text-[13px] text-red-300">{error}</p>}
              </>
            )}
        </div>
      )}

      {open && linkOpen && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setLinkOpen(false)} />
          <div className="relative w-full max-w-[454px] rounded-lg bg-surface-2 px-[33px] pb-6 pt-[45px]">
            <h2 className="text-[23px] font-bold leading-[35px] text-fg">Add link</h2>
            <input
              autoFocus
              value={linkUrl}
              onChange={(event) => setLinkUrl(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") insertLink();
              }}
              placeholder="Enter a URL"
              className="mt-4 h-[52px] w-full rounded-[4px] border border-[#3f3f3f] bg-transparent px-[14px] text-[16px] text-fg outline-none placeholder:text-dim focus:border-white/40"
            />
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setLinkOpen(false)}
                className="h-12 rounded-[4px] px-8 text-[16px] font-bold uppercase text-[#909090] hover:text-fg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={insertLink}
                className="h-12 w-[99px] rounded-[4px] bg-orange-hover text-[16px] font-bold uppercase text-[#222222] hover:brightness-[0.97]"
              >
                Link
              </button>
            </div>
          </div>
        </div>
      )}

      {open && videoOpen && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setVideoOpen(false)} />
          <div className="relative w-full max-w-[454px] rounded-lg bg-surface-2 px-[33px] pb-6 pt-[45px]">
            <h2 className="text-[23px] font-bold leading-[35px] text-fg">Add video</h2>
            <div className="relative mt-4">
              <VideoIcon size={18} className="pointer-events-none absolute left-[14px] top-1/2 -translate-y-1/2 text-mut" />
              <input
                value={videoUrl}
                onChange={(event) => setVideoUrl(event.target.value)}
                placeholder="YouTube, Loom, Vimeo, or Wistia link"
                className="h-[52px] w-full rounded-[4px] border border-[#3f3f3f] bg-transparent pl-[45px] pr-[14px] text-[16px] text-fg outline-none placeholder:text-dim focus:border-white/40"
              />
            </div>
            <label className="mt-[26px] flex h-[163px] w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-[10px] border-2 border-dashed border-[#909090] text-[16px] text-[#909090] hover:border-white/60 hover:text-mut">
              {uploading ? <Loader2 size={26} className="animate-spin" /> : <VideoIcon size={26} />}
              <span>Drag and drop video here</span>
              <span className="text-[13px] underline">or select file</span>
              <input
                type="file"
                accept="video/*"
                className="hidden"
                disabled={uploading}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) void uploadVideo(file);
                }}
              />
            </label>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setVideoOpen(false);
                  setVideoUrl("");
                }}
                className="h-12 rounded-[4px] px-8 text-[16px] font-bold uppercase text-[#909090] hover:text-fg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => setVideoOpen(false)}
                disabled={!videoUrl.trim()}
                className={`h-12 rounded-[4px] px-6 text-[16px] font-bold uppercase ${
                  videoUrl.trim()
                    ? "bg-orange-hover text-[#222222] hover:brightness-[0.97]"
                    : "cursor-not-allowed bg-[#444] text-[#909090]"
                }`}
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
