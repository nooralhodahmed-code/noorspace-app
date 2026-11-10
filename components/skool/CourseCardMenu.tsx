"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import CoursePanel, { type EditableCourse } from "./CoursePanel";
import SkoolMenu from "./SkoolMenu";
import { createClient } from "@/utils/supabase/client";

/* Skool's owner course menu, measured on skool.com/<group>/classroom:
   the trigger is a 40x40 white circle 8px inside the card's top-right corner;
   the menu is 186 wide, radius 10, `padding 16px 0`, rows 52 tall (`14px 15px`,
   16px/700), hover #e4e4e4 and `Delete course` in #e74c3c.
   `Share course key` is not here on purpose: we have no course-key/import flow yet. */

type Neighbour = { id: string; sort_index: number | null } | null;

export default function CourseCardMenu({
  course,
  slug,
  communityId,
  prev,
  next,
}: {
  course: EditableCourse & { sort_index: number | null };
  slug: string;
  communityId: string;
  prev: Neighbour;
  next: Neighbour;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);

  const move = async (target: Neighbour) => {
    if (!target || busy) return;
    setBusy(true);
    const supabase = createClient();
    await supabase.from("courses").update({ sort_index: target.sort_index }).eq("id", course.id);
    await supabase.from("courses").update({ sort_index: course.sort_index }).eq("id", target.id);
    setBusy(false);
    router.refresh();
  };

  const duplicate = async () => {
    if (busy) return;
    setBusy(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setBusy(false);
      return;
    }

    const { data: highest } = await supabase
      .from("courses")
      .select("sort_index")
      .eq("community_id", communityId)
      .eq("is_deleted", false)
      .order("sort_index", { ascending: false, nullsFirst: false })
      .limit(1)
      .maybeSingle();

    const { data: copy } = await supabase
      .from("courses")
      .insert({
        community_id: communityId,
        creator_id: user.id,
        title: `${course.title} copy`,
        description: course.description,
        thumbnail_url: course.thumbnail_url,
        status: course.status ?? "published",
        access_mode: course.access_mode ?? "open",
        unlock_level: course.unlock_level,
        unlock_days: course.unlock_days,
        price_egp: course.price_egp,
        sort_index: ((highest as { sort_index: number | null } | null)?.sort_index ?? 0) + 1,
      })
      .select("id")
      .single();

    if (copy) {
      const copyId = (copy as { id: string }).id;
      const { data: modules } = await supabase
        .from("modules")
        .select("id, title, order_index")
        .eq("course_id", course.id)
        .eq("is_deleted", false)
        .order("order_index");

      for (const section of (modules ?? []) as Array<{ id: string; title: string; order_index: number | null }>) {
        const { data: newModule } = await supabase
          .from("modules")
          .insert({ course_id: copyId, title: section.title, order_index: section.order_index })
          .select("id")
          .single();

        const { data: lessons } = await supabase
          .from("lessons")
          .select("title, description, video_url, order_index")
          .eq("module_id", section.id)
          .eq("is_deleted", false)
          .order("order_index");

        if (lessons?.length) {
          await supabase.from("lessons").insert(
            (lessons as Array<Record<string, unknown>>).map((lesson) => ({
              ...lesson,
              course_id: copyId,
              module_id: newModule ? (newModule as { id: string }).id : null,
            }))
          );
        }
      }
    }

    setBusy(false);
    router.refresh();
  };

  const remove = async () => {
    if (!window.confirm(`Delete the course “${course.title}”?`)) return;
    setBusy(true);
    const supabase = createClient();
    await supabase.from("courses").update({ is_deleted: true }).eq("id", course.id);
    setBusy(false);
    router.refresh();
  };

  return (
    <>
      <SkoolMenu
        triggerLabel="Course options"
        triggerClassName="absolute right-2 top-2 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#909090] hover:text-[#202124]"
        panelClassName="right-2 top-[52px] w-[186px]"
        items={[
          { label: "Edit course", onSelect: () => setEditing(true) },
          { label: "Move ←", onSelect: () => void move(prev), disabled: !prev || busy },
          { label: "Move →", onSelect: () => void move(next), disabled: !next || busy },
          { label: "Duplicate course", onSelect: () => void duplicate() },
          { label: "View as member", onSelect: () => router.push(`/${slug}/classroom/${course.id}?view=member` as never) },
          { label: "Delete course", onSelect: () => void remove(), danger: true },
        ]}
      />

      {editing && <CoursePanel communityId={communityId} course={course} onClose={() => setEditing(false)} />}
    </>
  );
}
