"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldCheck, Trash2 } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

type Props = {
  reportId: string;
  targetType: "post" | "comment";
  targetId: string;
};

export default function ModerationActions({ reportId, targetType, targetId }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState<"remove" | "dismiss" | null>(null);
  const [error, setError] = useState("");

  const setStatus = async (status: "resolved" | "dismissed") => {
    const supabase = createClient();
    const { data, error: updateError } = await supabase
      .from("content_reports")
      .update({ status })
      .eq("id", reportId)
      .select("id");

    if (updateError) {
      setError(updateError.message);
      return false;
    }
    if (!data || data.length === 0) {
      setError("You do not have permission to close this report.");
      return false;
    }
    return true;
  };

  const remove = async () => {
    setBusy("remove");
    setError("");
    const supabase = createClient();

    const { error: deleteError } =
      targetType === "post"
        ? await supabase.rpc("delete_post", { p_post: targetId })
        : await supabase.from("comments").delete().eq("id", targetId);

    if (deleteError) {
      setBusy(null);
      setError(deleteError.message);
      return;
    }

    await setStatus("resolved");
    setBusy(null);
    router.refresh();
  };

  const dismiss = async () => {
    setBusy("dismiss");
    setError("");
    const ok = await setStatus("dismissed");
    setBusy(null);
    if (ok) router.refresh();
  };

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => void remove()}
        disabled={busy !== null}
        className="flex h-9 items-center gap-2 rounded-[6px] border border-danger/60 px-3 text-[13px] font-bold text-danger hover:bg-danger/10 disabled:opacity-60"
      >
        {busy === "remove" ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
        Remove {targetType}
      </button>

      <button
        type="button"
        onClick={() => void dismiss()}
        disabled={busy !== null}
        className="flex h-9 items-center gap-2 rounded-[6px] border border-[#444] px-3 text-[13px] font-bold text-[#909090] hover:text-white disabled:opacity-60"
      >
        {busy === "dismiss" ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} />}
        Dismiss report
      </button>

      {error && <span className="text-[12px] text-danger">{error}</span>}
    </div>
  );
}
