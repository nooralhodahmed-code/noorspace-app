"use client";

import { useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { ALPHA_COUNTRIES } from "@/lib/country-list";

/* Country picker for the profile: a searchable list over the canonical alphabetical country list
   in lib/country-list.ts (ISO codes from libphonenumber-js + Intl.DisplayNames), never a hand-written
   array, instead of a raw <select>. The trigger
   is the same outlined 52-tall field the other profile inputs use, so the label sits on the border. */

export function flagOf(code: string) {
  return code.replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)));
}

export default function CountrySelect({
  value,
  onChange,
  label = "Country",
}: {
  value: string;
  onChange: (code: string) => void;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const panelRef = useRef<HTMLDivElement>(null);

  const selected = ALPHA_COUNTRIES.find((country) => country.code === value) ?? null;
  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return ALPHA_COUNTRIES;
    return ALPHA_COUNTRIES.filter(
      (country) =>
        country.name.toLowerCase().includes(needle) || country.code.toLowerCase().includes(needle)
    );
  }, [query]);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="relative flex h-[52px] w-full items-center gap-2 rounded-[4px] border-[0.8px] border-line bg-surface px-3.5 text-left text-[16px] leading-6 text-fg"
      >
        <span className="pointer-events-none absolute -top-[9px] left-3 bg-surface px-[5px] text-[13px] leading-[19.5px] text-mut">
          {label}
        </span>
        {selected ? (
          <>
            <span aria-hidden>{flagOf(selected.code)}</span>
            <span className="truncate">{selected.name}</span>
          </>
        ) : (
          <span className="text-mut">Select country</span>
        )}
        <ChevronDown size={16} className={`ml-auto shrink-0 text-mut transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            ref={panelRef}
            role="listbox"
            className="absolute left-0 right-0 top-[56px] z-50 overflow-hidden rounded-[10px] border-[0.8px] border-line bg-surface shadow-[0_4px_8.4px_rgba(0,0,0,0.35)]"
          >
            <div className="flex h-11 items-center gap-2 border-b border-line px-3">
              <Search size={15} className="shrink-0 text-mut" />
              <input
                autoFocus
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search country"
                className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-fg outline-none placeholder:text-mut"
              />
            </div>
            <div className="max-h-[240px] overflow-y-auto py-1">
              {results.length === 0 ? (
                <p className="px-3 py-3 text-[14px] text-mut">No country matches.</p>
              ) : (
                results.map((country) => {
                  const active = country.code === value;
                  return (
                    <button
                      key={country.code}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        onChange(country.code);
                        setOpen(false);
                        setQuery("");
                      }}
                      className={`flex h-10 w-full items-center gap-2 px-3 text-left text-[14px] transition-colors hover:bg-raise ${
                        active ? "font-bold text-fg" : "text-fg"
                      }`}
                    >
                      <span aria-hidden>{flagOf(country.code)}</span>
                      <span className="min-w-0 flex-1 truncate">{country.name}</span>
                      {active && <Check size={15} className="shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
