"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { Loader2, X } from "lucide-react";
import EmojiPicker, { Theme } from "emoji-picker-react";
import GifPicker from "./GifPicker";
import { ClipIcon, EmojiIcon, VideoIcon } from "./skool-icons";
import { createClient } from "@/utils/supabase/client";
import { descriptionMedia, descriptionText, mediaKind } from "@/lib/description-media";

/* Skool's About description, measured on skool.com/<group>/about.
   Closed: 704x58, page grey, 0.8px #e4e4e4, radius 10, padding 16/32/16/16, copy 16px/400,
   "EDIT" 16px/700 #909090, whole row cursor: pointer.
   Open: 732-wide box (14px bleed each side), 0.8px hairline, radius 10, padding 13; editable
   16px/400; "n / 1000" 13px #909090 in a 732x28 right-aligned row (padding 8px 0); then a 228x48
   row with CANCEL 125x48 (16px/700 #909090) and SAVE 103x48 (16px/700 ink on #f8d481), both
   radius 4, padding 0 32px, uppercase.

   Product-owner addition: an emoji / image / video / GIF toolbar inside the box, using the same
   pickers and buckets the composers use. Media are stored as bare URLs after the prose and rendered
   as blocks by DescriptionBody, so a long URL never breaks the paragraph. Only images and videos are
   accepted — no file attachments.

   The pickers are fixed-position and flip above the toolbar when there isn't room below it, so the
   emoji / GIF panels never run off the bottom of the page. */

const MAX = 1000;
const MAX_MEDIA = 8;
const VIDEO_FILE = /\.(mp4|webm|ogv|mov|m4v)(\?|$)/i;

type Panel = "emoji" | "gif" | "video" | null;

const PANEL_SIZE: Record<Exclude<Panel, null>, { width: number; height: number }> = {
  emoji: { width: 288, height: 370 },
  gif: { width: 281, height: 396 },
  video: { width: 288, height: 260 },
};

export default function AboutDescription({
  communityId,
  initial,
}: {
  communityId: string;
  initial: string | null;
}) {
  const supabase = createClient();
  const router = useRouter();

  const saved = useMemo(
    () => ({ text: descriptionText(initial), media: descriptionMedia(initial).map((item) => item.url) }),
    [initial],
  );

  const [value, setValue] = useState(saved.text);
  const [media, setMedia] = useState<string[]>(saved.media);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(saved.text);
  const [draftMedia, setDraftMedia] = useState<string[]>(saved.media);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [panel, setPanel] = useState<Panel>(null);
  const [panelStyle, setPanelStyle] = useState<CSSProperties>({});
  const [videoUrl, setVideoUrl] = useState("");
  const [pickerTheme, setPickerTheme] = useState<Theme>(Theme.DARK);
  const areaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    area.style.height = "auto";
    area.style.height = `${Math.min(320, Math.max(52, area.scrollHeight))}px`;
  }, [draft, editing]);

  useEffect(() => {
    if (!panel) return;
    const dismiss = () => setPanel(null);
    window.addEventListener("scroll", dismiss, { passive: true, once: true });
    window.addEventListener("resize", dismiss, { once: true });
    return () => {
      window.removeEventListener("scroll", dismiss);
      window.removeEventListener("resize", dismiss);
    };
  }, [panel]);

  const togglePanel = (kind: Exclude<Panel, null>, anchor: HTMLElement | null) => {
    if (panel === kind || !anchor) {
      setPanel(null);
      return;
    }

    const { width, height } = PANEL_SIZE[kind];
    const rect = anchor.getBoundingClientRect();
    const flipUp = window.innerHeight - rect.bottom < height + 16;
    const left = Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - width - 8));

    setPanelStyle({
      position: "fixed",
      left,
      top: flipUp ? Math.max(8, rect.top - height - 8) : rect.bottom + 8,
    });
    if (kind === "emoji") {
      setPickerTheme(document.documentElement.dataset.theme === "light" ? Theme.LIGHT : Theme.DARK);
    }
    setPanel(kind);
    setError("");
  };

  const open = () => {
    setDraft(value);
    setDraftMedia(media);
    setError("");
    setEditing(true);
  };

  const close = () => {
    setDraft(value);
    setDraftMedia(media);
    setError("");
    setPanel(null);
    setEditing(false);
  };

  const addMedia = (url: string) => {
    setDraftMedia((current) => (current.length >= MAX_MEDIA || current.includes(url) ? current : [...current, url]));
  };

  const upload = async (file: File, bucket: "post-images" | "post-videos") => {
    setError("");
    setUploading(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setUploading(false);
      window.location.href = "/login";
      return null;
    }

    const extension = file.name.split(".").pop() ?? (bucket === "post-images" ? "png" : "mp4");
    const path = `${communityId}/${user.id}/about-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
    const { error: uploadError } = await supabase.storage.from(bucket).upload(path, file, { upsert: false });
    setUploading(false);
    if (uploadError) {
      setError(`Upload failed: ${uploadError.message}`);
      return null;
    }
    return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  };

  const pickImages = async (files: File[]) => {
    for (const file of files.slice(0, MAX_MEDIA - draftMedia.length)) {
      const url = await upload(file, "post-images");
      if (url) addMedia(url);
    }
  };

  const pickVideoFile = async (file: File) => {
    const url = await upload(file, "post-videos");
    if (url) {
      addMedia(url);
      setPanel(null);
    }
  };

  const addVideoLink = () => {
    const url = videoUrl.trim();
    if (!url) return;
    if (mediaKind(url) !== "video") {
      setError("That link isn't a YouTube, Loom, Vimeo, Wistia or direct video link.");
      return;
    }
    setError("");
    addMedia(url);
    setVideoUrl("");
    setPanel(null);
  };

  const save = async () => {
    setBusy(true);
    setError("");
    const next = draft.trim().slice(0, MAX);
    const stored = [next, ...draftMedia].filter(Boolean).join("\n");
    const { error: saveError } = await supabase.from("communities").update({ description: stored }).eq("id", communityId);
    setBusy(false);
    if (saveError) {
      setError(saveError.message);
      return;
    }
    setValue(next);
    setMedia(draftMedia);
    setEditing(false);
    router.refresh();
  };

  if (editing) {
    return (
      <div className="mt-4">
        <div className="-mx-[14px]">
          <div className="rounded-[10px] border border-line p-[13px]">
            <textarea
              ref={areaRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value.slice(0, MAX))}
              rows={1}
              autoFocus
              className="block max-h-[320px] min-h-[52px] w-full resize-none bg-transparent text-[16px] leading-6 text-[#e4e4e4] outline-none"
            />

            {draftMedia.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {draftMedia.map((url, index) => (
                  <div
                    key={`${url}-${index}`}
                    className="group relative h-[84px] w-[84px] overflow-hidden rounded-[8px] border border-line bg-ink-2"
                  >
                    {mediaKind(url) === "video" && !VIDEO_FILE.test(url) ? (
                      <span className="flex h-full w-full items-center justify-center text-[11px] font-bold uppercase tracking-wide text-[#909090]">
                        Video
                      </span>
                    ) : mediaKind(url) === "video" ? (
                      <video src={url} muted playsInline className="h-full w-full object-cover" />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={url} alt="" className="h-full w-full object-cover" />
                    )}
                    <button
                      type="button"
                      onClick={() => setDraftMedia((current) => current.filter((item) => item !== url))}
                      aria-label="Remove attachment"
                      className="absolute right-1 top-1 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition-opacity hover:bg-black/80 focus-visible:opacity-100 group-hover:opacity-100"
                    >
                      <X size={13} />
                    </button>
                    {mediaKind(url) === "gif" && (
                      <span className="absolute bottom-1 left-1 rounded-[3px] bg-black/60 px-1 text-[10px] font-bold uppercase text-white">
                        GIF
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="mt-1 flex items-center gap-1">
              <button
                type="button"
                onClick={(event) => togglePanel("emoji", event.currentTarget)}
                aria-label="Add emoji"
                aria-expanded={panel === "emoji"}
                className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#909090] hover:bg-white/[0.07] hover:text-fg ${
                  panel === "emoji" ? "text-fg" : ""
                }`}
              >
                <EmojiIcon size={18} />
              </button>

              <label
                aria-label="Add image"
                className={`flex h-9 w-9 items-center justify-center rounded-full text-[#909090] hover:bg-white/[0.07] hover:text-fg ${
                  uploading || draftMedia.length >= MAX_MEDIA ? "cursor-not-allowed opacity-50" : "cursor-pointer"
                }`}
              >
                {uploading ? <Loader2 size={17} className="animate-spin" /> : <ClipIcon size={17} />}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  disabled={uploading || draftMedia.length >= MAX_MEDIA}
                  onChange={(event) => {
                    const picked = Array.from(event.target.files ?? []);
                    event.target.value = "";
                    if (picked.length) void pickImages(picked);
                  }}
                />
              </label>

              <button
                type="button"
                onClick={(event) => togglePanel("video", event.currentTarget)}
                aria-label="Add video"
                aria-expanded={panel === "video"}
                disabled={draftMedia.length >= MAX_MEDIA}
                className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#909090] hover:bg-white/[0.07] hover:text-fg disabled:cursor-not-allowed disabled:opacity-50 ${
                  panel === "video" ? "text-fg" : ""
                }`}
              >
                <VideoIcon size={17} />
              </button>

              <button
                type="button"
                onClick={(event) => togglePanel("gif", event.currentTarget)}
                aria-label="Add gif"
                aria-expanded={panel === "gif"}
                className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#909090] hover:bg-white/[0.07] hover:text-fg ${
                  panel === "gif" ? "text-fg" : ""
                }`}
              >
                <span className="text-[11px] font-extrabold leading-none tracking-tight">GIF</span>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end pt-2 text-[13px] leading-5 text-[#909090]">
            {error && <span className="mr-auto px-3 text-[#e74c3c]">{error}</span>}
            <span>
              {draft.length} / {MAX}
            </span>
          </div>

          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={close}
              className="flex h-12 cursor-pointer items-center justify-center rounded-[4px] px-8 text-[16px] font-bold uppercase text-[#909090] hover:text-fg"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void save()}
              disabled={busy || uploading}
              className="flex h-12 cursor-pointer items-center justify-center rounded-[4px] bg-orange px-8 text-[16px] font-bold uppercase text-[#202124] hover:bg-orange-hover disabled:opacity-60"
            >
              Save
            </button>
          </div>
        </div>

        {panel === "emoji" && (
          <div style={panelStyle} className="z-[90] overflow-hidden rounded-lg shadow-[0_4px_8.4px_rgba(0,0,0,0.35)]">
            <EmojiPicker
              theme={pickerTheme}
              width={PANEL_SIZE.emoji.width}
              height={PANEL_SIZE.emoji.height}
              lazyLoadEmojis
              previewConfig={{ showPreview: false }}
              onEmojiClick={(emoji) => {
                setDraft((current) => current + emoji.emoji);
                setPanel(null);
              }}
            />
          </div>
        )}

        {panel === "gif" && (
          <div style={panelStyle} className="z-[90]">
            <GifPicker
              onPick={(url) => {
                addMedia(url);
                setPanel(null);
              }}
            />
          </div>
        )}

        {panel === "video" && (
          <div
            style={panelStyle}
            className="z-[90] w-[288px] rounded-[10px] border-[0.8px] border-line bg-surface-2 p-4 shadow-[0_4px_8.4px_rgba(0,0,0,0.35)]"
          >
            <p className="text-[16px] font-bold leading-6 text-fg">Add a video</p>

            <input
              value={videoUrl}
              onChange={(event) => setVideoUrl(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") addVideoLink();
              }}
              placeholder="Paste a video link"
              className="mt-2 h-11 w-full rounded-[4px] border border-line bg-transparent px-3 text-[15px] text-fg outline-none placeholder:text-dim focus:border-mut"
            />
            <button
              type="button"
              onClick={addVideoLink}
              disabled={!videoUrl.trim()}
              className="mt-2 h-10 w-full cursor-pointer rounded-[4px] bg-orange text-[15px] font-bold uppercase text-[#202124] hover:bg-orange-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              Add link
            </button>

            <div className="my-3 flex items-center gap-2 text-[13px] text-[#909090]">
              <span className="h-px flex-1 bg-line" />
              or
              <span className="h-px flex-1 bg-line" />
            </div>

            <label
              className={`flex h-10 w-full items-center justify-center gap-2 rounded-[4px] border-[0.8px] border-line text-[15px] font-bold uppercase text-fg hover:bg-white/[0.04] ${
                uploading ? "cursor-wait opacity-60" : "cursor-pointer"
              }`}
            >
              {uploading ? <Loader2 size={16} className="animate-spin" /> : <VideoIcon size={16} />}
              Upload a video
              <input
                type="file"
                accept="video/*"
                className="hidden"
                disabled={uploading}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) void pickVideoFile(file);
                }}
              />
            </label>
          </div>
        )}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={open}
      className="mt-4 flex w-full cursor-pointer items-center justify-between rounded-[10px] border border-line bg-ink py-4 pl-4 pr-8 text-left"
    >
      <span className="min-w-0 truncate text-[16px] leading-6 text-[#e4e4e4]">
        {value || "Tell people what's inside and why they should join..."}
      </span>
      <span className="shrink-0 pl-4 text-[16px] font-bold text-[#909090]">EDIT</span>
    </button>
  );
}
