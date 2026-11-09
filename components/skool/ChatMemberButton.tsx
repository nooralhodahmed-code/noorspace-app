"use client";

import { useState } from "react";
import ChatPopup from "./ChatPopup";

/** Members list "Chat" button: opens the chat popup straight into that member's thread. */
export default function ChatMemberButton({ memberId }: { memberId: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="sk-btn h-9 shrink-0 px-4 text-[11px]"
      >
        Chat
      </button>
      {open && <ChatPopup withMemberId={memberId} onClose={() => setOpen(false)} />}
    </>
  );
}
