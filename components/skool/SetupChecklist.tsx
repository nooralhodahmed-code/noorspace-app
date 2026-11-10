"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronUp } from "lucide-react";

/* Skool's "Set up your group" card, measured on skool.com/first-try-5070 (light theme):
   card radius 10, 1px #e4e4e4 border, white; header 56px tall, padding 0 4px 0 16px with a
   24px progress ring, 12px gap, 16px/500 title and a 40x40 chevron on the right. Body padding
   16, column gap 12; each row is 24px tall, 16px/400 #2e6ef5, radius 4, no bullet icon.
   Skool drops the card once every item is done. Its "Watch 2 min intro video" and
   "Download app" rows are omitted here — we have no intro video and no app — rather than
   shipping dead controls. */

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
    <svg width="24" height="24" viewBox="0 0 24 24" className="shrink-0 -rotate-90" aria-hidden="true">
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
      <svg viewBox="0 0 16 12" width="11" height="9" fill="currentColor" className="text-[#ffffff]">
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
    <section className="overflow-hidden rounded-[10px] border border-line bg-surface">
      <div className="flex h-14 items-center justify-between pl-4 pr-1">
        <div className="flex items-center gap-3">
          <ProgressRing done={done} total={rows.length} />
          <span className="text-[16px] font-medium leading-6 text-fg">Set up your group</span>
        </div>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-label={open ? "Collapse" : "Expand"}
          aria-expanded={open}
          className="flex h-10 w-10 items-center justify-center rounded text-dim transition-colors hover:bg-white/[0.06]"
        >
          <ChevronUp size={16} className={open ? "" : "rotate-180"} />
        </button>
      </div>

      {open && (
        <div className="flex flex-col gap-3 p-4">
          {rows.map((row) => (
            <div key={row.label} className="flex h-6 items-center gap-3">
              <CheckCircle done={row.done} />
              {row.href ? (
                <Link href={row.href} className="rounded text-[16px] leading-6 text-link hover:underline">
                  {row.label}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new Event("noorspace:compose"))}
                  className="rounded text-[16px] leading-6 text-link hover:underline"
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
