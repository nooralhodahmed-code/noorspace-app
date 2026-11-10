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
  ownerView?: boolean;
  canEdit?: boolean;
  popular?: Array<{ slug: string; name: string; avatar_url: string | null }>;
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
  ownerView = false,
  canEdit = false,
  popular = [],
}: Props) {
  const members = community.member_count ?? 0;
  const media = (community.media_urls ?? []).filter(Boolean);
  const ratingCount = community.rating_count || reviews.length;
  const ratingAvg =
    community.rating_avg ??
    (reviews.length > 0 ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0);

  const metaRow = (
    /* Skool renders this row 40px under the cover block, 16px/500, 40px apart. */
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
  );

  if (ownerView) {
    return (
      <main className="mx-auto w-full max-w-[1085px] px-3 pb-24 pt-[39px]">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[770px_271px] lg:gap-[44px]">
          <div>
            {/* Skool's owner About page is the landing-page editor, measured on
                skool.com/first-try-5070/about: card 770 wide (24/32/20 padding), title row 35px,
                preview panel 704x397 on the page grey, gold tint strip 79px, then the meta row. */}
            <article className="rounded-[10px] bg-[#333] px-8 pb-5 pt-6">
              <div className="flex h-[35px] items-center justify-between">
                <h1 className="min-w-0 truncate text-[23px] font-bold leading-[34px] text-[#e4e4e4]">
                  {community.name}
                </h1>
                <Link
                  href={`/${community.slug}/about?view=member`}
                  className="shrink-0 text-[14px] text-[#909090] hover:underline"
                >
                  View as member
                </Link>
              </div>

              <div className="mt-6 flex min-h-[397px] flex-col rounded-[10px] bg-ink p-4">
                <p className="text-[14px] text-fg">This is your landing page</p>
                <p className="mt-1 text-[14px] text-[#909090]">
                  Show people what&apos;s inside and why they should join
                </p>
                <Link
                  href={`/${community.slug}?sm=adminGeneral`}
                  className="mt-4 flex flex-1 items-center justify-center rounded-[10px] border border-dashed border-line text-[12px] font-medium uppercase tracking-wide text-[#909090] transition-colors hover:border-[#909090] hover:text-fg"
                >
                  Upload images / videos
                </Link>
              </div>

              <div className="mt-4 rounded-[10px] bg-[rgba(250,227,172,0.33)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[14px] text-fg">Get inspiration from popular groups:</p>
                  <span className="text-[12px] text-[#909090]">Only visible to you</span>
                </div>
                {popular.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-4">
                    {popular.map((row) => (
                      <Link
                        key={row.slug}
                        href={`/${row.slug}`}
                        className="flex items-center gap-2 text-[14px] text-link hover:underline"
                      >
                        <span className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-full bg-[#df1a1a] text-[10px] font-bold text-[#ffffff]">
                          {row.avatar_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={row.avatar_url} alt="" className="h-full w-full object-cover" />
                          ) : (
                            initialsFrom(row.name)
                          )}
                        </span>
                        <span className="max-w-[180px] truncate">{row.name}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {metaRow}
            </article>

            {/* Skool's 732x86 prompt under the card: placeholder copy plus EDIT. */}
            <div className="mt-4 flex items-center justify-between gap-4 rounded-[10px] border border-line bg-surface px-[14px] py-[14px]">
              <p className="text-[14px] text-[#909090]">
                Tell people what&apos;s inside and why they should join…
              </p>
              <Link
                href={`/${community.slug}?sm=adminGeneral`}
                className="shrink-0 text-[12px] font-bold tracking-wide text-[#909090] hover:text-fg"
              >
                EDIT
              </Link>
            </div>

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

  return (
    <main className="mx-auto w-full max-w-[1085px] px-3 pb-24 pt-[39px]">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[770px_271px] lg:gap-[44px]">
        <div>
          <article className="rounded-[10px] bg-[#333] px-8 pb-5 pt-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-[23px] font-bold leading-[34px] text-[#e4e4e4]">{community.name}</h1>
                {ratingCount > 0 && <RatingLine avg={ratingAvg} count={ratingCount} />}
              </div>
              {canEdit && (
                <Link
                  href={`/${community.slug}/about`}
                  className="mt-1 shrink-0 text-[14px] text-[#909090] hover:underline"
                >
                  View as owner
                </Link>
              )}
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

            {metaRow}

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
