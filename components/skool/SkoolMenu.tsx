"use client";

import { useState } from "react";

/* Skool's dropdown, shared by every "…" menu in the product (course card, course sidebar,
   preview bar): 186 wide, radius 10, `padding 16px 0`, rows 52 tall with `14px 15px` at
   16px/700, hover `#e4e4e4`, Material elevation. The trigger is a bare icon button so each
   caller decides whether it is the white circle on a card or a quiet button in a header. */

export const MENU_SHADOW =
  "0 1px 2px rgba(60,64,67,0.32), 0 2px 6px rgba(60,64,67,0.15), 0 1px 8px rgba(0,0,0,0.1)";

export function DotsIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="currentColor" aria-hidden="true">
      <circle cx="4" cy="9" r="1.7" />
      <circle cx="9" cy="9" r="1.7" />
      <circle cx="14" cy="9" r="1.7" />
    </svg>
  );
}

export type MenuItem = {
  label: string;
  onSelect: () => void;
  disabled?: boolean;
  danger?: boolean;
};

export default function SkoolMenu({
  items,
  triggerLabel,
  triggerClassName,
  panelClassName = "right-0 top-[44px] w-[186px]",
  onOpenChange,
}: {
  items: MenuItem[];
  triggerLabel: string;
  triggerClassName: string;
  panelClassName?: string;
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);

  const setMenu = (next: boolean) => {
    setOpen(next);
    onOpenChange?.(next);
  };

  return (
    <>
      <button
        type="button"
        aria-label={triggerLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setMenu(!open)}
        className={`cursor-pointer ${triggerClassName}`}
      >
        <DotsIcon />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-20" onClick={() => setMenu(false)} />
          <div
            role="menu"
            className={`absolute z-30 flex flex-col overflow-auto rounded-[10px] bg-surface py-4 ${panelClassName}`}
            style={{ boxShadow: MENU_SHADOW }}
          >
            {items.map((item) => (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                disabled={item.disabled}
                onClick={() => {
                  setMenu(false);
                  item.onSelect();
                }}
                className={`flex h-[52px] w-full items-center px-[15px] text-left text-[16px] font-bold hover:bg-raise disabled:cursor-not-allowed disabled:opacity-40 ${
                  item.danger ? "text-[#e74c3c]" : "text-fg"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}
