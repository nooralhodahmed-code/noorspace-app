"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { initialsFrom, relativeTime } from "@/lib/format";

type Row = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  is_read: boolean;
  created_at: string;
  actor_id: string | null;
  community_id: string | null;
};

type Actor = { id: string; name: string; avatar_url: string | null };

type FilterKey = "all" | "group" | "comments" | "following" | "requests" | "new_posts";

const FILTERS: Array<{ key: FilterKey; label: string }> = [
  { key: "all", label: "All" },
  { key: "group", label: "Just this group" },
  { key: "comments", label: "Comments" },
  { key: "following", label: "Following" },
  { key: "requests", label: "Requests" },
  { key: "new_posts", label: "New posts" },
];

const FILTER_TYPES: Partial<Record<FilterKey, string[]>> = {
  comments: ["comment"],
  following: ["follow"],
  requests: ["join"],
  new_posts: ["new_post"],
};

const PANEL_OFFSET = "max(12px, calc((100vw - 1085px) / 2))";

export default function NotificationsPopup({
  onClose,
  communitySlug = null,
}: {
  onClose: () => void;
  communitySlug?: string | null;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [rows, setRows] = useState<Row[]>([]);
  const [actors, setActors] = useState<Map<string, Actor>>(new Map());
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [menuOpen, setMenuOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const load = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const { data } = await supabase
        .from("notifications")
        .select("id, type, title, body, link, is_read, created_at, actor_id, community_id")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(30);

      const list = (data ?? []) as Row[];
      setRows(list);
      setUnread(list.filter((row) => !row.is_read).length);

      const actorIds = Array.from(new Set(list.map((row) => row.actor_id).filter(Boolean))) as string[];
      if (actorIds.length > 0) {
        const { data: profiles } = await supabase
          .from("public_profiles")
          .select("id, username, full_name, display_name, avatar_url")
          .in("id", actorIds);

        const map = new Map<string, Actor>();
        for (const profile of ((profiles ?? []) as unknown as Array<{
          id: string;
          username: string | null;
          full_name: string | null;
          display_name: string | null;
          avatar_url: string | null;
        }>)) {
          map.set(profile.id, {
            id: profile.id,
            name: profile.display_name || profile.full_name || profile.username || "Member",
            avatar_url: profile.avatar_url,
          });
        }
        setActors(map);
      }

      setLoading(false);
    };

    void load();

    const channel = supabase
      .channel("notifications-popup")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications" }, () => {
        void load();
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [supabase]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const markAllRead = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", user.id)
      .eq("is_read", false);
    if (!error) {
      setRows((current) => current.map((row) => ({ ...row, is_read: true })));
      setUnread(0);
    }
  };

  const visible = rows.filter((row) => {
    if (filter === "group") return communitySlug ? (row.link ?? "").startsWith(`/${communitySlug}`) : true;
    const types = FILTER_TYPES[filter];
    if (!types) return true;
    return types.includes(row.type);
  });

  const currentFilter = FILTERS.find((item) => item.key === filter) ?? FILTERS[0];

  return (
    <div
      className="fixed top-16 z-[80] w-[500px] max-w-[calc(100vw-24px)] rounded-[8px] bg-surface shadow-[0_18px_50px_rgba(0,0,0,0.55)]"
      style={{ right: PANEL_OFFSET }}
    >
      <div className="flex h-[52px] items-center justify-between rounded-t-[8px] bg-[#333333] px-4">
        <h2 className="text-[16px] font-medium text-fg">Notifications</h2>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => void markAllRead()}
            disabled={unread === 0}
            className="text-[12px] text-dim hover:text-fg disabled:opacity-40"
          >
            Mark all as read
          </button>
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((value) => !value)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className="flex h-9 items-center gap-1.5 rounded-md px-2 text-[15px] text-fg hover:bg-white/[0.06]"
            >
              {currentFilter.label}
              {menuOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {menuOpen && (
              <div className="absolute right-0 top-[42px] z-10 w-[236px] overflow-hidden rounded-[6px] bg-[#2b2b2b] py-1 shadow-[0_18px_50px_rgba(0,0,0,0.55)]">
                {FILTERS.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setFilter(item.key);
                      setMenuOpen(false);
                    }}
                    className={`block w-full px-4 py-2.5 text-left text-[15px] transition-colors ${
                      filter === item.key
                        ? "bg-accent font-semibold text-ink"
                        : "text-fg hover:bg-white/[0.06]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-h-[calc(100vh-140px)] overflow-y-auto rounded-b-[8px]">
        {loading ? (
          <p className="px-4 py-10 text-center text-[14px] text-dim">Loading…</p>
        ) : visible.length === 0 ? (
          <p className="px-4 py-12 text-center text-[14px] text-mut">
            {filter === "all"
              ? "No notifications yet. Likes, comments and joins show up here."
              : `No ${currentFilter.label.toLowerCase()} notifications.`}
          </p>
        ) : (
          visible.map((row) => {
            const actor = row.actor_id ? actors.get(row.actor_id) : null;
            const name = actor?.name ?? "noOrSpace";
            return (
              <Link
                key={row.id}
                href={row.link ?? "/discovery"}
                onClick={() => {
                  if (!row.is_read) {
                    void supabase.from("notifications").update({ is_read: true }).eq("id", row.id);
                    setUnread((value) => Math.max(0, value - 1));
                  }
                  onClose();
                }}
                className={`flex min-h-[72px] items-center gap-3 px-4 py-3 transition-colors hover:bg-white/[0.04] ${
                  row.is_read ? "" : "bg-white/[0.03]"
                }`}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#df1a1a] avatar-shell text-[12px] font-medium text-white">
                  {actor?.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={actor.avatar_url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    initialsFrom(name)
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] leading-5 text-mut">
                    <span className="font-medium text-fg">{name}</span> 💎{" "}
                    <span className="text-dim">{relativeTime(row.created_at)}</span>
                  </span>
                  <span
                    className={`mt-0.5 block truncate text-[14px] leading-5 ${
                      row.is_read ? "text-[#9a9a9a]" : "font-medium text-fg"
                    }`}
                  >
                    {row.title}
                  </span>
                  {row.body && <span className="mt-0.5 block truncate text-[13px] leading-5 text-dim">{row.body}</span>}
                </span>
                {!row.is_read && <span className="h-2 w-2 shrink-0 rounded-full bg-danger" />}
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}
