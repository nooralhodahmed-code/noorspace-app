"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";

/* Skool's landing-page dropzone on the group About tab, measured on skool.com/<group>/about:
   704x397, page-grey fill, 2.8px dotted #e4e4e4, radius 10, centred 20px/700 #909090 title,
   16px #909090 subtitle and a 258x48 gold #f8d481 button (radius 4, 16px/700 #202124, uppercase).
   Clicking it uploads into the public community-media bucket, exactly like Skool's uploader. */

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

    if (uploaded.length > 0) {
      const next = [...media, ...uploaded].slice(0, 8);
      setMedia(next);
      const { error: saveError } = await supabase.from("communities").update({ media_urls: next }).eq("id", communityId);
      if (saveError) setError(saveError.message);
      else router.refresh();
    }
    setBusy(false);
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
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="flex min-h-[397px] w-full flex-col items-center justify-center gap-4 rounded-[10px] border-[2.8px] border-dotted border-line bg-ink px-4 py-6 text-center transition-colors hover:border-[#909090]"
      >
        <span className="block text-[20px] font-bold leading-[30px] text-[#909090]">This is your landing page</span>
        <span className="block max-w-[365px] text-[16px] leading-6 text-[#909090]">
          Show people what&apos;s inside and why they should join
        </span>
        <span className="mt-2 flex h-12 w-[258px] max-w-full items-center justify-center rounded-[4px] bg-[#f8d481] text-[16px] font-bold uppercase text-[#202124]">
          {busy ? "Uploading…" : "Upload images / videos"}
        </span>
      </button>

      <input
        ref={inputRef}
        type="file"
        accept="image/*,video/*"
        multiple
        className="hidden"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = "";
          void upload(files);
        }}
      />

      {error && <p className="mt-2 text-[14px] text-danger">{error}</p>}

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
                className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-[#ffffff] opacity-0 transition-opacity group-hover:opacity-100"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
