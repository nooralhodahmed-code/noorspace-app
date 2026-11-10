"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";

/* Skool's About description prompt, measured on skool.com/<group>/about:
   704x58, page-grey #f8f7f5, 0.8px solid #e4e4e4, radius 10, padding 16/32/16/16,
   16px/400 #202124 copy, 16px/700 #909090 "EDIT" 16px to its right, and the whole row is a
   pointer. Clicking swaps it for the inline editor: placeholder "Add a description...",
   an "n / 1000" counter and Cancel / Save. */

const MAX = 1000;

export default function AboutDescription({
  communityId,
  initial,
  placeholder = "Tell people what's inside and why they should join…",
}: {
  communityId: string;
  initial: string | null;
  placeholder?: string;
}) {
  const supabase = createClient();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(initial ?? "");
  const [draft, setDraft] = useState(initial ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const open = () => {
    setDraft(value);
    setEditing(true);
  };

  const save = async () => {
    setBusy(true);
    setError("");
    const next = draft.trim().slice(0, MAX);
    const { error: saveError } = await supabase.from("communities").update({ description: next }).eq("id", communityId);
    setBusy(false);
    if (saveError) {
      setError(saveError.message);
      return;
    }
    setValue(next);
    setEditing(false);
    router.refresh();
  };

  if (editing) {
    return (
      <div className="mt-4 rounded-[10px] border border-line bg-ink p-4">
        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value.slice(0, MAX))}
          placeholder="Add a description..."
          rows={6}
          autoFocus
          className="w-full resize-none bg-transparent text-[16px] leading-6 text-[#202124] outline-none placeholder:text-[#909090]"
        />
        {error && <p className="mt-2 text-[14px] text-danger">{error}</p>}
        <div className="mt-3 flex items-center justify-between">
          <span className="text-[14px] text-[#909090]">
            {draft.length} / {MAX}
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="cursor-pointer text-[16px] font-bold text-[#909090] hover:text-fg"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void save()}
              disabled={busy}
              className="cursor-pointer text-[16px] font-bold text-[#202124] hover:underline disabled:opacity-60"
            >
              {busy ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={open}
      className="mt-4 flex w-full cursor-pointer items-center justify-between rounded-[10px] border border-line bg-ink px-4 py-4 pr-8 text-left"
    >
      <span className="min-w-0 truncate text-[16px] leading-6 text-[#202124]">{value || placeholder}</span>
      <span className="shrink-0 pl-4 text-[16px] font-bold text-[#909090]">EDIT</span>
    </button>
  );
}
