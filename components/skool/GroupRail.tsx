"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Compass } from "lucide-react";
import { COMMUNITY_PREFS_EVENT, readCommunityPrefs, type CommunityPrefs } from "@/lib/community-prefs";

/* Skool's left group rail, measured on skool.com/<group> (the fixed column hugging the left edge):
   56px wide, the first tile starts 40px below the header, tiles are 40x40 with a 16px gap, 16px in
   from the edge. Discovery is a 40x40 tile at radius 8 with a 20px compass in #909090; group marks are
   40x40, radius 10, 0.8px #e4e4e4 border, 18px/500 white lettering (or the group image) on the group
   colour. Hidden below `xl` so it never collides with the centred content.

   The open group is marked by the wrapper's ::after — a 6x40 (full tile height) bar of #202124 flush
   with the left edge, square corners. The list itself never re-orders: it stays in creation order, so
   a freshly created community lands under the older ones and only the bar moves. */

type Group = { slug: string; name: string; avatar_url: string | null; created_at?: string | null };

export default function GroupRail({ groups, currentSlug }: { groups: Group[]; currentSlug: string }) {
  const [prefs, setPrefs] = useState<CommunityPrefs>({});

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setPrefs(readCommunityPrefs());
    const sync = () => setPrefs(readCommunityPrefs());
    window.addEventListener(COMMUNITY_PREFS_EVENT, sync);
    return () => window.removeEventListener(COMMUNITY_PREFS_EVENT, sync);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  if (!groups.length) return null;

  const ordered = groups
    .filter((group) => !prefs[group.slug]?.hidden)
    .sort((a, b) => {
      const pinned = Number(Boolean(prefs[b.slug]?.pinned)) - Number(Boolean(prefs[a.slug]?.pinned));
      if (pinned !== 0) return pinned;
      const left = a.created_at ? +new Date(a.created_at) : 0;
      const right = b.created_at ? +new Date(b.created_at) : 0;
      return left - right;
    });

  if (!ordered.length) return null;

  return (
    <nav aria-label="Your communities" className="fixed left-0 top-[145px] z-[1000] hidden w-[56px] flex-col gap-4 min-[1230px]:flex">
      <Link
        href="/discovery"
        aria-label="Discovery"
        title="Discovery"
        className="ml-4 flex h-10 w-10 items-center justify-center rounded-[8px] bg-[var(--rail-tile)] text-[#909090] transition-colors hover:text-fg"
      >
        <Compass size={20} />
      </Link>

      <div className="flex flex-col gap-4">
        {ordered.map((group) => {
          const active = group.slug === currentSlug;
          return (
            <div key={group.slug} className="relative h-10 w-14">
              {active && <span aria-hidden className="absolute left-0 top-0 h-10 w-[6px] rounded-r-[10px] bg-fg" />}
              <Link
                href={`/${group.slug}`}
                title={group.name}
                aria-label={group.name}
                aria-current={active ? "page" : undefined}
                className="ml-4 flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border-[0.8px] border-line bg-[#df1a1a] text-[18px] font-medium text-[#ffffff] transition-colors hover:border-mut"
              >
                {group.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={group.avatar_url} alt="" className="h-full w-full object-cover" />
                ) : (
                  group.name.charAt(0)
                )}
              </Link>
            </div>
          );
        })}
      </div>
    </nav>
  );
}
