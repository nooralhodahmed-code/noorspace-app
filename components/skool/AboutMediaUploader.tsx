"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { videoEmbedUrl } from "@/lib/video";

/* Skool's landing-page dropzone and "Add media" dialog, measured on skool.com/<group>/about.
   Dropzone: 704x397, page-grey, 2.8px dotted #e4e4e4, radius 10, 20px/700 #909090 title,
   16px #909090 subtitle, 258x48 gold #f8d481 button (hover #f1d07c); the panel is a pointer.
   Dialog: 454x595 white, radius 10, 0.8px #e4e4e4, padding 32, title 23px/700, body 16px/400
   #202124, "Upload Image" 180x48 (0.8px border, radius 4, 16px/700 #909090), "Or, add a video.",
   355x52 link field, 388x163 video dropzone, Cancel 125x48 #909090, Add 96x48 #f8d481. */

const isVideo = (url: string) => /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url);

export default function AboutMediaUploader({
  communityId,
  initialMedia,
  initialVideo,
}: {
  communityId: string;
  initialMedia: string[];
  initialVideo: string | null;
}) {
  const supabase = createClient();
  const router = useRouter();
  const imageInput = useRef<HTMLInputElement | null>(null);
  const videoInput = useRef<HTMLInputElement | null>(null);

  const [media, setMedia] = useState<string[]>(initialMedia);
  const [videoUrl, setVideoUrl] = useState(initialVideo ?? "");
  const [draft, setDraft] = useState<{ images: string[]; video: string }>({ images: [], video: "" });
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const uploadImages = async (files: File[]) => {
    if (files.length === 0) return;
    setBusy(true);
    setError("");
    const uploaded: string[] = [];

    for (const file of files) {
      const extension = file.name.split(".").pop() ?? "bin";
      const path = `${communityId}/media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${extension}`;
      const { error: uploadError } = await supabase.storage.from("community-media").upload(path, file, { upsert: false });
      if (uploadError) {
        setError(uploadError.message);
        break;
      }
      uploaded.push(supabase.storage.from("community-media").getPublicUrl(path).data.publicUrl);
    }

    setBusy(false);
    if (uploaded.length > 0) setDraft((current) => ({ ...current, images: [...current.images, ...uploaded] }));
  };

  const uploadVideoFile = async (file: File) => {
    setBusy(true);
    setError("");
    const extension = file.name.split(".").pop() ?? "mp4";
    const path = `${communityId}/video-${Date.now()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from("community-media").upload(path, file, { upsert: false });
    setBusy(false);
    if (uploadError) {
      setError(uploadError.message);
      return;
    }
    setDraft((current) => ({ ...current, video: supabase.storage.from("community-media").getPublicUrl(path).data.publicUrl }));
  };

  const resetDraft = async () => {
    if (draft.images.length > 0) {
      const paths = draft.images.map((url) => decodeURIComponent(url.split("/community-media/")[1] ?? "")).filter(Boolean);
      if (paths.length > 0) await supabase.storage.from("community-media").remove(paths);
    }
    setDraft({ images: [], video: "" });
    setOpen(false);
    setError("");
  };

  const commit = async () => {
    setBusy(true);
    setError("");
    const nextMedia = [...media, ...draft.images].slice(0, 8);
    const nextVideo = draft.video || videoUrl;
    const { error: saveError } = await supabase
      .from("communities")
      .update({ media_urls: nextMedia, landing_video_url: nextVideo || null })
      .eq("id", communityId);
    setBusy(false);
    if (saveError) {
      setError(saveError.message);
      return;
    }
    setMedia(nextMedia);
    setVideoUrl(nextVideo);
    setDraft({ images: [], video: "" });
    setOpen(false);
    router.refresh();
  };

  const remove = async (url: string) => {
    const next = media.filter((item) => item !== url);
    setMedia(next);
    const path = url.split("/community-media/")[1];
    if (path) await supabase.storage.from("community-media").remove([decodeURIComponent(path)]);
    await supabase.from("communities").update({ media_urls: next }).eq("id", communityId);
    router.refresh();
  };

  return (
    <div className="mt-6">
      <div
        role="button"
        tabIndex={0}
        onClick={() => setOpen(true)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") setOpen(true);
        }}
        className="group flex min-h-[397px] cursor-pointer flex-col items-center justify-center gap-4 rounded-[10px] border-[2.8px] border-dotted border-line bg-ink px-4 py-6 text-center"
      >
        <span className="block text-[20px] font-bold leading-[30px] text-[#909090]">This is your landing page</span>
        <span className="block max-w-[365px] text-[16px] leading-6 text-[#909090]">
          Show people what&apos;s inside and why they should join
        </span>
        <span className="mt-2 flex h-12 w-[258px] max-w-full cursor-pointer items-center justify-center rounded-[4px] bg-orange text-[16px] font-bold uppercase text-[#202124] transition-colors group-hover:bg-orange-hover">
          Upload images / videos
        </span>
      </div>

      {media.length > 0 && (
        <div className="mt-4 flex gap-2 overflow-x-auto">
          {media.map((url) => (
            <div key={url} className="group relative h-[90px] w-[90px] shrink-0 overflow-hidden rounded-[10px] bg-surface-3">
              {isVideo(url) ? (
                <video src={url} className="h-full w-full object-cover" muted playsInline />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={url} alt="" className="h-full w-full object-cover" />
              )}
              <button
                type="button"
                onClick={() => void remove(url)}
                aria-label="Remove media"
                className="absolute right-1 top-1 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-black/60 text-[#ffffff] opacity-0 transition-opacity group-hover:opacity-100"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/50 p-4" onClick={() => void resetDraft()}>
          <div
            onClick={(event) => event.stopPropagation()}
            className="w-[454px] max-w-full rounded-[10px] border border-line bg-surface p-8 shadow-[0_1px_2px_rgba(60,64,67,0.32),0_2px_6px_rgba(60,64,67,0.15),0_1px_8px_rgba(0,0,0,0.1)]"
          >
            <h2 className="mb-4 text-[23px] font-bold leading-[35px] text-[#202124]">Add media</h2>

            <p className="mb-4 text-[16px] leading-6 text-[#202124]">Upload an image (1400 x 790 recommended).</p>
            <button
              type="button"
              onClick={() => imageInput.current?.click()}
              className="mb-8 flex h-12 w-[180px] cursor-pointer items-center justify-center rounded-[4px] border border-line bg-surface text-[16px] font-bold text-[#909090] hover:text-fg"
            >
              {busy ? "Uploading…" : "Upload Image"}
            </button>
            <input
              ref={imageInput}
              type="file"
              accept="image/png,image/gif,image/jpeg"
              multiple
              className="hidden"
              onChange={(event) => {
                const files = Array.from(event.target.files ?? []);
                event.target.value = "";
                void uploadImages(files);
              }}
            />

            {draft.images.length > 0 && (
              <div className="mb-6 flex flex-wrap gap-2">
                {draft.images.map((url) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={url} src={url} alt="" className="h-[70px] w-[70px] rounded-[8px] object-cover" />
                ))}
              </div>
            )}

            <p className="mb-4 text-[16px] leading-6 text-[#202124]">Or, add a video.</p>

            <div className="flex h-[52px] items-center gap-3 rounded-[4px] border border-line px-4">
              <svg viewBox="0 0 17 17" width="17" height="17" fill="currentColor" className="shrink-0 text-[#909090]" aria-hidden="true">
                <path d="M3.39113 13.7013C2.3029 12.6131 2.3029 10.8439 3.39113 9.75569L5.93672 7.2101L4.72756 6.00095L2.18198 8.54654C0.425527 10.303 0.425527 13.154 2.18198 14.9105C3.93843 16.6669 6.78949 16.6669 8.54594 14.9105L11.0915 12.3649L9.88237 11.1558L7.33679 13.7013C6.24855 14.7896 4.47937 14.7896 3.39113 13.7013ZM6.63675 11.7285L11.7279 6.63735L10.4551 5.36456L5.36396 10.4557L6.63675 11.7285ZM8.54594 2.18257L6.00036 4.72816L7.20951 5.93731L9.75509 3.39173C10.8433 2.30349 12.6125 2.30349 13.7007 3.39173C14.789 4.47996 14.789 6.24915 13.7007 7.33738L11.1552 9.88297L12.3643 11.0921L14.9099 8.54654C16.6664 6.79008 16.6664 3.93903 14.9099 2.18257C13.1534 0.426121 10.3024 0.426122 8.54594 2.18257Z" />
              </svg>
              <input
                value={draft.video && !isVideo(draft.video) ? draft.video : ""}
                onChange={(event) => setDraft((current) => ({ ...current, video: event.target.value }))}
                placeholder="YouTube, Loom, Vimeo, or Wistia link"
                className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-[#202124] outline-none placeholder:text-[#909090]"
              />
            </div>

            <label className="mt-4 flex h-[163px] cursor-pointer flex-col items-center justify-center gap-2 rounded-[4px] border border-dashed border-line text-[16px] text-[#202124] hover:border-[#909090]">
              <svg viewBox="0 0 27 27" width="27" height="27" fill="currentColor" className="text-[#909090]" aria-hidden="true">
                <path d="M20.5583 9.48713C20.9149 9.84376 21.0938 10.1138 21.0938 10.3826C21.0938 10.6515 20.9149 10.9204 20.5583 11.277C20.2017 11.6348 19.9328 11.8125 19.6639 11.8125C19.3939 11.8125 19.1251 11.6336 18.7684 11.277L17.2474 9.75601L15.7264 8.23501C15.4789 7.98751 15.2393 7.91213 15.0604 7.98638C14.8827 8.06063 14.7657 8.28338 14.7657 8.63213V17.2969C14.7657 17.8031 14.7027 18.1193 14.5126 18.3094C14.3224 18.4995 14.0063 18.5625 13.5001 18.5625C12.9938 18.5625 12.6788 18.4995 12.4876 18.3094C12.2974 18.1193 12.2344 17.8031 12.2344 17.2969V8.63213C12.2344 8.28338 12.1174 8.06063 11.9397 7.98638C11.7608 7.91213 11.5212 7.98751 11.2737 8.23388L9.75381 9.75713L8.23281 11.2781C7.87506 11.6359 7.60618 11.8136 7.33731 11.8136C7.06843 11.8136 6.79956 11.6348 6.44293 11.2781C6.08631 10.9215 5.90743 10.6526 5.90743 10.3838C5.90743 10.1138 6.08518 9.84488 6.44293 9.48826L9.52543 6.40688L12.6057 3.32438C12.9634 2.96776 13.2323 2.79001 13.5012 2.79001C13.7701 2.79001 14.0389 2.96776 14.3956 3.32551L17.4781 6.40688L20.5583 9.48713ZM22.3617 16.875C21.8588 16.875 21.5427 16.9391 21.3526 17.1281C21.1624 17.3183 21.0983 17.6344 21.0983 18.1361C21.0983 19.6234 21.0533 20.3636 20.6078 20.7304C20.1623 21.0983 19.3186 21.0938 17.7211 21.0938H9.27906C7.68606 21.0938 6.84231 21.1028 6.39681 20.7371C5.95131 20.3715 5.90293 19.6324 5.90181 18.135C5.90181 17.6321 5.83656 17.3171 5.64643 17.1281C5.45743 16.9391 5.14131 16.875 4.63843 16.875C4.13218 16.875 3.81606 16.9403 3.62593 17.1326C3.43468 17.3239 3.37281 17.6434 3.37506 18.1485C3.38968 20.8868 3.50218 22.2559 4.39881 22.941C5.29543 23.625 6.97506 23.625 10.1228 23.625H16.8773C20.0239 23.625 21.7036 23.625 22.6013 22.941C23.4968 22.2559 23.6104 20.8868 23.6251 18.1485C23.6273 17.6423 23.5643 17.325 23.3742 17.1326C23.1829 16.9414 22.8679 16.875 22.3617 16.875Z" />
              </svg>
              <span>Drag and drop video here</span>
              <span className="text-[#909090]">or select file</span>
              <input
                ref={videoInput}
                type="file"
                accept="video/*,.mkv"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) void uploadVideoFile(file);
                }}
              />
            </label>

            {draft.video && (
              <p className="mt-3 text-[14px] text-[#909090]">
                {videoEmbedUrl(draft.video) ? "Video link ready" : "Video file ready"}
              </p>
            )}
            {error && <p className="mt-3 text-[14px] text-danger">{error}</p>}

            <div className="mt-8 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => void resetDraft()}
                className="flex h-12 w-[125px] cursor-pointer items-center justify-center rounded-[4px] text-[16px] font-bold text-[#909090] hover:text-fg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void commit()}
                disabled={busy}
                className="flex h-12 w-[96px] cursor-pointer items-center justify-center rounded-[4px] bg-orange text-[16px] font-bold text-[#202124] hover:bg-orange-hover disabled:opacity-60"
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
