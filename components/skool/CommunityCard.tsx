import Link from "next/link";
import { Star, Users } from "lucide-react";
import { formatMembers, initialsFrom, priceLabel, type CommunitySummary } from "@/lib/format";
import { descriptionText } from "@/lib/description-media";

type Props = {
  community: CommunitySummary;
  /** First row cards load eagerly so the above-the-fold grid paints immediately. */
  priority?: boolean;
};

export default function CommunityCard({ community, priority = false }: Props) {
  const description = descriptionText(community.description);
  const reviewScore = community.rating_avg;
  const reviewCount = community.rating_count;
  const showRating = typeof reviewScore === "number" && (reviewCount ?? 0) > 0;

  return (
    <Link
      href={`/${community.slug}/about`}
      className="group flex flex-col overflow-hidden rounded-[10px] bg-[#333333] transition-transform duration-200 hover:-translate-y-0.5"
    >
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#3d3d3d]">
        {community.cover_url || community.avatar_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={(community.cover_url ?? community.avatar_url) as string}
            alt=""
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            fetchPriority={priority ? "high" : "auto"}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[#df1a1a] avatar-shell">
            <span className="text-[34px] font-medium text-white">{initialsFrom(community.name)}</span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col px-4 pb-4 pt-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-[#df1a1a] avatar-shell text-[13px] font-medium text-white">
            {community.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={community.avatar_url}
                alt=""
                width={40}
                height={40}
                loading={priority ? "eager" : "lazy"}
                decoding="async"
                className="h-full w-full object-cover"
              />
            ) : (
              initialsFrom(community.name)
            )}
          </span>
          <h3 className="truncate text-[17px] font-medium leading-6 text-fg">{community.name}</h3>
        </div>

        {description && (
          <p className="sk-clamp-3 mt-3 text-[14px] leading-[21px] text-[#b5b5b5]">{description}</p>
        )}

        <div className="mt-auto grid grid-cols-3 items-center pt-4 text-[14px] text-mut">
          <span className="flex items-center gap-1.5">
            <Users size={15} />
            {formatMembers(community.member_count)}
          </span>
          <span className="flex items-center justify-center gap-1">
            {showRating && (
              <>
                <Star size={14} className="fill-orange text-orange" />
                <span className="text-fg/80">
                  {reviewScore!.toFixed(1)} <span className="text-dim">({reviewCount})</span>
                </span>
              </>
            )}
          </span>
          <span className="justify-self-end font-medium text-fg/90">{priceLabel(community)}</span>
        </div>
      </div>
    </Link>
  );
}
