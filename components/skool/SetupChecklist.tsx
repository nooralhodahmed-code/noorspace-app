"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronUp } from "lucide-react";

/* Skool's "Set up your group" card (measured on skool.com/<group>):
   card 770w, #333, radius 10, border 1px #444; header 56px with 16px/500 title,
   24px progress ring (stroke 4) and a 12px chevron; rows column padding 16, gap 12,
   each row 24px tall with a 24px circle (2px #909090) 12px before a 16px #93b3f3 label.
   A finished row is a filled #009e5d circle with a white check.
   Skool removes the card entirely once every item is done — there is no dismiss button. */

const INVITE_TARGET = 3;

type Props = {
  slug: string;
  coverDone: boolean;
  aboutDone: boolean;
  invitesDone: number;
  postDone: boolean;
};

function ProgressRing({ done, total }: { done: number; total: number }) {
  const radius = 10;
  const circumference = 2 * Math.PI * radius;
  const ratio = total > 0 ? Math.min(1, done / total) : 0;

  return (
    <svg width="24" height="24" viewBox="0 0 24 24" className="-rotate-90" aria-hidden="true">
      <circle cx="12" cy="12" r={radius} fill="none" stroke="rgba(0,158,93,0.2)" strokeWidth="4" />
      {ratio > 0 && (
        <circle
          cx="12"
          cy="12"
          r={radius}
          fill="none"
          stroke="#009e5d"
          strokeWidth="4"
          strokeDasharray={`${circumference * ratio} ${circumference}`}
        />
      )}
    </svg>
  );
}

function CheckCircle({ done }: { done: boolean }) {
  if (!done) {
    return <span className="h-6 w-6 shrink-0 rounded-full border-2 border-[#909090]" aria-hidden="true" />;
  }
  return (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#009e5d]" aria-hidden="true">
      <svg viewBox="0 0 16 12" width="11" height="9" fill="currentColor" className="text-white">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M5.71429 11.8857L0 6.17143L1.6 4.57143L5.71429 8.68571L14.4 0L16 1.6L5.71429 11.8857Z"
        />
      </svg>
    </span>
  );
}

export default function SetupChecklist({ slug, coverDone, aboutDone, invitesDone, postDone }: Props) {
  const [open, setOpen] = useState(true);

  const rows = [
    { label: "Set cover image", done: coverDone, href: `/${slug}?sm=adminGeneral` },
    { label: "Complete your about page", done: aboutDone, href: `/${slug}/about` },
    { label: "Invite 3 people", done: invitesDone >= INVITE_TARGET, href: `/${slug}?sm=adminInvite` },
    { label: "Write your first post", done: postDone, href: null },
  ];

  const done = rows.filter((row) => row.done).length;
  if (done === rows.length) return null;

  return (
    <section className="mb-4 rounded-[10px] border border-[#444] bg-surface-3">
      <div className="flex h-14 items-center justify-between pl-4 pr-1">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="flex items-center gap-3 text-left"
        >
          <ProgressRing done={done} total={rows.length} />
          <span className="text-[16px] font-medium text-fg">Set up your group</span>
        </button>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-label={open ? "Collapse" : "Expand"}
          aria-expanded={open}
          className="flex h-9 w-9 items-center justify-center rounded-md text-fg hover:bg-white/[0.06]"
        >
          <ChevronUp size={16} className={open ? "" : "rotate-180"} />
        </button>
      </div>

      {open && (
        <div className="flex flex-col gap-3 p-4 pt-0">
          {rows.map((row) => (
            <div key={row.label} className="flex h-6 items-center gap-3">
              <CheckCircle done={row.done} />
              {row.href ? (
                <Link href={row.href} className="text-[16px] text-[#93b3f3] hover:underline">
                  {row.label}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new Event("noorspace:compose"))}
                  className="text-[16px] text-[#93b3f3] hover:underline"
                >
                  {row.label}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
