"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { GLOBAL_OPTIONS, communityOptions, defaultPrefs, resolvePrefs } from "@/lib/notification-prefs";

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
  const options = useMemo(
    () => (communityId ? communityOptions(isOwner) : GLOBAL_OPTIONS),
    [communityId, isOwner]
  );
  const [prefs, setPrefs] = useState<Record<string, boolean>>(() => defaultPrefs(options));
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
        setPrefs(resolvePrefs(row.prefs ?? undefined, options));
      }
      setLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [communityId, options]);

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
            : "My notifications for this community."}
        </p>
      )}

      <div className="space-y-1">
        {options.map((option) => (
          <div key={option.key} className="flex items-center justify-between gap-4 border-b border-white/[0.07] py-4">
            <p className="text-[14px] font-medium text-fg">{option.label}</p>
            <Switch on={prefs[option.key] !== false} onChange={(value) => void toggle(option.key, value)} />
          </div>
        ))}
      </div>

      <p className="mt-3 h-4 text-[11px] text-dim">{loading ? "Loading…" : status}</p>
    </div>
  );
}
