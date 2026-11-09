import { Globe, Shield, Users } from "lucide-react";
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

  return (
    <main className="mx-auto w-full max-w-[1085px] px-3 pb-24 pt-[39px]">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[770px_271px] lg:gap-[44px]">
        <div>
          <article className="rounded-[10px] bg-[#333] px-8 pb-5 pt-6">
            <h1 className="text-[23px] font-bold leading-[34px] text-[#e4e4e4]">{community.name}</h1>

            <div className="mt-6 overflow-hidden rounded-[10px] bg-gradient-to-br from-[#2f4f7d] via-[#3a5f52] to-[#8cab46]">
              <div className="relative aspect-[16/9] w-full">
                {community.cover_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={community.cover_url} alt="" className="h-full w-full object-cover" />
                )}
              </div>
            </div>

            {/* Skool renders this row under the cover, one 24px icon + label per item, 40px apart. */}
            <div className="mt-6 flex flex-wrap items-center gap-x-10 gap-y-3 text-[14px] text-[#e4e4e4]">
              <span className="flex items-center gap-2">
                <Globe size={24} />
                Public
              </span>
              <span className="flex items-center gap-2">
                <Users size={24} />
                {formatMembers(members)} {members === 1 ? "member" : "members"}
              </span>
              <span className="flex items-center gap-2">
                <Shield size={24} />
                {priceLabel(community)}
              </span>
              <span className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-full bg-surface-3 text-[10px] font-bold text-white">
                  {creator?.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={creator.avatar_url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    initialsFrom(displayName(creator))
                  )}
                </span>
                By {displayName(creator)}
              </span>
            </div>

            <p className="mt-6 whitespace-pre-wrap text-[17px] leading-[30px] text-[#e4e4e4]">
              {community.description?.trim() || "This community hasn't added a description yet."}
            </p>
          </article>

          <ReviewsSection
            communityId={community.id}
            ratingAvg={community.rating_avg ?? null}
            ratingCount={community.rating_count ?? 0}
            reviews={reviews}
            canReview={isMember}
            myReview={myReview}
          />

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
