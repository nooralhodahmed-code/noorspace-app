"use client";

import { useEffect } from "react";
import { createClient } from "@/utils/supabase/client";

function readRefCookie() {
  if (typeof document === "undefined") return null;
  const match = document.cookie.split("; ").find((entry) => entry.startsWith("ns_ref="));
  if (!match) return null;
  const value = decodeURIComponent(match.split("=").slice(1).join("=")).trim();
  return value || null;
}

export default function ReferralClaim() {
  useEffect(() => {
    const code = readRefCookie();
    if (!code) return;

    const supabase = createClient();
    void (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase.rpc("claim_affiliate_referral", {
        p_code: code,
        p_source: "signup",
      });

      if (!error) {
        document.cookie = "ns_ref=; path=/; max-age=0";
      }
    })();
  }, []);

  return null;
}
