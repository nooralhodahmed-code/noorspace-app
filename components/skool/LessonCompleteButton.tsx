"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck, Loader2 } from "lucide-react";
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
      aria-label={isCompleted ? "Mark as not done" : "Mark as done"}
      title={isCompleted ? "Mark as not done" : "Mark as done"}
      className={`flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-raise ${
        isCompleted ? "text-ok" : "text-mut hover:text-fg"
      }`}
    >
      {loading ? (
        <Loader2 size={22} className="animate-spin" />
      ) : isCompleted ? (
        <CircleCheck size={24} />
      ) : (
        <CircleCheck size={24} strokeWidth={1.6} />
      )}
    </button>
  );
}
