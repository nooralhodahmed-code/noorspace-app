import { Star } from "lucide-react";
import ReviewForm from "./ReviewForm";
import { initialsFrom } from "@/lib/format";

export type ReviewItem = {
  id: string;
  rating: number;
  body: string | null;
  created_at: string;
  member_id: string;
  authorName: string;
  authorAvatar: string | null;
};

function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((index) => (
        <Star
          key={index}
          size={size}
          className={index <= Math.round(value) ? "fill-[#f0b429] text-[#f0b429]" : "text-[#5c5c5c]"}
        />
      ))}
    </span>
  );
}

export default function ReviewsSection({
  communityId,
  ratingAvg,
  ratingCount,
  reviews,
  canReview,
  myReview,
}: {
  communityId: string;
  ratingAvg: number | null;
  ratingCount: number;
  reviews: ReviewItem[];
  canReview: boolean;
  myReview: { rating: number; body: string | null } | null;
}) {
  return (
    <section className="mt-10 border-t border-white/[0.07] pt-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[22px] font-medium text-fg">Reviews</h2>
          {ratingCount > 0 ? (
            <div className="mt-1 flex items-center gap-2 text-[14px] text-mut">
              <Stars value={ratingAvg ?? 0} size={16} />
              <span className="font-medium text-fg">{(ratingAvg ?? 0).toFixed(1)}</span>
              <span className="text-dim">
                ({ratingCount} review{ratingCount === 1 ? "" : "s"})
              </span>
            </div>
          ) : (
            <p className="mt-1 text-[14px] text-dim">No reviews yet.</p>
          )}
        </div>
      </div>

      {canReview && (
        <div className="mt-4">
          <ReviewForm communityId={communityId} existing={myReview} />
        </div>
      )}

      <div className="mt-5 space-y-4">
        {reviews.map((review) => (
          <div key={review.id} className="flex gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-3 text-[11px] font-medium text-white">
              {review.authorAvatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={review.authorAvatar} alt="" loading="lazy" className="h-full w-full object-cover" />
              ) : (
                initialsFrom(review.authorName)
              )}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[13px]">
                <span className="font-medium text-fg">{review.authorName}</span>
                <Stars value={review.rating} />
                <span className="text-dim">
                  {new Date(review.created_at).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
              </div>
              {review.body && <p className="mt-1 whitespace-pre-wrap text-[14px] leading-6 text-mut">{review.body}</p>}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
