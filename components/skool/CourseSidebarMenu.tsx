"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import SkoolMenu from "./SkoolMenu";

/* The "…" beside the course title inside a course (skool.com/<group>/classroom/<course>):
   40x40 round button in the 40-tall title row, menu 186 wide opened 4px under it and aligned to
   the sidebar's right edge. `Add page` creates a page and opens the editor, `Add folder` creates a
   `modules` row (the page list then groups under it), `View as member` flips the preview flag. */
export default function CourseSidebarMenu({ slug, courseId }: { slug: string; courseId: string }) {
  const router = useRouter();

  const addPage = async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { data: highest } = await supabase
      .from("lessons")
      .select("order_index")
      .eq("course_id", courseId)
      .order("order_index", { ascending: false, nullsFirst: false })
      .limit(1)
      .maybeSingle();

    const { data } = await supabase
      .from("lessons")
      .insert({
        course_id: courseId,
        title: "New page",
        order_index: ((highest as { order_index: number | null } | null)?.order_index ?? 0) + 1,
        status: "published",
      })
      .select("id")
      .single();

    const id = (data as { id: string } | null)?.id;
    if (!id) return;
    router.push(`/${slug}/classroom/${courseId}?md=${id}&edit=${id}` as never);
    router.refresh();
  };

  const addFolder = async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("modules")
      .insert({ course_id: courseId, title: "New folder" })
      .select("id")
      .single();
    if (!(data as { id: string } | null)?.id) return;
    router.refresh();
  };

  return (
    <SkoolMenu
      triggerLabel="Course options"
      triggerClassName="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-fg hover:bg-raise"
      items={[
        { label: "Add page", onSelect: () => void addPage() },
        { label: "Add folder", onSelect: () => void addFolder() },
        { label: "View as member", onSelect: () => router.push(`/${slug}/classroom/${courseId}?view=member` as never) },
      ]}
    />
  );
}
