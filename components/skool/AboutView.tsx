import Link from "next/link";
import { Lock, Star, Tag, Users } from "lucide-react";
import { videoEmbedUrl } from "@/lib/video";
import AboutDescription from "./AboutDescription";
import AboutMediaUploader from "./AboutMediaUploader";
import DescriptionBody from "./DescriptionBody";
import PreviewBar from "./PreviewBar";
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
}: Props) {
  const members = community.member_count ?? 0;
  const media = (community.media_urls ?? []).filter(Boolean);
  const hasLandingMedia = Boolean(community.cover_url) || Boolean(community.landing_video_url) || media.length > 0;
  // Skool lets a creator check the member experience; the preview bar then replaces the card link.
  const showPreviewBar = canEdit && !ownerView;
  // Nobody reviews their own community — the creator is a member, but reviews are for members only.
  const canReview = isMember && !canEdit;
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
            <article className="rounded-[10px] border-[0.8px] border-line bg-[#333] px-8 pb-5 pt-6">
              <div className="flex h-[35px] items-center justify-between">
                <h1 className="min-w-0 truncate text-[23px] font-bold leading-[34.5px] text-[#e4e4e4]">
                  {community.name}
                </h1>
                <Link
                  href={`/${community.slug}/about?view=member`}
                  className="shrink-0 text-[16px] font-bold text-[#909090] transition-colors hover:text-fg"
                >
                  View as member
                </Link>
              </div>

              <AboutMediaUploader
                communityId={community.id}
                initialMedia={media}
                initialVideo={community.landing_video_url ?? null}
              />

              {metaRow}

              <AboutDescription communityId={community.id} initial={community.description} />

              <DescriptionBody description={community.description} showText={false} className="mt-3" />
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

  return (
    <main className="mx-auto w-full max-w-[1085px] px-3 pb-24 pt-[39px]">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[770px_271px] lg:gap-[44px]">
        <div>
          <article className="rounded-[10px] border-[0.8px] border-line bg-[#333] px-8 pb-5 pt-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-[23px] font-bold leading-[34.5px] text-[#e4e4e4]">{community.name}</h1>
                {ratingCount > 0 && <RatingLine avg={ratingAvg} count={ratingCount} />}
              </div>
              {canEdit && !showPreviewBar && (
                <Link
                  href={`/${community.slug}/about`}
                  className="mt-1 shrink-0 text-[16px] font-bold text-[#909090] transition-colors hover:text-fg"
                >
                  View as owner
                </Link>
              )}
            </div>

            {hasLandingMedia && (
              <div className="mt-6 flex flex-col gap-2">
                {community.cover_url && (
                  <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[10px] border-[0.8px] border-line bg-[#e4e4e4]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={community.cover_url} alt="" className="h-full w-full object-cover" />
                  </div>
                )}

                {community.landing_video_url && videoEmbedUrl(community.landing_video_url) && (
                  <div className="relative aspect-[16/9] w-full overflow-hidden rounded-[10px] bg-black">
                    <iframe
                      src={videoEmbedUrl(community.landing_video_url) ?? ""}
                      title="Community intro video"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="absolute inset-0 h-full w-full"
                    />
                  </div>
                )}

                {media.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto">
                    {media.map((url) => (
                      <div key={url} className="h-[90px] w-[90px] shrink-0 overflow-hidden rounded-[10px] bg-surface-3">
                        {/\.(mp4|webm|mov|m4v)(\?|$)/i.test(url) ? (
                          <video src={url} className="h-full w-full object-cover" muted playsInline />
                        ) : (
                          <div className="h-full w-full bg-center bg-cover" style={{ backgroundImage: `url("${url}")` }} />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {metaRow}

            {community.description?.trim() && <DescriptionBody description={community.description} className="mt-10" />}

            {(reviews.length > 0 || canReview) && (
              <ReviewsSection
                communityId={community.id}
                ratingAvg={ratingCount > 0 ? ratingAvg : null}
                ratingCount={ratingCount}
                reviews={reviews}
                canReview={canReview}
                myReview={myReview}
              />
            )}
          </article>

          {showPreviewBar && <PreviewBar slug={community.slug} current="About" />}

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
