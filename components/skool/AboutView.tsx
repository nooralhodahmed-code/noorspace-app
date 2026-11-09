import GroupSidebar from "./GroupSidebar";
import JoinButton from "./JoinButton";
import ReviewsSection, { type ReviewItem } from "./ReviewsSection";
import {
  displayName,
  formatMembers,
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
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 className="text-[32px] font-bold leading-tight text-white md:text-[38px]">{community.name}</h1>
              <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-mut">
                <span>Public</span>
                <span className="text-dim">·</span>
                <span>{formatMembers(members)} {members === 1 ? "member" : "members"}</span>
                <span className="text-dim">·</span>
                <span>{priceLabel(community)}</span>
                <span className="text-dim">·</span>
                <span>
                  By {displayName(creator)} <span className="text-[11px]">💎</span>
                </span>
              </p>
            </div>

            <div className="w-full sm:w-[220px]">
              <JoinButton
                communityId={community.id}
                slug={community.slug}
                isLoggedIn={isLoggedIn}
                isMember={isMember}
                priceLabel={priceLabel(community)}
                inviteToken={inviteToken}
              />
            </div>
          </div>

          <div className="mt-6 overflow-hidden rounded-xl border border-white/[0.07] bg-gradient-to-br from-[#2f4f7d] via-[#3a5f52] to-[#8cab46]">
            <div className="relative aspect-[16/9] w-full">
              {community.cover_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={community.cover_url} alt="" className="h-full w-full object-cover" />
              )}
            </div>
          </div>

          <article className="mt-8 whitespace-pre-wrap text-[17px] leading-[30px] text-white/85">
            {community.description?.trim() || "This community hasn't added a description yet."}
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

        <GroupSidebar community={community} creator={creator} isMember={isMember} />
      </div>
    </main>
  );
}
