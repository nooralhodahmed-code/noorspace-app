"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, X } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { initialsFrom } from "@/lib/format";

export type JoinRequest = {
  id: string;
  member_id: string;
  joined_at: string;
  name: string;
  avatar_url: string | null;
};

/** Owner-only queue for communities that use "Manual approval". */
export default function JoinRequests({
  requests,
  highlight = false,
}: {
  requests: JoinRequest[];
  highlight?: boolean;
}) {
  const router = useRouter();
  const supabase = createClient();
  const [handled, setHandled] = useState<string[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const rows = requests.filter((row) => !handled.includes(row.id));

  useEffect(() => {
    if (highlight) document.getElementById("join-requests")?.scrollIntoView({ block: "start" });
  }, [highlight]);

  const respond = async (row: JoinRequest, approve: boolean) => {
    setBusyId(row.id);
    setError("");
    const { error: rpcError } = await supabase.rpc("respond_join_request", {
      p_membership_id: row.id,
      p_approve: approve,
    });
    setBusyId(null);

    if (rpcError) {
      setError(rpcError.message);
      return;
    }

    setHandled((current) => [...current, row.id]);
    router.refresh();
  };

  if (rows.length === 0) return null;

  return (
    <section id="join-requests" className="mt-4 overflow-hidden rounded-xl border border-accent/30 bg-surface-2">
      <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-3">
        <h2 className="text-[15px] font-semibold text-white">
          Join requests <span className="ml-1 text-white/50">{rows.length}</span>
        </h2>
        <p className="text-[12px] text-dim">Only people you approve become members.</p>
      </div>

      {rows.map((row) => (
        <div key={row.id} className="flex items-center gap-3 border-b border-white/[0.06] px-5 py-3 last:border-b-0">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#df1a1a] avatar-shell text-[12px] font-medium text-white">
            {row.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={row.avatar_url} alt="" className="h-full w-full object-cover" />
            ) : (
              initialsFrom(row.name)
            )}
          </span>

          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-medium text-fg">{row.name}</p>
            <p className="text-[12px] text-dim">
              Asked{" "}
              {new Date(row.joined_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void respond(row, true)}
            disabled={busyId === row.id}
            className="sk-btn sk-btn-accent h-8 px-3 text-[11px]"
          >
            {busyId === row.id ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
            Approve
          </button>
          <button
            type="button"
            onClick={() => void respond(row, false)}
            disabled={busyId === row.id}
            className="sk-btn h-8 px-3 text-[11px]"
          >
            <X size={13} />
            Decline
          </button>
        </div>
      ))}

      {error && <p className="px-5 py-3 text-[12px] text-danger">{error}</p>}
    </section>
  );
}
