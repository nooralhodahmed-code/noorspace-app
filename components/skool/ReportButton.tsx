"use client";

import { useState } from "react";
import { Flag, Loader2, X } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

const REASONS = ["Spam", "Harassment or hate", "Misinformation", "Inappropriate content", "Something else"];

export default function ReportButton({
  targetType,
  targetId,
  label = "Report",
  iconOnly = false,
  className = "",
}: {
  targetType: "post" | "comment";
  targetId: string;
  label?: string;
  iconOnly?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>("");
  const [details, setDetails] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const submit = async () => {
    if (!reason) {
      setError("Pick a reason.");
      return;
    }
    setSaving(true);
    setError("");

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setSaving(false);
      window.location.href = "/login";
      return;
    }

    const { error: insertError } = await supabase.from("content_reports").insert({
      reporter_id: user.id,
      target_type: targetType,
      target_id: targetId,
      reason,
      details: details.trim() || null,
    });

    setSaving(false);

    if (insertError) {
      setError(insertError.code === "23505" ? "You already reported this." : insertError.message);
      return;
    }

    setDone(true);
    window.setTimeout(() => {
      setOpen(false);
      setDone(false);
      setReason("");
      setDetails("");
    }, 1200);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={className || (iconOnly ? "text-dim hover:text-danger" : "flex w-full items-center gap-2 whitespace-nowrap px-3 py-2 text-left text-[13px] text-fg hover:bg-white/[0.07]")}
        aria-label={iconOnly ? "Report" : undefined}
      >
        <Flag size={iconOnly ? 14 : 14} />
        {!iconOnly && label}
      </button>

      {open && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} />
          <div className="relative w-full max-w-[420px] rounded-xl border border-white/10 bg-surface p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-medium text-fg">
                Report {targetType}
              </h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="text-dim hover:text-fg">
                <X size={18} />
              </button>
            </div>

            <div className="mt-3 space-y-1">
              {REASONS.map((item) => (
                <label key={item} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-[14px] text-fg hover:bg-white/[0.05]">
                  <input
                    type="radio"
                    name={`reason-${targetId}`}
                    checked={reason === item}
                    onChange={() => setReason(item)}
                  />
                  {item}
                </label>
              ))}
            </div>

            <textarea
              value={details}
              onChange={(event) => setDetails(event.target.value.slice(0, 300))}
              rows={2}
              placeholder="Anything else the admins should know? (optional)"
              className="mt-3 w-full resize-none rounded-lg border border-white/10 bg-ink p-3 text-[13px] text-fg outline-none focus:border-white/25"
            />

            {error && <p className="mt-2 text-[12px] text-danger">{error}</p>}
            {done && <p className="mt-2 text-[12px] text-ok">Report sent to the community admins.</p>}

            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="sk-btn h-9 px-4 text-[12px]">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void submit()}
                disabled={saving || done}
                className="sk-btn sk-btn-accent h-9 px-4 text-[12px]"
              >
                {saving && <Loader2 size={13} className="animate-spin" />}
                Send report
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
