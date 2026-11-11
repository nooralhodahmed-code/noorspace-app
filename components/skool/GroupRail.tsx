"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Compass } from "lucide-react";
import {
  COMMUNITY_PREFS_EVENT,
  MOTHER_COMMUNITY_SLUG,
  readCommunityPrefs,
  resolveGroupPref,
  sortByCommunityOrder,
  type CommunityPrefs,
} from "@/lib/community-prefs";

/* Skool's left group rail, measured on skool.com/<group> (the fixed column hugging the left edge):
   56px wide, the first tile starts 40px below the header, tiles are 40x40 with a 16px gap, 16px in
   from the edge. Discovery is a 40x40 tile at radius 8 with a 20px compass in #909090; group marks are
   40x40, radius 10, 0.8px #e4e4e4 border, 18px/500 white lettering (or the group image) on the group
   colour. Hidden below `xl` so it never collides with the centred content.

   The open group is marked by the wrapper's ::after — a 6x40 (full tile height) bar of #202124 flush
   with the left edge, square corners.

   Order follows the settings switches: only pinned communities keep a tile, `noOrSpacors` (the
   founding community) always holds the top slot, and the rest run newest-pin-first. */

type Group = {
  slug: string;
  name: string;
  avatar_url: string | null;
  created_at?: string | null;
  creator_id?: string | null;
};

export default function GroupRail({
  groups,
  currentSlug,
  viewerId,
}: {
  groups: Group[];
  currentSlug: string;
  viewerId?: string | null;
}) {
  const [prefs, setPrefs] = useState<CommunityPrefs>({});
  useEffect(() => {
    const sync = () => setPrefs(readCommunityPrefs());
    sync();
    window.addEventListener(COMMUNITY_PREFS_EVENT, sync);
    return () => window.removeEventListener(COMMUNITY_PREFS_EVENT, sync);
  }, []);

  const pinned = groups
    .map((group) => ({
      group,
      pref: resolveGroupPref(
        prefs[group.slug],
        Boolean(viewerId) && (group.creator_id === viewerId || group.slug === MOTHER_COMMUNITY_SLUG)
      ),
    }))
    .filter((row) => row.pref.pinned);

  const ordered = [
    ...pinned.filter((row) => row.group.slug === MOTHER_COMMUNITY_SLUG).map((row) => row.group),
    ...sortByCommunityOrder(
      pinned
        .filter((row) => row.group.slug !== MOTHER_COMMUNITY_SLUG)
        .sort((a, b) => b.pref.pinnedAt - a.pref.pinnedAt)
        .map((row) => row.group),
      prefs
    ),
  ];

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
                className="ml-4 flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border-[0.8px] border-line bg-[#df1a1a] avatar-shell text-[18px] font-medium text-[#ffffff] transition-colors hover:border-mut"
              >
                {group.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={group.avatar_url}
                    alt=""
                    loading="eager"
                    fetchPriority="high"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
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
