"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { getCountries, getCountryCallingCode, type CountryCode } from "libphonenumber-js";
import { useLocale } from "./LocaleProvider";

/* Country-code picker for the WhatsApp field.

   The list is the full ISO set that SaaS phone inputs use, taken from libphonenumber-js
   (244 countries) with localized country names from Intl.DisplayNames — never a hand-written
   subset. Each row shows the country name plus its dialing code, e.g. "Egypt · +20". */

export type Country = { iso: CountryCode; name: string; dial: string };

export function countryName(iso: CountryCode, locale: string) {
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(iso) ?? iso;
  } catch {
    return iso;
  }
}

export function buildCountries(locale: string): Country[] {
  const display = (() => {
    try {
      return new Intl.DisplayNames([locale], { type: "region" });
    } catch {
      return null;
    }
  })();

  return getCountries()
    .map((iso) => ({
      iso,
      name: display?.of(iso) ?? iso,
      dial: `+${getCountryCallingCode(iso)}`,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, locale));
}

export function guessCountry(locale: string): Country {
  const countries = buildCountries(locale);
  if (typeof navigator !== "undefined") {
    const region = (navigator.languages?.[0] ?? navigator.language ?? "").split("-")[1]?.toUpperCase();
    const match = countries.find((country) => country.iso === region);
    if (match) return match;
  }
  return countries.find((country) => country.iso === "US") ?? countries[0];
}

export default function PhoneField({
  value,
  onChange,
  country,
  onCountryChange,
  onBlur,
}: {
  value: string;
  onChange: (value: string) => void;
  country: Country;
  onCountryChange: (country: Country) => void;
  onBlur?: () => void;
}) {
  const { locale } = useLocale();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);

  const countries = useMemo(() => buildCountries(locale), [locale]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return countries;
    return countries.filter(
      (item) =>
        item.name.toLowerCase().includes(needle) ||
        item.iso.toLowerCase() === needle ||
        item.dial.replace("+", "").startsWith(needle.replace("+", ""))
    );
  }, [countries, query]);

  // Keep the highlighted row in view while the list moves with the keyboard.
  useEffect(() => {
    if (!open) return;
    const row = listRef.current?.children[activeIndex] as HTMLElement | undefined;
    row?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, open]);

  const choose = (item: Country) => {
    onCountryChange(item);
    setOpen(false);
    setQuery("");
  };

  const onSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => Math.min(index + 1, results.length - 1));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(Math.max(results.length - 1, 0));
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      const item = results[activeIndex];
      if (item) choose(item);
    }
  };

  return (
    <div className="relative" ref={rootRef}>
      <div className="flex h-[52px] w-full items-center rounded-[4px] border-[0.8px] border-line bg-surface pl-2 pr-[14px] focus-within:border-mut">
        <button
          type="button"
          onClick={() => {
            setOpen((current) => !current);
            setQuery("");
            const index = countries.findIndex((item) => item.iso === country.iso);
            setActiveIndex(index >= 0 ? index : 0);
          }}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={`Country code: ${country.name} ${country.dial}`}
          className="flex h-9 shrink-0 items-center gap-1 rounded-[4px] px-2 text-[15px] tabular-nums text-fg transition-colors hover:bg-raise"
        >
          {country.dial}
          <ChevronDown size={13} className="text-dim" />
        </button>

        <span className="mx-1 h-6 w-px shrink-0 bg-line" />

        <input
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          value={value}
          onBlur={onBlur}
          onChange={(event) => onChange(event.target.value.replace(/[^\d\s]/g, "").slice(0, 18))}
          placeholder="WhatsApp number"
          className="h-full min-w-0 flex-1 bg-transparent pl-2 text-[16px] text-fg outline-none placeholder:text-dim"
        />
      </div>

      {open && (
        <div className="absolute left-0 right-0 top-[56px] z-[60] overflow-hidden rounded-[8px] border-[0.8px] border-line bg-surface shadow-[0_4px_8.4px_rgba(0,0,0,0.35)]">
          <div className="flex items-center gap-2 border-b border-line px-3 py-2">
            <Search size={15} className="shrink-0 text-dim" />
            <input
              autoFocus
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={onSearchKeyDown}
              placeholder="Search country or code"
              className="h-8 w-full bg-transparent text-[14px] text-fg outline-none placeholder:text-dim"
            />
          </div>

          <ul role="listbox" ref={listRef} className="max-h-[228px] overflow-y-auto py-1">
            {results.length === 0 ? (
              <li className="px-3 py-3 text-[13px] text-dim">No country found.</li>
            ) : (
              results.map((item, index) => {
                const active = item.iso === country.iso;
                const highlighted = index === activeIndex;
                return (
                  <li key={item.iso}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={active}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => choose(item)}
                      className={`flex w-full items-center gap-3 px-3 py-2 text-left text-[14px] ${
                        highlighted
                          ? "bg-raise text-fg"
                          : active
                            ? "bg-accent/15 text-fg"
                            : "text-fg"
                      }`}
                    >
                      <span className="min-w-0 flex-1 truncate">{item.name}</span>
                      <span className="shrink-0 tabular-nums text-mut">{item.dial}</span>
                      {active && <Check size={14} className="shrink-0 text-accent" />}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

export { getCountries };
