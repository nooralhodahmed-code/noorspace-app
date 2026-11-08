"use client";

import { useEffect } from "react";
import { createClient } from "@/utils/supabase/client";
import { countryFromTimezone } from "@/lib/countries";

/**
 * Keeps profiles.last_seen_at fresh so community "Online" counts are real.
 * Pings now, then every 60s, and whenever the tab becomes visible again.
 */
export default function PresenceHeartbeat() {
  useEffect(() => {
    const supabase = createClient();
    let cancelled = false;

    const touch = async () => {
      if (cancelled) return;
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      // First visit: infer a default country from the browser timezone (user can change it in Settings).
      const { data: row } = await supabase.from("profiles").select("country").eq("id", user.id).maybeSingle();
      if (row && !(row as { country: string | null }).country) {
        const guess = countryFromTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone);
        if (guess) await supabase.from("profiles").update({ country: guess }).eq("id", user.id);
      }

      await supabase.rpc("touch_presence");
    };

    void touch();
    const interval = window.setInterval(touch, 60_000);

    const onVisible = () => {
      if (document.visibilityState === "visible") void touch();
    };

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, []);

  return null;
}
