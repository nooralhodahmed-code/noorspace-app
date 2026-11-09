"use client";

import { useMemo, useState } from "react";
import { ArrowUpDown, Star } from "lucide-react";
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

const PAGE = 5;

function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="flex items-center gap-[2px] text-[#ffbd25]">
      {[1, 2, 3, 4, 5].map((index) => (
        <Star
          key={index}
          size={size}
          className={index <= Math.round(value) ? "fill-[#ffbd25]" : "fill-transparent"}
        />
      ))}
    </span>
  );
}

/* Measured on the Skool community About page: the reviews block lives inside the
   same #333 card, 32px under the description. Header = 22px star + "4.9 · 138 reviews"
   at 23/700 with a 40x40 sort button (Top / Recent) on the right. Each review is a
   40px avatar next to a #222 card (radius 15, padding 12/13) with name, 16px stars and
   16px/24 body. Five are shown, then a 16/700 "See more" link. */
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
  const [sort, setSort] = useState<"Top" | "Recent">("Top");
  const [menuOpen, setMenuOpen] = useState(false);
  const [visible, setVisible] = useState(PAGE);

  const sorted = useMemo(() => {
    const copy = [...reviews];
    if (sort === "Top") {
      copy.sort((a, b) => b.rating - a.rating || +new Date(b.created_at) - +new Date(a.created_at));
    } else {
      copy.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
    }
    return copy;
  }, [reviews, sort]);

  return (
    <section className="mt-8">
      <div className="flex h-[35px] items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Star size={22} className="fill-[#ffbd25] text-[#ffbd25]" />
          <span className="text-[23px] font-bold leading-[34px] text-[#e4e4e4]">
            {ratingCount > 0
              ? `${(ratingAvg ?? 0).toFixed(1)} · ${ratingCount} review${ratingCount === 1 ? "" : "s"}`
              : "No reviews yet"}
          </span>
        </div>

        {reviews.length > 1 && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-label="Sort reviews"
              className="flex h-10 w-10 items-center justify-center rounded-md text-white/70 hover:bg-white/10 hover:text-white"
            >
              <ArrowUpDown size={16} />
            </button>
            {menuOpen && (
              <>
                <div className="fixed inset-0 z-[60]" onClick={() => setMenuOpen(false)} />
                <div className="absolute right-0 top-11 z-[61] w-[132px] rounded-[10px] bg-[#333] py-2 shadow-[0_4px_8.4px_rgba(0,0,0,0.75)]">
                  {(["Top", "Recent"] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => {
                        setSort(option);
                        setMenuOpen(false);
                        setVisible(PAGE);
                      }}
                      className={`block w-full px-4 py-2 text-left text-[16px] font-bold ${
                        sort === option ? "bg-accent text-ink" : "text-[#e4e4e4] hover:text-white"
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {canReview && (
        <div className="mt-4">
          <ReviewForm communityId={communityId} existing={myReview} />
        </div>
      )}

      <div className="mt-6 flex flex-col gap-4">
        {sorted.slice(0, visible).map((review) => (
          <div key={review.id} className="flex gap-2">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-3 text-[12px] font-medium text-white">
              {review.authorAvatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={review.authorAvatar} alt="" loading="lazy" className="h-full w-full object-cover" />
              ) : (
                initialsFrom(review.authorName)
              )}
            </span>

            <div className="min-w-0 flex-1 rounded-[15px] bg-[#222] px-[13px] py-3">
              <div className="flex items-center gap-3">
                <span className="text-[14px] font-bold text-[#e4e4e4]">{review.authorName}</span>
                <Stars value={review.rating} />
              </div>
              {review.body && (
                <p className="mt-1 whitespace-pre-wrap text-[16px] leading-6 text-[#e4e4e4]">{review.body}</p>
              )}
            </div>
          </div>
        ))}
      </div>

      {visible < sorted.length && (
        <button
          type="button"
          onClick={() => setVisible((count) => count + PAGE)}
          className="mt-4 flex h-6 items-center text-[16px] font-bold text-[#909090] hover:text-[#e4e4e4]"
        >
          See more
        </button>
      )}
    </section>
  );
}

