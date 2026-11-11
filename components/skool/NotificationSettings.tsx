"use client";

import { useState } from "react";
import Link from "next/link";
import { GLOBAL_PREFS_KEY, usePrefsStore } from "./usePrefsStore";
import {
  GLOBAL_OPTIONS,
  communityOptions,
  isCustomised,
  resolvePrefs,
} from "@/lib/notification-prefs";

export type NotificationCommunity = {
  id: string;
  slug: string;
  name: string;
  avatar_url: string | null;
  isOwner: boolean;
};

function Switch({
  on,
  onChange,
  label,
}: {
  on: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-[26px] w-[52px] shrink-0 rounded-full transition-colors ${on ? "bg-accent" : "bg-white/15"}`}
    >
      <span
        className={`absolute top-[3px] h-5 w-5 rounded-full transition-transform ${
          on ? "left-[28px] bg-ink" : "left-[3px] bg-white/70"
        }`}
      />
    </button>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-[26px] items-center justify-between gap-4">
      <span className="text-[16px] leading-6 text-fg">{label}</span>
      {children}
    </div>
  );
}

export default function NotificationSettings({ communities }: { communities: NotificationCommunity[] }) {
  const { stored, error, setPrefs } = usePrefsStore();
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const globalPrefs = resolvePrefs(stored[GLOBAL_PREFS_KEY], GLOBAL_OPTIONS);

  return (
    <div className="mt-6">
      <div className="flex flex-col gap-6">
        {GLOBAL_OPTIONS.map((option) => (
          <Row key={option.key} label={option.label}>
            <Switch
              on={globalPrefs[option.key] !== false}
              label={option.label}
              onChange={(value) => setPrefs(GLOBAL_PREFS_KEY, { [option.key]: value })}
            />
          </Row>
        ))}
        <Row label="WhatsApp notifications">
          <span className="shrink-0 rounded-full bg-orange px-2.5 py-1 text-[11px] font-bold text-[#202124]">
            Coming soon
          </span>
        </Row>
      </div>

      <div className="mt-8 flex flex-col gap-6">
        {communities.length === 0 ? (
          <p className="text-[16px] leading-6 text-mut">
            You are not in a community yet. Join one and its notifications appear here.
          </p>
        ) : (
          communities.map((community) => {
            const options = communityOptions(community.isOwner);
            const prefs = resolvePrefs(stored[community.id], options);
            const custom = isCustomised(prefs, options);
            const expanded = Boolean(open[community.id]);

            return (
              <div key={community.id}>
                <div className="flex h-10 items-center justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-4">
                    <Link
                      href={`/${community.slug}`}
                      aria-label={community.name}
                      className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-[#df1a1a] avatar-shell text-[16px] font-bold text-white"
                    >
                      {community.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={community.avatar_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        community.name.charAt(0)
                      )}
                    </Link>
                    <button
                      type="button"
                      onClick={() => setOpen((current) => ({ ...current, [community.id]: !expanded }))}
                      className="truncate text-left text-[16px] font-bold leading-6 text-fg"
                    >
                      {community.name}
                    </button>
                  </div>
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-label={`${community.name} notifications`}
                    onClick={() => setOpen((current) => ({ ...current, [community.id]: !expanded }))}
                    className="flex h-10 shrink-0 items-center gap-4 text-fg"
                  >
                    {custom && <span className="text-[16px] leading-6 text-mut">Custom</span>}
                    <span className="flex h-10 w-10 items-center justify-center">
                      <svg
                        width={14}
                        height={14}
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                        className={`transition-transform duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] ${
                          expanded ? "rotate-180" : "rotate-0"
                        }`}
                      >
                        {/* Thick, round-capped chevron drawn as one filled shape. */}
                        <path d="M6.34 6.54 L12 12.13 L17.66 6.54 A2.9 2.9 0 0 1 21.74 10.66 L14.04 18.26 A2.9 2.9 0 0 1 9.96 18.26 L2.26 10.66 A2.9 2.9 0 0 1 6.34 6.54 Z" />
                      </svg>
                    </span>
                  </button>
                </div>

                <div
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] ${
                    expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                  }`}
                  aria-hidden={!expanded}
                  inert={!expanded}
                >
                  <div className="overflow-hidden">
                    <div className="mt-3 flex flex-col gap-[22px] pl-14">
                      {options.map((option) => (
                        <Row key={option.key} label={option.label}>
                          <Switch
                            on={prefs[option.key] !== false}
                            label={`${community.name}: ${option.label}`}
                            onChange={(value) => setPrefs(community.id, { [option.key]: value })}
                          />
                        </Row>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {error && <p className="mt-4 text-[13px] leading-[19px] text-danger">{error}</p>}
    </div>
  );
}
