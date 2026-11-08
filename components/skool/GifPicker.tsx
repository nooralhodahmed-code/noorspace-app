"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Search } from "lucide-react";

type GifResult = { id: string; title: string; preview: string; full: string };

// Skool serves GIFs from GIPHY, so we use the same provider.
// Put a free key from https://developers.giphy.com/dashboard/ into
// NEXT_PUBLIC_GIPHY_API_KEY. A Tenor key still works as a fallback.
const GIPHY_KEY = process.env.NEXT_PUBLIC_GIPHY_API_KEY ?? "";
const TENOR_KEY = process.env.NEXT_PUBLIC_TENOR_API_KEY ?? "";
const PROVIDER: "giphy" | "tenor" | "" = GIPHY_KEY ? "giphy" : TENOR_KEY ? "tenor" : "";

const PAGE_SIZE = 24;

type TenorGif = {
  id: string;
  title?: string;
  content_description?: string;
  media_formats: { tinygif?: { url: string }; gif?: { url: string } };
};

type GiphyGif = {
  id: string;
  title: string;
  images: { fixed_width?: { url: string }; downsized_medium?: { url: string }; original?: { url: string } };
};

async function fetchPage(query: string, offset: number): Promise<GifResult[]> {
  if (PROVIDER === "giphy") {
    const base = query.trim()
      ? `https://api.giphy.com/v1/gifs/search?q=${encodeURIComponent(query.trim())}`
      : "https://api.giphy.com/v1/gifs/trending";
    const url = `${base}?api_key=${GIPHY_KEY}&limit=${PAGE_SIZE}&offset=${offset}&rating=pg-13`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`GIPHY responded ${response.status}`);
    const payload = (await response.json()) as { data?: GiphyGif[] };
    return (payload.data ?? []).map((gif) => ({
      id: gif.id,
      title: gif.title,
      preview: gif.images.fixed_width?.url ?? gif.images.downsized_medium?.url ?? "",
      full: gif.images.downsized_medium?.url ?? gif.images.original?.url ?? gif.images.fixed_width?.url ?? "",
    }));
  }

  if (PROVIDER === "tenor") {
    const base = query.trim()
      ? `https://tenor.googleapis.com/v2/search?q=${encodeURIComponent(query.trim())}`
      : "https://tenor.googleapis.com/v2/featured?";
    const url = `${base}${query.trim() ? "&" : ""}key=${TENOR_KEY}&limit=${PAGE_SIZE}&pos=${offset}&media_filter=tinygif,gif`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Tenor responded ${response.status}`);
    const payload = (await response.json()) as { results?: TenorGif[] };
    return (payload.results ?? []).map((gif) => ({
      id: gif.id,
      title: gif.content_description ?? gif.title ?? "",
      preview: gif.media_formats.tinygif?.url ?? gif.media_formats.gif?.url ?? "",
      full: gif.media_formats.gif?.url ?? gif.media_formats.tinygif?.url ?? "",
    }));
  }

  return [];
}

export default function GifPicker({ onPick }: { onPick: (url: string) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GifResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const offsetRef = useRef(0);
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!PROVIDER) return;
    let cancelled = false;

    const run = async () => {
      setLoading(true);
      setError("");
      setDone(false);
      offsetRef.current = 0;
      try {
        const page = await fetchPage(query, 0);
        if (cancelled) return;
        setResults(page);
        offsetRef.current = page.length;
        setDone(page.length < PAGE_SIZE);
        scrollerRef.current?.scrollTo({ top: 0 });
      } catch (caught) {
        if (!cancelled) setError(caught instanceof Error ? caught.message : "GIF search failed");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    const timer = window.setTimeout(() => void run(), query ? 350 : 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  const loadMore = async () => {
    if (!PROVIDER || loading || done) return;
    setLoading(true);
    try {
      const page = await fetchPage(query, offsetRef.current);
      setResults((current) => [...current, ...page.filter((gif) => gif.preview)]);
      offsetRef.current += page.length;
      if (page.length < PAGE_SIZE) setDone(true);
    } catch {
      setDone(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex max-h-[396px] w-[281px] flex-col overflow-hidden rounded-[10px] bg-[#333] shadow-[0_4px_8.4px_rgba(0,0,0,0.75)]">
      <div className="shrink-0 px-4 pt-4">
        <div className="flex h-[52px] items-center rounded-[4px] border border-[#3f3f3f] px-[14px] focus-within:border-white/40">
          <Search size={16} className="mr-2 shrink-0 text-mut" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search"
            className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-fg outline-none placeholder:text-dim"
          />
          {loading && <Loader2 size={15} className="ml-2 shrink-0 animate-spin text-mut" />}
        </div>
      </div>

      {!PROVIDER && (
        <div className="px-4 pb-2 pt-3 text-[12px] leading-5 text-mut">
          GIF search needs a free GIPHY API key (the same source Skool uses).
          <br />
          Add <code className="text-accent">NEXT_PUBLIC_GIPHY_API_KEY</code> to <code>.env.local</code> and restart.
          <br />
          <a
            href="https://developers.giphy.com/dashboard/"
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-block text-link hover:underline"
          >
            Get a key →
          </a>
        </div>
      )}

      {error && <p className="px-4 pt-2 text-[12px] text-danger">{error}</p>}

      {PROVIDER && (
        <div
          ref={scrollerRef}
          onScroll={(event) => {
            const el = event.currentTarget;
            if (el.scrollHeight - el.scrollTop - el.clientHeight < 240) void loadMore();
          }}
          className="min-h-0 flex-1 overflow-y-auto px-4 pb-2 pt-3"
        >
          <div className="grid grid-cols-2 gap-2">
            {results.map((gif) => (
              <button
                key={gif.id}
                type="button"
                onClick={() => onPick(gif.full || gif.preview)}
                className="aspect-[113/77] overflow-hidden rounded-[6px] bg-[#2b2b2b]"
                title={gif.title}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={gif.preview} alt={gif.title} className="h-full w-full object-cover" loading="lazy" />
              </button>
            ))}
          </div>
          {!loading && results.length === 0 && !error && (
            <p className="py-10 text-center text-[13px] text-dim">No GIFs found.</p>
          )}
          {loading && (
            <div className="flex justify-center py-3">
              <Loader2 size={18} className="animate-spin text-mut" />
            </div>
          )}
        </div>
      )}

      <div className="shrink-0 pb-3 pt-1 text-center text-[10px] font-bold uppercase tracking-[1px] text-[#7a7a7a]">
        {PROVIDER === "tenor" ? "Powered by Tenor" : "Powered by GIPHY"}
      </div>
    </div>
  );
}
