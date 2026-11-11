"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";

export default function FollowButton({ targetId }: { targetId: string }) {
  const supabase = createClient();
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [following, setFollowing] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      setViewerId(user.id);
      const { data } = await supabase
        .from("follows")
        .select("follower_id")
        .eq("follower_id", user.id)
        .eq("following_id", targetId)
        .maybeSingle();
      setFollowing(Boolean(data));
    })();
  }, [supabase, targetId]);

  if (viewerId === targetId) return null;

  const toggle = async () => {
    if (!viewerId) {
      window.location.href = "/login";
      return;
    }
    setBusy(true);
    const next = !following;

    const { error } = next
      ? await supabase.from("follows").insert({ follower_id: viewerId, following_id: targetId })
      : await supabase.from("follows").delete().eq("follower_id", viewerId).eq("following_id", targetId);

    setBusy(false);
    if (!error || error.code === "23505") setFollowing(next);
  };

  if (!viewerId) return null;

  return (
    <button
      type="button"
      onClick={() => void toggle()}
      disabled={busy}
      className={`h-9 rounded-lg px-4 text-[13px] font-medium transition-colors ${
        following
          ? "border border-white/15 text-fg hover:border-danger/50 hover:text-danger"
          : "bg-accent text-ink hover:bg-orange-hover"
      }`}
    >
      {following ? "Following" : "Follow"}
    </button>
  );
}
