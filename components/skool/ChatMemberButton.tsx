"use client";

import { useState } from "react";
import ChatPopup from "./ChatPopup";

/**
 * Members list "Chat" button. Greyed out when messaging is not allowed:
 * the community turned member chat off, or the member turned messages off.
 */
export default function ChatMemberButton({
  memberId,
  communityId = null,
  blockedReason = null,
}: {
  memberId: string;
  communityId?: string | null;
  blockedReason?: string | null;
}) {
  const [open, setOpen] = useState(false);

  if (blockedReason) {
    return (
      <button
        type="button"
        disabled
        title={blockedReason}
        className="flex h-9 shrink-0 cursor-not-allowed items-center justify-center rounded-lg border border-[#444] px-4 text-[11px] font-bold uppercase tracking-wide text-[#6f6f6f]"
      >
        Chat
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="sk-btn h-9 shrink-0 px-4 text-[11px]"
      >
        Chat
      </button>
      {open && <ChatPopup withMemberId={memberId} communityId={communityId} onClose={() => setOpen(false)} />}
    </>
  );
}
