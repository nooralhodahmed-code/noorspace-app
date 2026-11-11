"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { GLOBAL_PREFS_KEY, usePrefsStore } from "./usePrefsStore";
import type { NotificationCommunity } from "./NotificationSettings";

/* Skool's settings → Chat tab (skool.com/settings?t=chat), measured in the 780 panel:
   section titles 20/700 lh30 with a 16/400 lh24 description 12 under them and 40 between blocks;
   one 64-tall row per community — 48 avatar, name 16/700, and a 142×48 outlined button holding a
   22px chat glyph, `ON`/`OFF` at 16/700 grey and a 10px chevron, which opens `Chat on` / `Chat off`. */

const BUTTON =
  "flex h-12 w-[142px] shrink-0 items-center rounded-[4px] border-[0.8px] border-line px-4 text-[16px] font-bold text-mut transition-colors hover:bg-raise";

function ChatGlyph() {
  return (
    <svg width={22} height={22} viewBox="0 0 40 34" fill="currentColor" aria-hidden="true" className="shrink-0">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M36.072 20.0398C36.4522 18.5322 36.5226 16.6598 36.5217 13.913C36.5226 11.1663 36.4522 9.29391 36.072 7.78619C35.7739 6.4101 35.6057 6.03388 34.7659 5.48327C34.0805 4.96059 32.8176 4.40516 30.3299 4.02195C27.7798 3.62412 24.5033 3.47734 20 3.47826C15.4967 3.47734 12.2202 3.62412 9.67017 4.02195C7.18238 4.40516 5.91953 4.96059 5.2341 5.48327C4.39424 6.03388 4.22603 6.4101 3.92805 7.78619C3.54781 9.29391 3.47736 11.1663 3.47826 13.913C3.47826 17.8282 3.71544 19.8997 4.30826 21.1722C4.70346 22.0205 5.38986 22.8209 7.80563 23.4341C9.27932 23.8082 10.4348 25.1449 10.4348 26.8139V28.2835L15.489 24.9139C15.9469 24.6562 16.9528 24.36 17.4795 24.3289C18.2842 24.3417 19.1144 24.3478 20 24.3478C24.5033 24.3487 27.7798 24.2019 30.3299 23.8042C32.8176 23.4209 34.0805 22.8656 34.7659 22.3428C35.6057 21.7922 35.7739 21.416 36.072 20.0398ZM40 13.913C40 25.2174 38.3334 27.8261 20 27.8261C19.1017 27.8261 18.2433 27.8198 17.4233 27.8066L17.4184 27.808L9.66033 32.9802C8.50459 33.7506 6.95652 32.9221 6.95652 31.533V26.8139C6.95652 26.8099 6.95367 26.8064 6.94981 26.8054C0.764191 25.2353 0 21.5677 0 13.913C0 2.6087 1.66669 0 20 0C38.3334 0 40 2.6087 40 13.913Z"
      />
    </svg>
  );
}

function Chevron() {
  return (
    <svg width={10} height={10} viewBox="0 0 40 25" fill="currentColor" aria-hidden="true" className="ml-3 shrink-0">
      <path d="M4.20503 0.498479C4.47811 0.223462 4.92268 0.222676 5.19673 0.496727L19.505 14.805C19.7784 15.0784 20.2216 15.0784 20.495 14.805L34.8033 0.496728C35.0773 0.222677 35.5219 0.223462 35.795 0.498479L39.5085 4.23836C39.7802 4.51201 39.7795 4.95388 39.5068 5.22656L20.495 24.2384C20.2216 24.5117 19.7784 24.5117 19.505 24.2384L0.49323 5.22656C0.220545 4.95388 0.219764 4.51201 0.491483 4.23836L4.20503 0.498479Z" />
    </svg>
  );
}

function Switch({ on, onChange, label }: { on: boolean; onChange: (value: boolean) => void; label: string }) {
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

function Block({
  title,
  children,
  toggle,
  className = "mb-10",
}: {
  title: string;
  children?: React.ReactNode;
  toggle?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-4">
        <p className="text-[20px] font-bold leading-[30px] text-fg">{title}</p>
        {toggle}
      </div>
      {children && <p className="mt-3 text-[16px] leading-6 text-fg">{children}</p>}
    </div>
  );
}

export default function SettingsChat({ communities }: { communities: NotificationCommunity[] }) {
  const { stored, error, setPrefs } = usePrefsStore();
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuFor) return;
    const close = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setMenuFor(null);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menuFor]);

  const globalPrefs = stored[GLOBAL_PREFS_KEY] ?? {};
  const chatOn = (communityId: string) => stored[communityId]?.chat !== false;

  return (
    <div ref={containerRef} className="mt-8">
      <Block
        title="Notifications"
        toggle={
          <Switch
            on={globalPrefs.sound !== false}
            label="Notifications"
            onChange={(value) => setPrefs(GLOBAL_PREFS_KEY, { sound: value })}
          />
        }
      >
        Notify me with sound and blinking tab header when somebody messages me.
      </Block>

      <Block
        title="Email notifications"
        toggle={
          <Switch
            on={globalPrefs.email !== false}
            label="Email notifications"
            onChange={(value) => setPrefs(GLOBAL_PREFS_KEY, { email: value })}
          />
        }
      >
        If you&apos;re offline and somebody messages you, we&apos;ll let you know via email. We won&apos;t email you
        if you&apos;re online.
      </Block>

      <Block title="Who can message me?" className="mb-8">
        Only members in the group you&apos;re in can message you. You choose what group users can message you from by
        turning your chat on/off below.
      </Block>

      <div>
        {communities.length === 0 ? (
          <p className="text-[16px] leading-6 text-fg">
            You are not in a community yet. Join one to choose who can message you there.
          </p>
        ) : (
          communities.map((community) => {
            const on = chatOn(community.id);
            const open = menuFor === community.id;
            return (
              <div key={community.id} className="flex h-16 items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <Link
                    href={`/${community.slug}`}
                    aria-label={community.name}
                    className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-[#df1a1a] avatar-shell text-[16px] font-bold text-white"
                  >
                    {community.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={community.avatar_url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      community.name.charAt(0)
                    )}
                  </Link>
                  <span className="truncate text-[16px] font-bold leading-6 text-fg">{community.name}</span>
                </div>

                <div className="relative">
                  <button
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded={open}
                    aria-label={`${community.name} chat`}
                    onClick={() => setMenuFor(open ? null : community.id)}
                    className={BUTTON}
                  >
                    <ChatGlyph />
                    <span className="ml-2">{on ? "ON" : "OFF"}</span>
                    <span className="ml-3 flex items-center">
                      <Chevron />
                    </span>
                  </button>

                  {open && (
                    <div
                      role="menu"
                      className="absolute right-0 top-[52px] z-20 w-[186px] rounded-[10px] border-[0.8px] border-line bg-surface py-4 shadow-[0_12px_32px_rgba(0,0,0,0.35)]"
                    >
                      {[
                        { value: true, label: "Chat on" },
                        { value: false, label: "Chat off" },
                      ].map((option) => (
                        <button
                          key={option.label}
                          type="button"
                          role="menuitemradio"
                          aria-checked={option.value === on}
                          onClick={() => {
                            setPrefs(community.id, { chat: option.value });
                            setMenuFor(null);
                          }}
                          className={`flex h-[52px] w-full items-center px-4 text-left text-[16px] font-bold transition-colors hover:bg-raise ${
                            option.value === on ? "text-fg" : "text-mut hover:text-fg"
                          }`}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  )}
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
