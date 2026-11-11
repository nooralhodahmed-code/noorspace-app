"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { TABS, formatMembers, type TabKey } from "@/lib/format";
import { createClient } from "@/utils/supabase/client";
import { useLocale } from "./LocaleProvider";

type Group = { slug: string; name: string; avatar_url: string | null };
type Counts = { community: number; classroom: number; members: number };

const SEARCH_SCOPES = ["community", "classroom", "members"] as const;
type Scope = (typeof SEARCH_SCOPES)[number];
const SCOPE_LABELS: Record<Scope, string> = { community: "Community", classroom: "Classroom", members: "Members" };

/* The tab bar of the group chrome. On Skool's search page the *same* bar carries the three search
   scopes with their totals instead of the group tabs — there is no second row of tabs. */
function TabsBody({ group, activeTab }: { group: Group; activeTab: TabKey }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const { t } = useLocale();
  const isSearch = pathname.replace(/\/$/, "") === `/${group.slug}/-/search`;
  const scope = (SEARCH_SCOPES.includes(params.get("t") as Scope) ? params.get("t") : "community") as Scope;
  const query = params.get("q") ?? "";
  const [counts, setCounts] = useState<Counts | null>(null);

  useEffect(() => {
    if (!isSearch) return;
    let cancelled = false;
    const load = async () => {
      const supabase = createClient();
      const { data } = await supabase.from("communities").select("id").eq("slug", group.slug).maybeSingle();
      const communityId = (data as { id: string } | null)?.id;
      if (!communityId || cancelled) return;
      const [posts, courses, members] = await Promise.all([
        supabase.from("posts").select("id", { count: "exact", head: true }).eq("community_id", communityId).eq("is_deleted", false),
        supabase.from("courses").select("id", { count: "exact", head: true }).eq("community_id", communityId).eq("is_deleted", false),
        supabase.from("memberships").select("member_id", { count: "exact", head: true }).eq("community_id", communityId).eq("status", "active"),
      ]);
      if (cancelled) return;
      setCounts({ community: posts.count ?? 0, classroom: courses.count ?? 0, members: members.count ?? 0 });
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [isSearch, group.slug]);

  const tabClass = (active: boolean) =>
    `relative flex h-10 items-center whitespace-nowrap px-4 text-[16px] font-medium transition-colors ${
      active ? "text-fg" : "text-[#909090] hover:text-fg"
    }`;
  const mark = (active: boolean) =>
    `relative ${active ? "after:absolute after:-bottom-[7px] after:left-0 after:h-[3px] after:w-full after:rounded-full after:bg-accent" : ""}`;

  return (
    <nav className="flex h-10 items-stretch overflow-x-auto">
      {isSearch
        ? SEARCH_SCOPES.map((item) => (
            <Link
              key={item}
              href={`/${group.slug}/-/search?${new URLSearchParams({ ...(query ? { q: query } : {}), t: item }).toString()}`}
              aria-current={scope === item ? "page" : undefined}
              className={tabClass(scope === item)}
            >
              <span className={mark(scope === item)}>
                {SCOPE_LABELS[item]}
                {counts && <span className="ml-1.5 text-mut">{formatMembers(counts[item])}</span>}
              </span>
            </Link>
          ))
        : TABS.map((tab) => {
            const active = tab.key === activeTab;
            return (
              <Link key={tab.key} href={`/${group.slug}${tab.href}`} className={tabClass(active)}>
                {/* Skool paints the active marker under the label itself, not across the whole tab. */}
                <span className={mark(active)}>{t(`nav.${tab.key}`)}</span>
              </Link>
            );
          })}
    </nav>
  );
}

export default function HeaderTabs({ group, activeTab }: { group: Group; activeTab: TabKey }) {
  return (
    <Suspense fallback={<div className="h-10" />}>
      <TabsBody group={group} activeTab={activeTab} />
    </Suspense>
  );
}
