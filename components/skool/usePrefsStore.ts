"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/utils/supabase/client";

/* Preferences live in `notification_prefs`, one row per (user, community) with `community_id = null`
   for the account-wide block. Every write merges into what is already stored, so the notification
   topics and the chat switch never overwrite each other. */

export const GLOBAL_PREFS_KEY = "global";

type PrefMap = Record<string, boolean>;

export function usePrefsStore() {
  const [stored, setStored] = useState<Record<string, PrefMap>>({});
  const [error, setError] = useState("");

  const storedRef = useRef<Record<string, PrefMap>>({});
  const rowIds = useRef<Record<string, string>>({});
  const userId = useRef<string | null>(null);
  /* One writer per scope, always sending the newest value — a fast double toggle cannot land out of
     order and leave the database on the stale choice. */
  const desired = useRef<Record<string, PrefMap | undefined>>({});
  const busy = useRef<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || cancelled) return;
      userId.current = user.id;

      const { data } = await supabase
        .from("notification_prefs")
        .select("id, community_id, prefs")
        .eq("user_id", user.id);
      if (cancelled || !data) return;

      const nextStored: Record<string, PrefMap> = {};
      (data as Array<{ id: string; community_id: string | null; prefs: PrefMap | null }>).forEach((row) => {
        const key = row.community_id ?? GLOBAL_PREFS_KEY;
        nextStored[key] = row.prefs ?? {};
        rowIds.current[key] = row.id;
      });
      storedRef.current = nextStored;
      setStored(nextStored);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const write = async (key: string, prefs: PrefMap) => {
    const currentUserId = userId.current;
    if (!currentUserId) return;
    const supabase = createClient();
    const communityId = key === GLOBAL_PREFS_KEY ? null : key;
    const rowId = rowIds.current[key];

    const { error: writeError } = rowId
      ? await supabase
          .from("notification_prefs")
          .update({ prefs, updated_at: new Date().toISOString() })
          .eq("id", rowId)
      : await supabase.from("notification_prefs").insert({ user_id: currentUserId, community_id: communityId, prefs });

    if (!writeError) {
      setError("");
      return;
    }

    /* The row may have been created elsewhere meanwhile — find it, then update. */
    const { data } = await supabase
      .from("notification_prefs")
      .select("id")
      .eq("user_id", currentUserId)
      .is("community_id", communityId)
      .maybeSingle();
    const foundId = (data as { id: string } | null)?.id;
    if (foundId) {
      rowIds.current[key] = foundId;
      await supabase.from("notification_prefs").update({ prefs, updated_at: new Date().toISOString() }).eq("id", foundId);
      setError("");
      return;
    }
    setError("Could not save that preference.");
  };

  const flush = async (key: string) => {
    if (busy.current.has(key)) return;
    busy.current.add(key);
    try {
      while (desired.current[key]) {
        const next = desired.current[key]!;
        desired.current[key] = undefined;
        await write(key, next);
      }
    } finally {
      busy.current.delete(key);
    }
  };

  const setPrefs = (key: string, patch: PrefMap) => {
    const next = { ...(storedRef.current[key] ?? {}), ...patch };
    storedRef.current = { ...storedRef.current, [key]: next };
    setStored(storedRef.current);
    desired.current[key] = next;
    void flush(key);
  };

  return { stored, error, setPrefs };
}
