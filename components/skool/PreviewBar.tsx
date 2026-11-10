"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronDown, Eye, X } from "lucide-react";

/* Skool's "view as member" preview bar, measured on skool.com/<group>/about in preview mode:
   fixed 16px above the bottom edge, centred; 16px radius pill (radius 333), background #202124,
   padding `16px 29px`, 24px gaps, white 16px/500 copy; a 20px eye, the current page name as a
   26px-tall button with a chevron, the "as member" label, then a 14px close X.
   The page list opens upward as a 186-wide panel (padding 16px 0, radius 10) whose rows are 52 tall
   with `14px 15px` padding at 16px/700; the current page is tinted #fae3ac.

   Skool keeps the bar on every group page, so the group layout renders it once and it only shows
   itself while `?view=member` is on the URL and the viewer owns the community. */

const PANEL_SHADOW = "0 1px 2px rgba(60,64,67,0.32), 0 2px 6px rgba(60,64,67,0.15), 0 1px 8px rgba(0,0,0,0.1)";

const PAGES = [
  { label: "Community", path: "" },
  { label: "Classroom", path: "/classroom" },
  { label: "Calendar", path: "/calendar" },
  { label: "Members", path: "/-/members" },
  { label: "About", path: "/about" },
];

export default function PreviewBar({ slug, isOwner }: { slug: string; isOwner: boolean }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname() ?? "";
  const searchParams = useSearchParams();
  const previewing = isOwner && searchParams.get("view") === "member";

  if (!previewing) return null;

  const base = `/${slug}`;
  const current = PAGES.find((page) => pathname === `${base}${page.path}`) ?? PAGES[0];
  const previewHref = (path: string) => `${base}${path}?view=member`;

  return (
    <div className="fixed bottom-4 left-1/2 z-[90] -translate-x-1/2">
      <div className="flex h-16 items-center gap-6 rounded-[333px] bg-[#202124] px-[29px] text-[16px] font-medium text-[#ffffff]">
        <Eye size={20} className="shrink-0" />

        <div className="relative">
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-label="Preview page"
            className="flex h-[26px] cursor-pointer items-center gap-1 px-[6px] text-[16px] font-medium text-[#ffffff]"
          >
            {current.label}
            <ChevronDown size={14} className={`transition-transform ${open ? "rotate-180" : ""}`} />
          </button>

          {open && (
            <>
              <div className="fixed inset-0 z-[91]" onClick={() => setOpen(false)} />
              <div
                className="absolute bottom-[38px] left-1/2 z-[92] w-[186px] -translate-x-1/2 overflow-hidden rounded-[10px] bg-surface-2 py-4"
                style={{ boxShadow: PANEL_SHADOW }}
              >
                {PAGES.map((page) => (
                  <Link
                    key={page.label}
                    href={previewHref(page.path)}
                    onClick={() => setOpen(false)}
                    className={`block h-[52px] px-[15px] py-[14px] text-[16px] font-bold ${
                      page.label === current.label ? "bg-[#fae3ac] text-[#202124]" : "text-fg hover:bg-ink"
                    }`}
                  >
                    {page.label}
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>

        <span className="whitespace-nowrap">as member</span>

        <Link
          href={pathname || base}
          aria-label="Close member view"
          title="Close member view"
          className="flex shrink-0 items-center justify-center text-[#ffffff]"
        >
          <X size={14} />
        </Link>
      </div>
    </div>
  );
}
