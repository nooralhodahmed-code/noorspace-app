import Link from "next/link";
import { Compass } from "lucide-react";

/* Skool's left group rail, measured on skool.com/<group> (the fixed column that sits under the
   header, hugging the left edge): 56px wide, the first tile starts 40px below the header, tiles are
   40x40 with a 16px gap. Discovery is a 40x40 tile at radius 8 with a 20px compass in #909090; group
   marks are 40x40, radius 10, 0.8px #e4e4e4 border, 18px/500 white lettering (or the group image) on
   the group colour. Skool hides the rail on narrow windows, so it only shows from `xl` up.

   Order: the group you are in is pinned first and carries the 3px bar at the rail edge (the "this one
   is open" sign), then the groups you created, then the ones you joined. */

type Group = { slug: string; name: string; avatar_url: string | null; creator_id?: string | null };

export default function GroupRail({
  groups,
  currentSlug,
  viewerId,
}: {
  groups: Group[];
  currentSlug: string;
  viewerId: string | null;
}) {
  if (!groups.length) return null;

  const current = groups.find((group) => group.slug === currentSlug) ?? null;
  const isOwn = (group: Group) => Boolean(viewerId && group.creator_id === viewerId);
  const ordered = [
    ...(current ? [current] : []),
    ...groups.filter((group) => group.slug !== currentSlug && isOwn(group)),
    ...groups.filter((group) => group.slug !== currentSlug && !isOwn(group)),
  ];

  return (
    <nav aria-label="Your communities" className="fixed left-0 top-[145px] z-40 hidden w-[56px] flex-col gap-4 xl:flex">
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
            <div key={group.slug} className="relative">
              {active && (
                <span aria-hidden className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-[2px] bg-fg" />
              )}
              <Link
                href={`/${group.slug}`}
                title={group.name}
                aria-label={group.name}
                aria-current={active ? "page" : undefined}
                className={`ml-4 flex h-10 w-10 items-center justify-center overflow-hidden rounded-[10px] border-[0.8px] bg-[#df1a1a] text-[18px] font-medium text-[#ffffff] transition-colors ${
                  active ? "border-fg" : "border-line hover:border-mut"
                }`}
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
