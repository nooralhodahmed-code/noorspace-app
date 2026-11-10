import { videoEmbedUrl } from "@/lib/video";

/* A community description is plain text. Media added in the About editor are kept as
   bare URLs on their own line, so the stored value stays readable and the renderer can
   lift each one out into a block instead of letting a long URL break the paragraph. */

export type DescriptionMediaKind = "image" | "gif" | "video";

export type DescriptionMedia = { kind: DescriptionMediaKind; url: string };

export type DescriptionBlock = { type: "text"; text: string } | ({ type: "media" } & DescriptionMedia);

const IMAGE_EXTENSION = /\.(png|jpe?g|webp|avif|bmp|gif)$/i;
const VIDEO_EXTENSION = /\.(mp4|webm|ogv|mov|m4v)$/i;

export function isHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function mediaKind(url: string): DescriptionMediaKind | null {
  const trimmed = url.trim();
  if (!isHttpUrl(trimmed)) return null;

  const parsed = new URL(trimmed);
  const host = parsed.hostname.replace(/^www\./, "");
  const path = parsed.pathname;

  if (VIDEO_EXTENSION.test(path) || videoEmbedUrl(trimmed)) return "video";
  if (host === "giphy.com" || host.endsWith(".giphy.com")) return "gif";
  if (host === "tenor.com" || host.endsWith(".tenor.com")) return "gif";
  if (IMAGE_EXTENSION.test(path)) return path.toLowerCase().endsWith(".gif") ? "gif" : "image";
  return null;
}

export function parseDescription(raw: string | null | undefined): DescriptionBlock[] {
  const blocks: DescriptionBlock[] = [];
  let buffer: string[] = [];

  const flush = () => {
    const text = buffer.join("\n").trim();
    if (text) blocks.push({ type: "text", text });
    buffer = [];
  };

  for (const line of (raw ?? "").split(/\r?\n/)) {
    const trimmed = line.trim();
    const kind = trimmed ? mediaKind(trimmed) : null;
    if (kind) {
      flush();
      blocks.push({ type: "media", kind, url: trimmed });
      continue;
    }
    buffer.push(line);
  }
  flush();

  return blocks;
}

/** The prose only — what cards, sidebars and search should show. */
export function descriptionText(raw: string | null | undefined): string {
  return parseDescription(raw)
    .map((block) => (block.type === "text" ? block.text : ""))
    .filter(Boolean)
    .join("\n\n");
}

export function descriptionMedia(raw: string | null | undefined): DescriptionMedia[] {
  return parseDescription(raw)
    .filter((block): block is Extract<DescriptionBlock, { type: "media" }> => block.type === "media")
    .map((block) => ({ kind: block.kind, url: block.url }));
}

export function composeDescription(text: string, media: string[]): string {
  const urls = media.map((url) => url.trim()).filter(Boolean);
  return [text.trim(), ...urls].filter(Boolean).join("\n");
}

/** Rewrite the prose while keeping whatever media was already stored. */
export function withPreservedMedia(text: string, raw: string | null | undefined): string {
  return composeDescription(
    text,
    descriptionMedia(raw).map((item) => item.url),
  );
}
