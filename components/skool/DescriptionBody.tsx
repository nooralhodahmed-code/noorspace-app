import { parseDescription } from "@/lib/description-media";
import { videoEmbedUrl } from "@/lib/video";

/* Renders a community description: prose paragraphs plus any images, GIFs or videos
   left in it by the About editor. Media sit between the paragraphs they were added
   between, framed so a long URL never breaks the text flow. */

function MediaBlock({ kind, url }: { kind: "image" | "gif" | "video"; url: string }) {
  if (kind === "image" || kind === "gif") {
    return (
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="block w-fit max-w-full overflow-hidden rounded-[10px] border border-line bg-surface-3"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt=""
          loading="lazy"
          className="block max-h-[260px] w-auto max-w-full object-contain"
        />
      </a>
    );
  }

  const embed = videoEmbedUrl(url);
  if (embed) {
    return (
      <div className="w-full max-w-[560px] overflow-hidden rounded-[10px] border border-line bg-black">
        <div className="relative aspect-video">
          <iframe
            src={embed}
            title="Video"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="absolute inset-0 h-full w-full border-0"
          />
        </div>
      </div>
    );
  }

  return (
    <video
      src={url}
      controls
      playsInline
      className="block max-h-[360px] w-full max-w-[560px] rounded-[10px] border border-line bg-black"
    />
  );
}

export default function DescriptionBody({
  description,
  showText = true,
  className = "",
}: {
  description: string | null | undefined;
  showText?: boolean;
  className?: string;
}) {
  const blocks = parseDescription(description);
  const visible = blocks.filter((block) => showText || block.type === "media");
  if (!visible.length) return null;

  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      {visible.map((block, index) =>
        block.type === "text" ? (
          <p key={`text-${index}`} className="whitespace-pre-wrap text-[16px] leading-6 text-[#e4e4e4]">
            {block.text}
          </p>
        ) : (
          <MediaBlock key={`${block.url}-${index}`} kind={block.kind} url={block.url} />
        ),
      )}
    </div>
  );
}
