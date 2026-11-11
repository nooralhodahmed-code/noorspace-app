"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";

type Option = { key: string; title: string; body: string; defaultOn: boolean };

const GLOBAL_OPTIONS: Option[] = [
  { key: "email", title: "Email notifications", body: "Email me about activity in your communities.", defaultOn: true },
  { key: "sound", title: "Sound and blinking tab", body: "Play a sound when someone messages you.", defaultOn: true },
  { key: "weekly", title: "Weekly digest email", body: "A weekly summary of popular posts.", defaultOn: true },
  { key: "daily", title: "Daily notifications email", body: "Daily activity from your communities.", defaultOn: false },
  { key: "events", title: "Event reminders", body: "Remind me before events I RSVP to.", defaultOn: true },
  { key: "mentions", title: "Mentions and replies", body: "Notify me when someone mentions or replies to me.", defaultOn: true },
];

const MEMBER_OPTIONS: Option[] = [
  { key: "new_posts", title: "New posts", body: "Email me when someone posts in this community.", defaultOn: true },
  { key: "new_comments", title: "Comments on my posts", body: "Email me when someone comments on my post.", defaultOn: true },
  { key: "mentions", title: "Mentions and replies", body: "Notify me when I'm mentioned or replied to.", defaultOn: true },
  { key: "events", title: "Event reminders", body: "Remind me before events I RSVP to.", defaultOn: true },
  { key: "chat", title: "Chat messages", body: "Email me when I receive a direct message.", defaultOn: false },
];

const OWNER_OPTIONS: Option[] = [
  { key: "new_member", title: "New member joined", body: "Email me when someone joins this community.", defaultOn: true },
  { key: "new_posts", title: "New posts", body: "Email me when a member publishes a post.", defaultOn: false },
  { key: "new_comments", title: "New comments", body: "Email me when members comment in this community.", defaultOn: false },
  { key: "pending_requests", title: "Join requests and reports", body: "Alert me about join requests and reported content.", defaultOn: true },
  { key: "weekly_summary", title: "Weekly admin summary", body: "A weekly digest of members, posts and revenue.", defaultOn: true },
];

function Switch({ on, onChange }: { on: boolean; onChange: (value: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      aria-pressed={on}
      aria-label={on ? "Turn off" : "Turn on"}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-accent" : "bg-white/15"}`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full transition-transform ${
          on ? "left-[22px] bg-ink" : "left-0.5 bg-white/70"
        }`}
      />
    </button>
  );
}

export default function NotificationPrefsForm({
  communityId = null,
  isOwner = false,
}: {
  communityId?: string | null;
  isOwner?: boolean;
}) {
  const options = communityId ? (isOwner ? OWNER_OPTIONS : MEMBER_OPTIONS) : GLOBAL_OPTIONS;
  const [prefs, setPrefs] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(options.map((option) => [option.key, option.defaultOn]))
  );
  const [rowId, setRowId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || cancelled) {
        setLoading(false);
        return;
      }
      setUserId(user.id);

      let query = supabase.from("notification_prefs").select("id, prefs").eq("user_id", user.id);
      query = communityId ? query.eq("community_id", communityId) : query.is("community_id", null);
      const { data } = await query.maybeSingle();

      if (cancelled) return;

      if (data) {
        const row = data as { id: string; prefs: Record<string, boolean> | null };
        setRowId(row.id);
        setPrefs((current) => ({ ...current, ...(row.prefs ?? {}) }));
      }
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [communityId]);

  const toggle = async (key: string, value: boolean) => {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    if (!userId) return;

    setStatus("Saving…");
    const supabase = createClient();

    if (rowId) {
      await supabase
        .from("notification_prefs")
        .update({ prefs: next, updated_at: new Date().toISOString() })
        .eq("id", rowId);
    } else {
      const { data } = await supabase
        .from("notification_prefs")
        .insert({ user_id: userId, community_id: communityId, prefs: next })
        .select("id")
        .single();
      if (data) setRowId((data as { id: string }).id);
    }

    setStatus("Saved");
    window.setTimeout(() => setStatus(""), 1200);
  };

  return (
    <div>
      {communityId && (
        <p className="mb-3 text-[12px] text-dim">
          {isOwner
            ? "Owner alerts for this community — these are admin notifications, not member ones."
            : "Your notifications for this community."}
        </p>
      )}

      <div className="space-y-1">
        {options.map((option) => (
          <div key={option.key} className="flex items-center justify-between gap-4 border-b border-white/[0.07] py-4">
            <div>
              <p className="text-[14px] font-medium text-fg">{option.title}</p>
              <p className="text-[12px] text-dim">{option.body}</p>
            </div>
            <Switch on={Boolean(prefs[option.key])} onChange={(value) => void toggle(option.key, value)} />
          </div>
        ))}
      </div>

      <p className="mt-3 h-4 text-[11px] text-dim">{loading ? "Loading…" : status}</p>
    </div>
  );
}
