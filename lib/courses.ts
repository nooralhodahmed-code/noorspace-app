import type { SupabaseClient } from "@supabase/supabase-js";

/* Course access, cloned from Skool's "Add course" panel.
   The five modes and their copy are Skool's exact strings; the enforcement lives
   in the `course_access_state` SQL function so the panel, the grid and the course
   page all read one answer. */

export const COURSE_ACCESS_MODES = ["open", "level", "buy", "time", "private"] as const;

export type CourseAccessMode = (typeof COURSE_ACCESS_MODES)[number];

export type CourseAccessOption = {
  mode: CourseAccessMode;
  title: string;
  description: string;
  comingSoon?: boolean;
};

export const COURSE_ACCESS_OPTIONS: CourseAccessOption[] = [
  { mode: "open", title: "Open", description: "All members can access." },
  { mode: "level", title: "Level unlock", description: "Members unlock at a specific level." },
  { mode: "buy", title: "Buy now", description: "Members pay a one time price to unlock." },
  { mode: "time", title: "Time unlock", description: "Members unlock after x days." },
  { mode: "private", title: "Private", description: "Allow only members with tiers to access.", comingSoon: true },
];

export type CourseAccessState = "granted" | CourseAccessMode | "restricted";

export const COURSE_LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

export async function getCourseAccess(
  supabase: SupabaseClient,
  courseId: string,
  memberId: string
): Promise<CourseAccessState> {
  const { data, error } = await supabase.rpc("course_access_state", { p_course: courseId, p_member: memberId });
  if (error || typeof data !== "string") return "restricted";
  return data as CourseAccessState;
}

export type CourseGate = {
  access_mode: CourseAccessMode | null;
  unlock_level: number | null;
  unlock_days: number | null;
  price_egp: number | null;
};

/** Skool-style one-liner for a course the viewer cannot open yet. */
export function courseLockMessage(state: CourseAccessState, course: CourseGate) {
  switch (state) {
    case "level":
      return `This course unlocks at level ${course.unlock_level ?? 1}.`;
    case "time":
      return `This course unlocks ${course.unlock_days ?? 0} day${(course.unlock_days ?? 0) === 1 ? "" : "s"} after joining.`;
    case "private":
      return "The community owner has not given you access to this course yet.";
    case "buy":
      return course.price_egp
        ? `This course costs EGP ${course.price_egp.toLocaleString("en-US")}.`
        : "This course is paid.";
    case "restricted":
      return "This course is not available.";
    default:
      return "";
  }
}

export function formatEgp(amount: number | null) {
  if (!amount) return "Free";
  return `EGP ${amount.toLocaleString("en-US")}`;
}
