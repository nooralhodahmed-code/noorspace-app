"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";

/* Skool's header search: one 48-tall pill carrying the query and submitting to the group's
   `/-/search` page (their results page has no second input). A plain GET form keeps it working
   before hydration, the router call keeps the transition client-side. */
function HeaderSearchField({ slug, placeholder }: { slug: string; placeholder: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const [draft, setDraft] = useState<string | null>(null);
  const value = draft ?? params.get("q") ?? "";

  return (
    <form
      action={`/${slug}/-/search`}
      onSubmit={(event) => {
        event.preventDefault();
        const term = value.trim();
        if (!term) return;
        router.push(`/${slug}/-/search?q=${encodeURIComponent(term)}`);
      }}
      className="relative flex h-12 w-full items-center"
    >
      <Search size={18} className="pointer-events-none absolute start-4 text-mut" aria-hidden="true" />
      <input
        name="q"
        value={value}
        onChange={(event) => setDraft(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        autoComplete="off"
        className="h-12 w-full rounded-[10px] bg-[#444444] ps-10 pe-3 text-[16px] text-fg outline-none placeholder:text-mut focus:ring-1 focus:ring-line"
      />
    </form>
  );
}

export default function HeaderSearch({ slug, placeholder }: { slug: string; placeholder: string }) {
  return (
    <Suspense fallback={<div className="h-12 w-full rounded-[10px] bg-[#444444]" aria-hidden="true" />}>
      <HeaderSearchField slug={slug} placeholder={placeholder} />
    </Suspense>
  );
}