"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";

/* Skool's landing-page dropzone on the group About tab (measured on skool.com/<group>/about):
   704x397, page-grey, 2.8px dotted #e4e4e4, radius 10, centred 20px/700 #909090 title,
   16px #909090 subtitle, 258x48 gold #f8d481 button that darkens to #f1d07c on hover, and the
   whole panel is a pointer with no other hover change. Clicking it opens Skool's "Add media"
   dialog: white card 454 wide, radius 10, padding 32, 0.8px #e4e4e4 border, heading "Add media",
   "Upload an image (1400 x 790 recommended)", an Upload Image button and Cancel / Add.
   Videos are left out: we have no landing-video field, and a dead control is worse than none. */

const isVideo = (url: string) => /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url);

export default function AboutMediaUploader({
  communityId,
  initialMedia,
}: {
  communityId: string;
  initialMedia: string[];
}) {
  const supabase = createClient();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [media, setMedia] = useState<string[]>(initialMedia);
  const [staged, setStaged] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const upload = async (files: File[]) => {
    if (files.length === 0) return;
    setBusy(true);
    setError("");
    const uploaded: string[] = [];

    for (const file of files) {
      const extension = file.name.split(".").pop() ?? "bin";
      const path = `${communityId}/media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${extension}`;
      const { error: uploadError } = await supabase.storage.from("community-media").upload(path, file, { upsert: false });
      if (uploadError) {
        setError(`Upload failed: ${uploadError.message}`);
        break;
      }
      uploaded.push(supabase.storage.from("community-media").getPublicUrl(path).data.publicUrl);
    }

    setBusy(false);
    if (uploaded.length > 0) setStaged((current) => [...current, ...uploaded]);
  };

  const cancel = async () => {
    if (staged.length > 0) {
      const paths = staged.map((url) => decodeURIComponent(url.split("/community-media/")[1] ?? "")).filter(Boolean);
      if (paths.length > 0) await supabase.storage.from("community-media").remove(paths);
    }
    setStaged([]);
    setOpen(false);
    setError("");
  };

  const commit = async () => {
    if (staged.length === 0) {
      setOpen(false);
      return;
    }
    setBusy(true);
    const next = [...media, ...staged].slice(0, 8);
    const { error: saveError } = await supabase.from("communities").update({ media_urls: next }).eq("id", communityId);
    setBusy(false);
    if (saveError) {
      setError(saveError.message);
      return;
    }
    setMedia(next);
    setStaged([]);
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
        <span className="mt-2 flex h-12 w-[258px] max-w-full cursor-pointer items-center justify-center rounded-[4px] bg-[#f8d481] text-[16px] font-bold uppercase text-[#202124] transition-colors group-hover:bg-[#f1d07c]">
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
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/50 p-4" onClick={() => void cancel()}>
          <div
            onClick={(event) => event.stopPropagation()}
            className="w-[454px] max-w-full rounded-[10px] border border-line bg-surface p-8 shadow-[0_24px_70px_rgba(0,0,0,0.35)]"
          >
            <h2 className="text-[20px] font-bold text-fg">Add media</h2>

            <p className="mt-6 text-[16px] text-[#202124]">Upload an image (1400 x 790 recommended).</p>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="mt-3 flex h-10 cursor-pointer items-center justify-center rounded-[4px] border border-line px-4 text-[16px] font-bold text-fg hover:bg-white/[0.05]"
            >
              {busy ? "Uploading…" : "Upload Image"}
            </button>

            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(event) => {
                const files = Array.from(event.target.files ?? []);
                event.target.value = "";
                void upload(files);
              }}
            />

            {staged.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {staged.map((url) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={url} src={url} alt="" className="h-[70px] w-[70px] rounded-[8px] object-cover" />
                ))}
              </div>
            )}

            {error && <p className="mt-3 text-[14px] text-danger">{error}</p>}

            <div className="mt-8 flex items-center justify-end gap-6">
              <button
                type="button"
                onClick={() => void cancel()}
                className="cursor-pointer text-[16px] font-bold text-[#909090] hover:text-fg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void commit()}
                disabled={busy}
                className="cursor-pointer text-[16px] font-bold text-fg hover:underline disabled:opacity-60"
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
