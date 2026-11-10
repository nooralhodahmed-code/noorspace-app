"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";

const STORAGE_KEY = "ns_cookie_consent";

/* "ask" until "Got it" is stored, "done" afterwards. Read through useSyncExternalStore so the
   decision happens during render instead of in an effect; the server snapshot is "unknown", so
   the banner never appears in server HTML and its appearance needs no extra render pass. */
type Consent = "unknown" | "ask" | "done";

const listeners = new Set<() => void>();

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function getSnapshot(): Consent {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ? "done" : "ask";
  } catch {
    // Storage blocked: stay quiet rather than nag on every page.
    return "done";
  }
}

function getServerSnapshot(): Consent {
  return "unknown";
}

export default function CookieConsent() {
  const consent = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  if (consent !== "ask") return null;

  const accept = () => {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(Date.now()));
    } catch {
      /* ignore storage errors */
    }
    listeners.forEach((listener) => listener());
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
