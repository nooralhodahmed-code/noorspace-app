"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (!window.localStorage.getItem("ns_cookie_consent")) setVisible(true);
    } catch {
      /* ignore storage errors */
    }
  }, []);

  if (!visible) return null;

  const accept = () => {
    try {
      window.localStorage.setItem("ns_cookie_consent", String(Date.now()));
    } catch {
      /* ignore */
    }
    setVisible(false);
  };

  return (
    <div className="fixed inset-x-0 bottom-0 z-[95] border-t border-white/10 bg-[#2b2b2b] px-4 py-3">
      <div className="mx-auto flex max-w-[1085px] flex-wrap items-center gap-3">
        <p className="min-w-0 flex-1 text-[13px] leading-5 text-mut">
          We use essential cookies to keep you signed in and remember your preferences.{" "}
          <Link href="/privacy" className="text-link hover:underline">
            Privacy policy
          </Link>
          .
        </p>
        <button type="button" onClick={accept} className="sk-btn sk-btn-accent h-9 px-4 text-[12px]">
          Got it
        </button>
      </div>
    </div>
  );
}
