"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import SkoolMenu, { MENU_SHADOW } from "./SkoolMenu";

/* The "…" that appears on hover of a page row inside a course (skool.com/<group>/classroom/<course>).
   Kept from Skool's list: Edit page, Change folder, Duplicate, Trials: Can access / Can't access, Delete.
   `Drip status` and `Revert to draft` are not here: we have no drip schedule yet and a published page
   cannot go back to draft.
   `Change folder` moves the page between the course's folders (`modules`), `Duplicate` copies the page
   below the last one, `Trials` is `lessons.is_free_preview` (members who have not unlocked the course
   can still read that page) and `Delete` soft-deletes it. */
export default function PageRowMenu({
  active,
  slug,
  courseId,
  lessonId,
  title,
  trials,
}: {
  active: boolean;
  slug: string;
  courseId: string;
  lessonId: string;
  title: string;
  trials: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [folders, setFolders] = useState<Array<{ id: string; title: string }> | null>(null);
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadFolders = async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("modules")
      .select("id, title")
      .eq("course_id", courseId)
      .eq("is_deleted", false)
      .order("order_index");
    setFolders((data ?? []) as Array<{ id: string; title: string }>);
  };

  const duplicate = async () => {
    if (busy) return;
    setBusy(true);
    const supabase = createClient();
    const { data: source } = await supabase
      .from("lessons")
      .select("title, description, content, status, video_type, video_url, bunny_video_id, duration_seconds, module_id, is_free_preview")
      .eq("id", lessonId)
      .maybeSingle();

    if (!source) {
      setBusy(false);
      return;
    }

    const { data: highest } = await supabase
      .from("lessons")
      .select("order_index")
      .eq("course_id", courseId)
      .eq("is_deleted", false)
      .order("order_index", { ascending: false, nullsFirst: false })
      .limit(1)
      .maybeSingle();

    const { data: copy } = await supabase
      .from("lessons")
      .insert({
        ...(source as Record<string, unknown>),
        course_id: courseId,
        title: `${title} copy`,
        order_index: ((highest as { order_index: number | null } | null)?.order_index ?? 0) + 1,
      })
      .select("id")
      .single();

    setBusy(false);
    router.refresh();
    const id = (copy as { id: string } | null)?.id;
    if (id) router.push(`/${slug}/classroom/${courseId}?md=${id}` as never);
  };

  const toggleTrials = async () => {
    const supabase = createClient();
    await supabase.from("lessons").update({ is_free_preview: !trials }).eq("id", lessonId);
    router.refresh();
  };

  const moveTo = async (moduleId: string | null) => {
    const supabase = createClient();
    await supabase.from("lessons").update({ module_id: moduleId }).eq("id", lessonId);
    setPicking(false);
    router.refresh();
  };

  const remove = async () => {
    if (busy) return;
    setBusy(true);
    const supabase = createClient();
    await supabase.from("lessons").update({ is_deleted: true }).eq("id", lessonId);
    setBusy(false);
    router.push(`/${slug}/classroom/${courseId}` as never);
    router.refresh();
  };

  return (
    <div className={`absolute right-1 top-1 ${open || picking ? "block" : "hidden group-hover/row:block"}`}>
      <SkoolMenu
        onOpenChange={(next) => {
          setOpen(next);
          setPicking(false);
          if (next && folders === null) void loadFolders();
        }}
        triggerLabel="Page options"
        triggerClassName={`flex h-10 w-10 items-center justify-center rounded-full ${
          active ? "bg-[#fae3ac] text-[#202124]" : "bg-surface text-fg"
        }`}
        panelClassName="right-0 top-[44px] w-[186px]"
        items={[
          {
            label: "Edit page",
            onSelect: () => router.push(`/${slug}/classroom/${courseId}?md=${lessonId}&edit=${lessonId}` as never),
          },
          { label: "Change folder", onSelect: () => setPicking(true), disabled: busy || (folders ?? []).length === 0 },
          { label: "Duplicate", onSelect: () => void duplicate(), disabled: busy },
          { label: `Trials: ${trials ? "Can access" : "Can't access"}`, onSelect: () => void toggleTrials() },
          { label: "Delete", onSelect: () => void remove(), danger: true, disabled: busy },
        ]}
      />

      {picking && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setPicking(false)} />
          <div
            role="menu"
            className="sk-menu-in absolute right-[196px] top-[44px] z-40 flex w-[186px] flex-col rounded-[10px] bg-surface py-3"
            style={{ boxShadow: MENU_SHADOW, transformOrigin: "right top" }}
          >
          {(folders ?? []).map((folder) => (
            <button
              key={folder.id}
              type="button"
              role="menuitem"
              onClick={() => void moveTo(folder.id)}
              className="flex h-11 w-full shrink-0 items-center px-[15px] text-left text-[15px] font-bold text-fg transition-colors hover:bg-raise"
            >
              <span className="truncate">{folder.title}</span>
            </button>
          ))}
          <button
            type="button"
            role="menuitem"
            onClick={() => void moveTo(null)}
            className="flex h-11 w-full shrink-0 items-center px-[15px] text-left text-[15px] font-bold text-mut transition-colors hover:bg-raise"
          >
            No folder
          </button>
          </div>
        </>
      )}
    </div>
  );
}
