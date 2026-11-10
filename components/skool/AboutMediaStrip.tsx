"use client";

import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";
import { videoEmbedUrl } from "@/lib/video";

/* Member About media. Skool plays gallery media in a full-screen overlay, so the cover
   and every strip tile open one here; images render centred, videos get real controls,
   and linked videos keep their embed. Esc / backdrop / the X close it. */

const VIDEO_FILE = /\.(mp4|webm|ogv|mov|m4v)(\?|$)/i;

function Viewer({ url, onClose }: { url: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  const embed = videoEmbedUrl(url);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Media"
      onClick={onClose}
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/90 p-6"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close media"
        className="absolute right-5 top-5 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
      >
        <X size={20} />
      </button>

      <div onClick={(event) => event.stopPropagation()} className="max-h-full max-w-full">
        {embed ? (
          <iframe
            src={embed}
            title="Video"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="aspect-video w-[min(1100px,90vw)] rounded-[10px] border-0 bg-black"
          />
        ) : VIDEO_FILE.test(url) ? (
          <video src={url} controls autoPlay className="max-h-[85vh] max-w-[90vw] rounded-[10px] bg-black" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" className="max-h-[85vh] max-w-[90vw] rounded-[10px] object-contain" />
        )}
      </div>
    </div>
  );
}

export default function AboutMediaStrip({
  coverUrl,
  videoUrl,
  media,
}: {
  coverUrl: string | null;
  videoUrl: string | null;
  media: string[];
}) {
  const [open, setOpen] = useState<string | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const embed = videoEmbedUrl(videoUrl);

  return (
    <>
      <div className="mt-6 flex flex-col gap-2">
        {coverUrl && (
          <button
            type="button"
            onClick={() => setOpen(coverUrl)}
            aria-label="Open cover image"
            className="relative aspect-[16/9] w-full cursor-pointer overflow-hidden rounded-[10px] border-[0.8px] border-line bg-[#e4e4e4]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={coverUrl} alt="" className="h-full w-full object-cover" />
          </button>
        )}

        {embed && (
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[10px] bg-black">
            <iframe
              src={embed}
              title="Community intro video"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="absolute inset-0 h-full w-full"
            />
          </div>
        )}

        {media.length > 0 && (
          <div className="flex gap-2 overflow-x-auto">
            {media.map((url) => (
              <button
                key={url}
                type="button"
                onClick={() => setOpen(url)}
                aria-label="Open media"
                className="h-[90px] w-[90px] shrink-0 cursor-pointer overflow-hidden rounded-[10px] bg-surface-3"
              >
                {VIDEO_FILE.test(url) ? (
                  <video src={url} className="h-full w-full object-cover" muted playsInline />
                ) : (
                  <div className="h-full w-full bg-center bg-cover" style={{ backgroundImage: `url("${url}")` }} />
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {open && <Viewer url={open} onClose={close} />}
    </>
  );
}
