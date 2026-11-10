"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

type Member = { id: string; name: string };

/* Skool grants a private course's access from Members → Membership → Courses.
   Until that screen exists the owner grants it from the course itself, backed by
   the same `course_access` rows the SQL gate reads. */
export default function CourseAccessManager({
  courseId,
  members,
  granted,
}: {
  courseId: string;
  members: Member[];
  granted: Member[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [pick, setPick] = useState("");
  const [error, setError] = useState("");

  const available = members.filter((member) => !granted.some((row) => row.id === member.id));

  const grant = async () => {
    if (!pick) return;
    setBusy(true);
    setError("");
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { error: insertError } = await supabase
      .from("course_access")
      .insert({ course_id: courseId, member_id: pick, granted_by: user?.id ?? null });
    setBusy(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }
    setPick("");
    router.refresh();
  };

  const revoke = async (memberId: string) => {
    setBusy(true);
    setError("");
    const supabase = createClient();
    const { error: deleteError } = await supabase
      .from("course_access")
      .delete()
      .eq("course_id", courseId)
      .eq("member_id", memberId);
    setBusy(false);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    router.refresh();
  };

  return (
    <div className="mt-6 rounded-[10px] border-[0.8px] border-line p-4">
      <p className="text-[13px] font-bold uppercase tracking-wide text-mut">Members with access</p>

      {granted.length === 0 ? (
        <p className="mt-2 text-[13px] leading-[19.5px] text-mut">Nobody has access yet.</p>
      ) : (
        <ul className="mt-2 space-y-1">
          {granted.map((member) => (
            <li key={member.id} className="flex items-center justify-between gap-2 text-[14px] text-fg">
              <span className="truncate">{member.name}</span>
              <button
                type="button"
                onClick={() => void revoke(member.id)}
                disabled={busy}
                aria-label={`Remove access for ${member.name}`}
                className="cursor-pointer text-mut hover:text-danger"
              >
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}

      {available.length > 0 && (
        <div className="mt-3 flex items-center gap-2">
          <select
            value={pick}
            onChange={(event) => setPick(event.target.value)}
            aria-label="Add a member"
            className="h-9 min-w-0 flex-1 cursor-pointer rounded-[4px] border-[0.8px] border-line bg-surface px-2 text-[14px] text-fg outline-none"
          >
            <option value="">Add a member</option>
            {available.map((member) => (
              <option key={member.id} value={member.id} className="bg-surface text-fg">
                {member.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => void grant()}
            disabled={!pick || busy}
            aria-label="Give access"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[4px] border-[0.8px] border-line text-mut hover:text-fg disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={14} />
          </button>
        </div>
      )}

      {error && <p className="mt-2 text-[12px] text-danger">{error}</p>}
    </div>
  );
}
