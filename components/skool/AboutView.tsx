import Link from "next/link";
import { Lock, Star, Tag, Users } from "lucide-react";
import GroupSidebar from "./GroupSidebar";
import ReviewsSection, { type ReviewItem } from "./ReviewsSection";
import {
  displayName,
  formatMembers,
  initialsFrom,
  priceLabel,
  type CommunitySummary,
  type PublicProfile,
} from "@/lib/format";

type Props = {
  community: CommunitySummary;
  creator: PublicProfile | null;
  isMember: boolean;
  isLoggedIn: boolean;
  inviteToken?: string | null;
  reviews?: ReviewItem[];
  myReview?: { rating: number; body: string | null } | null;
};

/* Measured on skool.com/<community>/about as a logged-out guest (770px card):
   title 23/700 lh34.5 · rating line 21px tall, stars 16px #ffbd25 gap 2px, text 14/700 #909090
   cover 704x396 radius 10 · media strip h90, 8px gap, 90x90 tiles radius 10
   meta row sits 40px under the cover block, 16px/500 #e4e4e4, 40px column gap, 24px icons
   description 40px under meta, 16px/24. Reviews block is part of the same card, 32px down. */
function RatingLine({ avg, count }: { avg: number; count: number }) {
  return (
    <div className="mt-[3px] flex h-[21px] items-center gap-2">
      <span className="flex items-center gap-[2px] text-[#ffbd25]">
        {[1, 2, 3, 4, 5].map((index) => (
          <Star
            key={index}
            size={16}
            className={index <= Math.round(avg) ? "fill-[#ffbd25]" : "fill-transparent"}
          />
        ))}
      </span>
      <span className="text-[14px] font-bold text-[#909090]">
        {avg.toFixed(1)} · {count} review{count === 1 ? "" : "s"}
      </span>
    </div>
  );
}

export default function AboutView({
  community,
  creator,
  isMember,
  isLoggedIn,
  inviteToken = null,
  reviews = [],
  myReview = null,
}: Props) {
  const members = community.member_count ?? 0;
  const media = (community.media_urls ?? []).filter(Boolean);
  const ratingCount = community.rating_count || reviews.length;
  const ratingAvg =
    community.rating_avg ??
    (reviews.length > 0 ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0);

  return (
    <main className="mx-auto w-full max-w-[1085px] px-3 pb-24 pt-[39px]">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[770px_271px] lg:gap-[44px]">
        <div className="relative">
          {/* Skool's corner sash, measured on skool.com/<group>/about: 120x37, rotated 45°,
              gold #f8d481, 11px copy, 2px gap, 4px top padding, three stacked drop shadows. */}
          <Link
            href="/"
            className="absolute right-[-30px] top-[10px] z-[3] flex h-[37px] w-[120px] rotate-45 flex-col items-center justify-start gap-[2px] bg-[#f8d481] pt-1 text-center text-[11px] leading-none text-[#202124] [filter:drop-shadow(0_1px_8px_rgba(0,0,0,0.1))_drop-shadow(0_2px_6px_rgba(60,64,67,0.15))_drop-shadow(0_1px_2px_rgba(60,64,67,0.32))]"
          >
            <span>powered by</span>
            <span className="text-[10px] font-extrabold tracking-tight">noOrSpace</span>
          </Link>
          <article className="rounded-[10px] bg-[#333] px-8 pb-5 pt-6">
            <div>
              <h1 className="text-[23px] font-bold leading-[34px] text-[#e4e4e4]">{community.name}</h1>
              {ratingCount > 0 && <RatingLine avg={ratingAvg} count={ratingCount} />}
            </div>

            <div className="mt-6 flex flex-col gap-2">
              <div className="overflow-hidden rounded-[10px] bg-gradient-to-br from-[#2f4f7d] via-[#3a5f52] to-[#8cab46]">
                <div className="relative aspect-[16/9] w-full">
                  {community.cover_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={community.cover_url} alt="" className="h-full w-full object-cover" />
                  )}
                </div>
              </div>

              {media.length > 0 && (
                <div className="flex gap-2 overflow-x-auto">
                  {media.map((url) => (
                    <div
                      key={url}
                      className="h-[90px] w-[90px] shrink-0 rounded-[10px] bg-center bg-cover"
                      style={{ backgroundImage: `url("${url}")` }}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Skool renders this row 40px under the cover block, 16px/500, 40px apart. */}
            <div className="mt-10 flex flex-wrap items-center gap-x-10 gap-y-3 text-[16px] font-medium text-[#e4e4e4]">
              <span className="flex items-center gap-2">
                <Lock size={24} strokeWidth={1.6} />
                Private
              </span>
              <span className="flex items-center gap-2">
                <Users size={24} strokeWidth={1.6} />
                {formatMembers(members)} {members === 1 ? "member" : "members"}
              </span>
              <span className="flex items-center gap-2">
                <Tag size={24} strokeWidth={1.6} />
                {priceLabel(community)}
              </span>
              <span className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-full bg-[#df1a1a] text-[10px] font-bold text-[#ffffff]">
                  {creator?.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={creator.avatar_url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    initialsFrom(displayName(creator, "Community admin"))
                  )}
                </span>
                By {displayName(creator, "Community admin")}
              </span>
            </div>

            <p className="mt-10 whitespace-pre-wrap text-[16px] leading-6 text-[#e4e4e4]">
              {community.description?.trim() || "This community hasn't added a description yet."}
            </p>

            <ReviewsSection
              communityId={community.id}
              ratingAvg={ratingCount > 0 ? ratingAvg : null}
              ratingCount={ratingCount}
              reviews={reviews}
              canReview={isMember}
              myReview={myReview}
            />
          </article>

          <div className="mt-12 border-t border-white/[0.07] pt-5 text-[13px] text-dim">Privacy and terms</div>
        </div>

        <GroupSidebar
          community={community}
          creator={creator}
          isMember={isMember}
          isLoggedIn={isLoggedIn}
          inviteToken={inviteToken}
        />
      </div>
    </main>
  );
}
