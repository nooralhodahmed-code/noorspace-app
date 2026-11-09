"use client";

import { useState } from "react";
import { Check, Copy, Link2, Loader2 } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

function newToken() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export default function InviteButton({ slug, communityId }: { slug: string; communityId: string }) {
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const createInvite = async () => {
    setBusy(true);
    setError("");

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setBusy(false);
      setError("Please sign in again to invite people.");
      return;
    }

    const { data, error: insertError } = await supabase
      .from("community_invites")
      .insert({ community_id: communityId, created_by: user.id, token: newToken() })
      .select("token")
      .single();

    setBusy(false);

    if (insertError || !data) {
      setError(insertError?.message ?? "Could not create an invite link.");
      return;
    }

    const url = `${window.location.origin}/${slug}?invite=${data.token}`;
    setLink(url);
    await copy(url);
  };

  if (!link) {
    return (
      <div className="text-right">
        <button type="button" onClick={() => void createInvite()} disabled={busy} className="sk-btn sk-btn-accent h-10">
          {busy ? <Loader2 size={14} className="animate-spin" /> : <Link2 size={14} />}
          Invite
        </button>
        {error && <p className="mt-1 max-w-[220px] text-[11px] text-danger">{error}</p>}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-2 rounded-[6px] border border-[#444] bg-[#333] pl-3">
        <span className="max-w-[240px] truncate text-[12px] text-[#909090]">{link}</span>
        <button
          type="button"
          onClick={() => void copy(link)}
          className="flex h-9 items-center gap-1.5 border-l border-[#444] px-3 text-[12px] font-bold text-[#909090] hover:text-white"
        >
          {copied ? <Check size={13} /> : <Copy size={13} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <button
        type="button"
        onClick={() => void createInvite()}
        className="text-[11px] font-semibold text-dim hover:text-white"
      >
        New link
      </button>
    </div>
  );
}
