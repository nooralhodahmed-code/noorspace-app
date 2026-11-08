"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("Unhandled app error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink px-5 py-16">
      <div className="w-full max-w-[460px] text-center">
        <p className="text-[13px] font-semibold uppercase tracking-[1px] text-dim">Something broke</p>
        <h1 className="mt-3 text-[26px] font-bold leading-tight text-fg">This page hit an error</h1>
        <p className="mt-3 text-[15px] leading-6 text-mut">
          Nothing was lost. Try again — if it keeps happening, reload the page or head back home.
        </p>
        {error.digest && <p className="mt-3 text-[12px] text-dim">Reference: {error.digest}</p>}

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button type="button" onClick={reset} className="sk-btn sk-btn-accent h-11 px-6">
            Try again
          </button>
          <Link href="/" className="sk-btn h-11 px-6">
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}
