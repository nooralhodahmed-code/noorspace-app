"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export default function CopyField({ value, label }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="mt-3">
      {label && <p className="mb-1.5 text-[12px] font-semibold uppercase tracking-wide text-dim">{label}</p>}
      <div className="flex items-stretch gap-2">
        <input
          readOnly
          value={value}
          onFocus={(event) => event.currentTarget.select()}
          className="h-10 min-w-0 flex-1 rounded-lg border border-white/10 bg-ink px-3 text-[14px] text-fg outline-none"
        />
        <button type="button" onClick={() => void copy()} className="sk-btn sk-btn-accent h-10 px-4 text-[13px]">
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}
