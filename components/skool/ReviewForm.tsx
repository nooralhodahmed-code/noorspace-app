"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Star } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

export default function ReviewForm({
  communityId,
  existing,
  onSaved,
  onCancel,
}: {
  communityId: string;
  existing?: { rating: number; body: string | null } | null;
  onSaved?: (review: { rating: number; body: string | null }) => void;
  onCancel?: () => void;
}) {
  const router = useRouter();
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [body, setBody] = useState(existing?.body ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const submit = async () => {
    if (rating < 1) {
      setError("Pick a rating first.");
      return;
    }
    setSaving(true);
    setError("");

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setSaving(false);
      setError("You must be signed in.");
      return;
    }

    const { error: saveError } = await supabase.from("community_reviews").upsert(
      {
        community_id: communityId,
        member_id: user.id,
        rating,
        body: body.trim() || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "community_id,member_id" }
    );

    setSaving(false);
    if (saveError) {
      setError(saveError.message);
      return;
    }

    const saved = { rating, body: body.trim() || null };
    setDone(true);
    router.refresh();
    onSaved?.(saved);
  };

  return (
    <div className="rounded-lg border border-white/[0.08] bg-surface-2 p-4">
      <p className="text-[14px] font-medium text-fg">{existing ? "Your review" : "Write a review"}</p>
      <p className="mt-1 text-[12px] text-dim">Members can leave one review per community.</p>

      <div className="mt-3 flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((value) => {
          const active = value <= (hover || rating);
          return (
            <button
              key={value}
              type="button"
              onMouseEnter={() => setHover(value)}
              onMouseLeave={() => setHover(0)}
              onClick={() => setRating(value)}
              aria-label={`${value} star${value === 1 ? "" : "s"}`}
              className="p-0.5"
            >
              <Star
                size={22}
                className={active ? "fill-[#f0b429] text-[#f0b429]" : "text-[#6f6f6f]"}
              />
            </button>
          );
        })}
      </div>

      <textarea
        value={body}
        onChange={(event) => setBody(event.target.value.slice(0, 500))}
        rows={3}
        placeholder="What was your experience?"
        className="mt-3 w-full resize-none rounded-lg border border-white/10 bg-ink p-3 text-[14px] text-fg outline-none placeholder:text-dim focus:border-white/25"
      />

      {error && <p className="mt-2 text-[12px] text-danger">{error}</p>}
      {done && !error && <p className="mt-2 text-[12px] text-ok">Review saved.</p>}

      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={() => void submit()}
          disabled={saving}
          className="sk-btn sk-btn-accent h-9 px-4 text-[12px]"
        >
          {saving && <Loader2 size={14} className="animate-spin" />}
          {existing ? "Update review" : "Post review"}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} disabled={saving} className="sk-btn h-9 px-4 text-[12px]">
            Cancel
          </button>
        )}
      </div>
    </div>
  );
}
