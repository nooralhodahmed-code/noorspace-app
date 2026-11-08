"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

type Props = {
  lessonId: string;
  courseId: string;
  memberId: string;
  completed: boolean;
};

export default function LessonCompleteButton({ lessonId, courseId, memberId, completed }: Props) {
  const router = useRouter();
  const supabase = createClient();
  const [isCompleted, setIsCompleted] = useState(completed);
  const [loading, setLoading] = useState(false);

  const toggle = async () => {
    setLoading(true);
    const next = !isCompleted;

    const { error } = await supabase.from("lesson_progress").upsert(
      {
        member_id: memberId,
        lesson_id: lessonId,
        course_id: courseId,
        is_completed: next,
        watch_percent: next ? 100 : 0,
        completed_at: next ? new Date().toISOString() : null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "member_id,lesson_id" }
    );

    setLoading(false);
    if (error) {
      console.error("Lesson progress error:", error);
      return;
    }

    setIsCompleted(next);
    router.refresh();
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={loading}
      className={`flex h-9 items-center gap-2 rounded-full border px-3 text-[12px] font-semibold transition-colors ${
        isCompleted
          ? "border-ok/40 bg-ok/10 text-ok"
          : "border-white/15 text-mut hover:border-white/30 hover:text-white"
      }`}
    >
      {loading ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
      {isCompleted ? "Completed" : "Mark as complete"}
    </button>
  );
}
