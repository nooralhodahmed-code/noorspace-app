"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import SkoolMenu from "./SkoolMenu";

/* The "…" that appears on hover of a page row inside a course (skool.com/<group>/classroom/<course>):
   7 items in Skool's order. `Edit page` opens the editor; the rest are UI until their step.
   The wrapper stays mounted while the menu is open so the panel survives the mouse leaving the row. */
export default function PageRowMenu({
  active,
  slug,
  courseId,
  lessonId,
}: {
  active: boolean;
  slug: string;
  courseId: string;
  lessonId: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const noop = () => {};

  return (
    <div className={`absolute right-1 top-1 ${open ? "block" : "hidden group-hover/row:block"}`}>
      <SkoolMenu
        onOpenChange={setOpen}
        triggerLabel="Page options"
        triggerClassName={`flex h-10 w-10 items-center justify-center rounded-full ${
          active ? "bg-[#fae3ac] text-[#202124]" : "bg-surface text-fg"
        }`}
        panelClassName="right-0 top-[44px] w-[186px]"
        items={[
          { label: "Edit page", onSelect: () => router.push(`/${slug}/classroom/${courseId}?md=${lessonId}&edit=${lessonId}` as never) },
          { label: "Revert to draft", onSelect: noop },
          { label: "Change folder", onSelect: noop },
          { label: "Duplicate", onSelect: noop },
          { label: "Drip status: Off", onSelect: noop },
          { label: "Trials: Can access", onSelect: noop },
          { label: "Delete", onSelect: noop, danger: true },
        ]}
      />
    </div>
  );
}
