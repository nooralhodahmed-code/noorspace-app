export function videoEmbedUrl(url: string | null | undefined): string | null {
  if (!url) return null;

  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./, "");

  if (host === "youtube.com" || host === "m.youtube.com") {
    const id = parsed.searchParams.get("v");
    if (id) return `https://www.youtube-nocookie.com/embed/${id}`;
    const short = parsed.pathname.match(/^\/(?:shorts|embed)\/([\w-]{6,})/);
    if (short) return `https://www.youtube-nocookie.com/embed/${short[1]}`;
    return null;
  }

  if (host === "youtu.be") {
    const id = parsed.pathname.slice(1);
    return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  }

  if (host === "vimeo.com") {
    const id = parsed.pathname.match(/\/(\d{5,})/);
    return id ? `https://player.vimeo.com/video/${id[1]}` : null;
  }

  if (host === "loom.com") {
    const id = parsed.pathname.match(/\/share\/([\w-]{10,})/);
    return id ? `https://www.loom.com/embed/${id[1]}` : null;
  }

  return null;
}
