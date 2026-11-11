"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpDown, MoreHorizontal, Pencil, Star, Trash2 } from "lucide-react";
import ReviewForm from "./ReviewForm";
import { createClient } from "@/utils/supabase/client";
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
    <span className="flex items-center gap-[2px] text-orange">
      {[1, 2, 3, 4, 5].map((index) => (
        <Star
          key={index}
          size={size}
          className={index <= Math.round(value) ? "fill-orange" : "fill-transparent"}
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
  myReview: myReviewProp,
}: {
  communityId: string;
  ratingAvg: number | null;
  ratingCount: number;
  reviews: ReviewItem[];
  canReview: boolean;
  myReview: { rating: number; body: string | null } | null;
}) {
  const [sort, setSort] = useState<"Top" | "Recent">("Top");
  const [writeOpen, setWriteOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [visible, setVisible] = useState(PAGE);
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [myReview, setMyReview] = useState(myReviewProp);
  const [editing, setEditing] = useState(false);
  const [openMenuFor, setOpenMenuFor] = useState<string | null>(null);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const [removeError, setRemoveError] = useState("");
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    void (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setViewerId(user?.id ?? null);
    })();
  }, []);

  const remove = async (review: ReviewItem) => {
    const supabase = createClient();
    const { error } = await supabase.from("community_reviews").delete().eq("id", review.id);
    if (error) {
      setRemoveError(error.message);
      return;
    }
    setRemovedIds((current) => [...current, review.id]);
    setMyReview(null);
    setConfirmingId(null);
    setOpenMenuFor(null);
    router.refresh();
  };

  const sorted = useMemo(() => {
    const copy = reviews.filter((review) => !removedIds.includes(review.id));
    if (sort === "Top") {
      copy.sort((a, b) => b.rating - a.rating || +new Date(b.created_at) - +new Date(a.created_at));
    } else {
      copy.sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
    }
    return copy;
  }, [reviews, sort, removedIds]);

  return (
    <section className={ratingCount > 0 ? "mt-8" : "mt-6"}>
      {ratingCount > 0 && (
        <div className="flex h-[35px] items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Star size={22} className="fill-orange text-orange" />
            <span className="text-[23px] font-bold leading-[34px] text-[#e4e4e4]">
              {(ratingAvg ?? 0).toFixed(1)} · {ratingCount} review{ratingCount === 1 ? "" : "s"}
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
      )}

      {canReview && !myReview && !editing && !writeOpen && (
        <button
          type="button"
          onClick={() => setWriteOpen(true)}
          className="mt-4 h-6 cursor-pointer text-[16px] font-bold text-[#909090] transition-colors hover:text-fg"
        >
          Write a review
        </button>
      )}

      {canReview && (editing || (writeOpen && !myReview)) && (
        <div className="mt-4">
          <ReviewForm
            key={editing ? `edit-${myReview?.rating ?? 0}-${myReview?.body ?? ""}` : "new"}
            communityId={communityId}
            existing={editing ? myReview : null}
            onSaved={(saved) => {
              setMyReview(saved);
              setEditing(false);
              setWriteOpen(false);
            }}
            onCancel={() => {
              if (editing) setEditing(false);
              else setWriteOpen(false);
            }}
          />
        </div>
      )}

      {removeError && <p className="mt-3 text-[12px] text-danger">{removeError}</p>}

      <div className="mt-6 flex flex-col gap-4">
        {sorted.slice(0, visible).map((review) => {
          const mine = Boolean(viewerId && review.member_id === viewerId);
          return (
            <div key={review.id} className="flex gap-2">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#df1a1a] avatar-shell text-[12px] font-medium text-white">
                {review.authorAvatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={review.authorAvatar} alt="" loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  initialsFrom(review.authorName)
                )}
              </span>

              <div className="min-w-0 flex-1 rounded-[15px] bg-[#222] px-[13px] py-3">
                <div className="flex items-start gap-3">
                  <span className="text-[14px] font-bold text-[#e4e4e4]">{review.authorName}</span>
                  <Stars value={review.rating} />

                  {mine && (
                    <div className="relative ml-auto">
                      <button
                        type="button"
                        onClick={() => setOpenMenuFor((current) => (current === review.id ? null : review.id))}
                        aria-label="Review options"
                        className="flex h-7 w-7 items-center justify-center rounded-full text-[#909090] hover:bg-white/[0.07] hover:text-white"
                      >
                        <MoreHorizontal size={16} />
                      </button>

                      {openMenuFor === review.id && (
                        <>
                          <div className="fixed inset-0 z-[60]" onClick={() => setOpenMenuFor(null)} />
                          <div className="absolute right-0 top-full z-[61] mt-1 w-max min-w-[156px] overflow-hidden rounded-lg border border-white/10 bg-surface-3 py-1 shadow-xl">
                            {confirmingId !== review.id ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditing(true);
                                    setOpenMenuFor(null);
                                  }}
                                  className="flex w-full items-center gap-2 whitespace-nowrap px-3 py-2 text-left text-[13px] text-fg hover:bg-white/[0.07]"
                                >
                                  <Pencil size={14} />
                                  Edit review
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmingId(review.id)}
                                  className="flex w-full items-center gap-2 whitespace-nowrap px-3 py-2 text-left text-[13px] text-danger hover:bg-white/[0.07]"
                                >
                                  <Trash2 size={14} />
                                  Delete review
                                </button>
                              </>
                            ) : (
                              <div className="px-3 py-2">
                                <p className="text-[12px] text-mut">Delete this review?</p>
                                <div className="mt-2 flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => void remove(review)}
                                    className="flex-1 rounded-md bg-danger px-2 py-1.5 text-[12px] font-semibold text-white hover:opacity-90"
                                  >
                                    Delete
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmingId(null)}
                                    className="flex-1 rounded-md border border-white/15 px-2 py-1.5 text-[12px] font-semibold text-fg hover:border-white/30"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
                {review.body && (
                  <p className="mt-1 whitespace-pre-wrap text-[16px] leading-6 text-[#e4e4e4]">{review.body}</p>
                )}
              </div>
            </div>
          );
        })}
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

