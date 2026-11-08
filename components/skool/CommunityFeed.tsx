"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, SlidersHorizontal } from "lucide-react";
import ComposerGate from "./ComposerGate";
import PostCard from "./PostCard";
import { createClient } from "@/utils/supabase/client";
import type { CommunityCategory, CommunitySummary, PostRow } from "@/lib/format";

type SortKey = "default" | "new" | "top" | "unread";

const SORTS: Array<{ key: SortKey; label: string; icon: "up" | "down" | null }> = [
  { key: "default", label: "Default", icon: "up" },
  { key: "new", label: "New", icon: null },
  { key: "top", label: "Top", icon: "down" },
  { key: "unread", label: "Unread", icon: null },
];

export default function CommunityFeed({
  community,
  posts,
  categories,
  viewer,
  viewerId,
  canModerate,
  level,
  pointsToNext,
}: {
  community: CommunitySummary;
  posts: PostRow[];
  categories: CommunityCategory[];
  viewer: { name: string; avatar_url: string | null };
  viewerId: string | null;
  canModerate: boolean;
  level: number;
  pointsToNext: number;
}) {
  const [active, setActive] = useState<string>("all");
  const [expanded, setExpanded] = useState(false);
  const [sort, setSort] = useState<SortKey>("default");
  const [sortOpen, setSortOpen] = useState(false);
  const [fresh, setFresh] = useState(0);
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    const channel = supabase
      .channel(`feed-${community.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "posts", filter: `community_id=eq.${community.id}` },
        (payload) => {
          const authorId = (payload.new as { author_id?: string }).author_id;
          if (authorId && authorId === viewerId) return;
          setFresh((value) => value + 1);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [community.id, supabase, viewerId]);

  const visibleCategories = expanded ? categories : categories.slice(0, 4);
  const hasMore = categories.length > 4;

  const list = useMemo(() => {
    let filtered = active === "all" ? posts : posts.filter((post) => post.category_id === active);
    if (sort === "unread") filtered = filtered.filter((post) => post.unread);
    if (sort === "new") {
      return [...filtered].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
    if (sort === "top") {
      return [...filtered].sort((a, b) => (b.likes_count ?? 0) - (a.likes_count ?? 0));
    }
    return filtered;
  }, [active, posts, sort]);

  return (
    <div className="min-w-0">
      <ComposerGate
        communityId={community.id}
        communityName={community.slug}
        communityLabel={community.name}
        categories={categories}
        level={level}
        pointsToNext={pointsToNext || 5}
        viewer={viewer}
      />

      <div className="mt-3 flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActive("all")}
            className={`sk-pill shrink-0 ${active === "all" ? "bg-[#3a3a3a] text-white" : ""}`}
            data-active={active === "all" ? "true" : undefined}
          >
            All
          </button>

          {visibleCategories.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => setActive(category.id)}
              className={`sk-pill shrink-0 ${active === category.id ? "bg-[#3a3a3a] text-white" : ""}`}
              data-active={active === category.id ? "true" : undefined}
            >
              {category.emoji ? `${category.emoji} ` : ""}
              {category.name}
            </button>
          ))}

          {hasMore && (
            <button
              type="button"
              onClick={() => setExpanded((value) => !value)}
              className="sk-pill shrink-0"
            >
              {expanded ? "Less" : "More..."}
            </button>
          )}
        </div>

        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setSortOpen((value) => !value)}
            aria-label="Sort posts"
            aria-haspopup="menu"
            aria-expanded={sortOpen}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-2 text-mut hover:bg-surface-3 hover:text-white"
          >
            <SlidersHorizontal size={15} />
          </button>

          {sortOpen && (
            <div className="absolute right-0 top-[42px] z-20 w-[180px] overflow-hidden rounded-[6px] bg-[#2b2b2b] py-1 shadow-[0_18px_50px_rgba(0,0,0,0.55)]">
              {SORTS.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => {
                    setSort(option.key);
                    setSortOpen(false);
                  }}
                  className={`flex w-full items-center gap-2 px-4 py-2.5 text-left text-[15px] ${
                    sort === option.key ? "bg-accent font-semibold text-ink" : "text-fg hover:bg-white/[0.06]"
                  }`}
                >
                  {option.icon === "up" && <ArrowUp size={13} />}
                  {option.icon === "down" && <ArrowDown size={13} />}
                  {option.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 space-y-4">
        {fresh > 0 && (
          <button
            type="button"
            onClick={() => {
              setFresh(0);
              router.refresh();
            }}
            className="flex h-10 w-full items-center rounded-[10px] bg-[#f8d481] px-4 text-left text-[16px] font-medium text-[#222222] hover:brightness-[0.97]"
          >
            Load {fresh} new post{fresh === 1 ? "" : "s"}
          </button>
        )}
        {list.length === 0 ? (
          <div className="sk-card px-6 py-16 text-center">
            <p className="text-[20px] font-semibold text-white">
              {active === "all" ? "No posts yet" : "Nothing in this category yet"}
            </p>
            <p className="mx-auto mt-2 max-w-sm text-[14px] leading-6 text-mut">
              {active === "all"
                ? `Be the first to start a discussion in ${community.name}.`
                : "Post something and pick this category to fill it up."}
            </p>
          </div>
        ) : (
          list.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              community={community}
              viewerId={viewerId}
              canModerate={canModerate}
            />
          ))
        )}
      </div>
    </div>
  );
}
