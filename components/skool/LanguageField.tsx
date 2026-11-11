"use client";

import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { flagOf } from "./CountrySelect";

/* Language picker: the same outlined field the profile uses, with a small popover instead of a
   raw <select>. Flags are generated from the region code at runtime, so no mojibake. */

const LANGUAGES = [
  { code: "en" as const, label: "English", region: "US" },
  { code: "ar" as const, label: "العربية", region: "EG" },
];

export default function LanguageField({
  value,
  onChange,
}: {
  value: "en" | "ar";
  onChange: (next: "en" | "ar") => void;
}) {
  const [open, setOpen] = useState(false);
  const active = LANGUAGES.find((language) => language.code === value) ?? LANGUAGES[0];

  return (
    <div className="relative mt-2">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex h-[52px] w-full items-center gap-2 rounded-[4px] border-[0.8px] border-line bg-surface px-3.5 text-left text-[16px] leading-6 text-fg"
      >
        <span aria-hidden>{flagOf(active.region)}</span>
        <span className="truncate">{active.label}</span>
        <ChevronDown size={16} className={`ml-auto shrink-0 text-mut transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div
            role="listbox"
            className="absolute left-0 right-0 top-[56px] z-50 overflow-hidden rounded-[10px] border-[0.8px] border-line bg-surface py-1 shadow-[0_4px_8.4px_rgba(0,0,0,0.35)]"
          >
            {LANGUAGES.map((language) => {
              const selected = language.code === value;
              return (
                <button
                  key={language.code}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onClick={() => {
                    onChange(language.code);
                    setOpen(false);
                  }}
                  className={`flex h-11 w-full items-center gap-2 px-3.5 text-left text-[15px] transition-colors hover:bg-raise ${
                    selected ? "font-bold text-fg" : "text-fg"
                  }`}
                >
                  <span aria-hidden>{flagOf(language.region)}</span>
                  <span className="min-w-0 flex-1 truncate">{language.label}</span>
                  {selected && <Check size={15} className="shrink-0" />}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
