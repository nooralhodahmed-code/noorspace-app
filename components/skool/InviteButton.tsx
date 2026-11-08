"use client";

import { useState } from "react";

export default function InviteButton({ slug }: { slug: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/${slug}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button type="button" onClick={copy} className="sk-btn sk-btn-accent h-10">
      {copied ? "Copied" : "Invite"}
    </button>
  );
}
