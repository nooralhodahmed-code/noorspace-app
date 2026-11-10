import Link from "next/link";
import { Compass } from "lucide-react";
import { initialsFrom } from "@/lib/format";

type Group = { slug: string; name: string; avatar_url: string | null };

/* Skool keeps a 56px icon rail pinned to the left of the page: Discover on top, then the
   Skoolers community, then every group you belong to. Items are 40×40, radius 10, 16px apart,
   16px from the edge. The rail sits outside the feed column and only appears when there is
   room for it. */
export default function GroupRail({ groups, currentSlug }: { groups: Group[]; currentSlug: string }) {
  return (
    <nav className="fixed left-4 top-[120px] z-30 hidden w-10 flex-col gap-4 xl:flex">
      <Link
        href="/discovery"
        aria-label="Discover communities"
        className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#444] text-[#9e9eff] hover:bg-[#4d4d4d]"
      >
        <Compass size={20} />
      </Link>

      {groups.map((group) => (
        <Link
          key={group.slug}
          href={`/${group.slug}`}
          aria-label={group.name}
          title={group.name}
          className={`flex h-10 w-10 items-center justify-center overflow-hidden rounded-[10px] border border-[#444] text-[15px] font-bold text-white transition-opacity ${
            group.slug === currentSlug ? "opacity-100" : "opacity-80 hover:opacity-100"
          }`}
        >
          {group.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={group.avatar_url} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center bg-surface-3">{initialsFrom(group.name)}</span>
          )}
        </Link>
      ))}
    </nav>
  );
}
