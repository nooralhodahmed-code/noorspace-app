"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";

/* Skool's About description, measured on skool.com/<group>/about.
   Empty description => the inline editor is already open (Skool never shows an empty closed row).
   Closed: 704x58, #f8f7f5, 0.8px #e4e4e4, radius 10, padding 16/32/16/16, copy 16px/400 #202124,
   "EDIT" 16px/700 #909090, whole row cursor: pointer.
   Open: 732-wide, 0.8px #e4e4e4, radius 10, padding 13; editable 705x24 at 16px/400 #202124;
   "n / 1000" 13px #909090 in a 732x28 right-aligned row (padding 8px 0); then a 228x48 row with
   CANCEL 125x48 (16px/700 #909090) and SAVE 103x48 (16px/700 #202124 on #f8d481), both radius 4,
   padding 0 32px, text-transform: uppercase. */

const MAX = 1000;

export default function AboutDescription({
  communityId,
  initial,
}: {
  communityId: string;
  initial: string | null;
}) {
  const supabase = createClient();
  const router = useRouter();
  const [value, setValue] = useState(initial ?? "");
  const [draft, setDraft] = useState(initial ?? "");
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const areaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    area.style.height = "auto";
    area.style.height = `${Math.min(320, Math.max(52, area.scrollHeight))}px`;
  }, [draft, editing]);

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
      <div className="mt-4">
        <div className="-mx-[14px]">
          <div className="rounded-[10px] border border-line p-[13px]">
            <textarea
              ref={areaRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value.slice(0, MAX))}
              rows={1}
              autoFocus
              className="block max-h-[320px] min-h-[52px] w-full resize-none bg-transparent text-[16px] leading-6 text-[#202124] outline-none"
            />
          </div>

          <div className="flex items-center justify-end pt-2 text-[13px] leading-5 text-[#909090]">
            {error && <span className="mr-auto px-3 text-[#e74c3c]">{error}</span>}
            <span>
              {draft.length} / {MAX}
            </span>
          </div>

          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={() => {
                setDraft(value);
                setEditing(false);
              }}
              className="flex h-12 cursor-pointer items-center justify-center rounded-[4px] px-8 text-[16px] font-bold uppercase text-[#909090] hover:text-fg"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void save()}
              disabled={busy}
              className="flex h-12 cursor-pointer items-center justify-center rounded-[4px] bg-[#f8d481] px-8 text-[16px] font-bold uppercase text-[#202124] hover:bg-[#f1d07c] disabled:opacity-60"
            >
              Save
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
      className="mt-4 flex w-full cursor-pointer items-center justify-between rounded-[10px] border border-line bg-ink py-4 pl-4 pr-8 text-left"
    >
      <span className="min-w-0 truncate text-[16px] leading-6 text-[#202124]">
        {value || "Tell people what's inside and why they should join..."}
      </span>
      <span className="shrink-0 pl-4 text-[16px] font-bold text-[#909090]">EDIT</span>
    </button>
  );
}
