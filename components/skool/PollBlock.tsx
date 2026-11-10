"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";

type Option = { id: string; label: string };

export default function PollBlock({
  postId,
  options,
  counts,
  initialVote,
}: {
  postId: string;
  options: Option[];
  counts: Record<string, number>;
  initialVote: string | null;
}) {
  const [vote, setVote] = useState<string | null>(initialVote);
  const [tally, setTally] = useState<Record<string, number>>(counts);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const total = Object.values(tally).reduce((sum, value) => sum + value, 0);

  const castVote = async (optionId: string) => {
    if (busy) return;
    setBusy(true);
    setError("");

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setBusy(false);
      router.push("/login");
      return;
    }

    const previous = vote;
    const { error: upsertError } = await supabase
      .from("poll_votes")
      .upsert(
        { post_id: postId, user_id: user.id, option_id: optionId },
        { onConflict: "post_id,user_id" }
      );

    setBusy(false);

    if (upsertError) {
      setError(upsertError.message);
      return;
    }

    setTally((current) => {
      const next = { ...current };
      if (previous) next[previous] = Math.max(0, (next[previous] ?? 0) - 1);
      next[optionId] = (next[optionId] ?? 0) + 1;
      return next;
    });
    setVote(optionId);
  };

  if (options.length === 0) return null;

  return (
    <div className="mt-3 space-y-2">
      {options.map((option) => {
        const value = tally[option.id] ?? 0;
        const percent = total > 0 ? Math.round((value / total) * 100) : 0;
        const chosen = vote === option.id;

        return (
          <button
            key={option.id}
            type="button"
            onClick={() => void castVote(option.id)}
            disabled={busy}
            className={`relative flex w-full items-center justify-between overflow-hidden rounded-lg border px-3 py-2.5 text-left text-[14px] transition-colors ${
              chosen ? "border-accent/60 text-fg" : "border-white/[0.09] text-fg hover:border-white/25"
            }`}
          >
            <span
              className="absolute inset-y-0 left-0 bg-accent/15"
              style={{ width: `${percent}%` }}
              aria-hidden
            />
            <span className="relative z-10 flex items-center gap-2">
              <span
                className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${
                  chosen ? "border-accent bg-accent" : "border-white/30"
                }`}
              >
                {chosen && <span className="h-1.5 w-1.5 rounded-full bg-ink" />}
              </span>
              {option.label}
            </span>
            <span className="relative z-10 ml-3 shrink-0 text-[13px] text-mut">
              {percent}% · {value}
            </span>
          </button>
        );
      })}
      <p className="text-[12px] text-dim">
        {total} {total === 1 ? "vote" : "votes"}
        {vote ? " · Click another option to change your vote." : ""}
      </p>
      {error && <p className="text-[12px] text-danger">{error}</p>}
    </div>
  );
}
