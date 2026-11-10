"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import CoursePanel from "./CoursePanel";

export default function CourseCreator({ communityId }: { communityId: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-[197px] w-[350px] cursor-pointer flex-row items-center justify-center rounded-[10px] border-2 border-dashed border-line text-[16px] font-medium text-mut transition-colors hover:bg-raise hover:text-fg"
      >
        <span className="flex h-10 w-[14px] shrink-0 items-center justify-center">
          <Plus size={14} strokeWidth={2.3} />
        </span>
        New course
      </button>

      {open && <CoursePanel communityId={communityId} onClose={() => setOpen(false)} />}
    </>
  );
}
