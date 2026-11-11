"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { COMMUNITY_PREFS_EVENT, MOTHER_COMMUNITY_SLUG, readCommunityPrefs, sortByCommunityOrder, type CommunityPrefs } from "@/lib/community-prefs";
import {
  ChevronRight,
  Compass,
  Globe,
  House,
  Plus,
  Search,
  Settings,
} from "lucide-react";
import Logo from "./Logo";
import NotificationsPopup from "./NotificationsPopup";
import ChatPopup from "./ChatPopup";
import ChatDeliveryWatcher from "./ChatDeliveryWatcher";
import ThemeToggle from "./ThemeToggle";
import { useLocale } from "./LocaleProvider";
import { createClient } from "@/utils/supabase/client";
import { LOCALES } from "@/lib/i18n";
import { TABS, type TabKey } from "@/lib/format";

export type NavGroup = {
  slug: string;
  name: string;
  avatar_url: string | null;
};

type Props = {
  group?: NavGroup | null;
  groups?: NavGroup[];
  activeTab?: TabKey;
  isLoggedIn?: boolean;
  showTabs?: boolean;
  viewer?: { name: string; avatar_url: string | null; username?: string | null; email?: string | null } | null;
  variant?: "app" | "marketing";
  /* Skool's settings screen puts the bar on the surface colour with a hairline under it (measured
     #fff / 0.8px #e4e4e4 in light), instead of letting the page background show through. */
  surface?: boolean;
};

/* Skool's header icon button (measured on skool.com/settings): 48×48, radius 50%, glyph #909090,
   hover paints the #e4e4e4 circle in light mode and tints the glyph with the ink colour. */
const HEADER_ICON_BUTTON =
  "relative flex h-12 w-12 items-center justify-center rounded-full text-[#909090] transition-colors duration-100 hover:bg-raise hover:text-fg";

/* Skool's own header glyphs, copied verbatim: filled chat bubble (viewBox 0 0 40 34 at 22.5px)
   and filled bell (viewBox 0 0 30 40 at 25px). Lucide's outlined set is visibly different. */
function ChatIcon() {
  return (
    <svg width={22.5} height={22.5} viewBox="0 0 40 34" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M36.072 20.0398C36.4522 18.5322 36.5226 16.6598 36.5217 13.913C36.5226 11.1663 36.4522 9.29391 36.072 7.78619C35.7739 6.4101 35.6057 6.03388 34.7659 5.48327C34.0805 4.96059 32.8176 4.40516 30.3299 4.02195C27.7798 3.62412 24.5033 3.47734 20 3.47826C15.4967 3.47734 12.2202 3.62412 9.67017 4.02195C7.18238 4.40516 5.91953 4.96059 5.2341 5.48327C4.39424 6.03388 4.22603 6.4101 3.92805 7.78619C3.54781 9.29391 3.47736 11.1663 3.47826 13.913C3.47826 17.8282 3.71544 19.8997 4.30826 21.1722C4.70346 22.0205 5.38986 22.8209 7.80563 23.4341C9.27932 23.8082 10.4348 25.1449 10.4348 26.8139V28.2835L15.489 24.9139C15.9469 24.6562 16.9528 24.36 17.4795 24.3289C18.2842 24.3417 19.1144 24.3478 20 24.3478C24.5033 24.3487 27.7798 24.2019 30.3299 23.8042C32.8176 23.4209 34.0805 22.8656 34.7659 22.3428C35.6057 21.7922 35.7739 21.416 36.072 20.0398ZM40 13.913C40 25.2174 38.3334 27.8261 20 27.8261C19.1017 27.8261 18.2433 27.8198 17.4233 27.8066L17.4184 27.808L9.66033 32.9802C8.50459 33.7506 6.95652 32.9221 6.95652 31.533V26.8139C6.95652 26.8099 6.95367 26.8064 6.94981 26.8054C0.764191 25.2353 0 21.5677 0 13.913C0 2.6087 1.66669 0 20 0C38.3334 0 40 2.6087 40 13.913Z"
      />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg width={25} height={25} viewBox="0 0 30 40" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M24.5869 24.7616C23.7677 22.9232 22.6653 20.3472 22.6653 17.5824C22.6653 12.5904 21.2605 10.4592 20.0381 9.45919C18.6941 8.35999 16.8029 7.98239 14.6637 7.98239C12.5261 7.98239 10.6349 8.35999 9.29092 9.45919C8.06852 10.4592 6.66372 12.5904 6.66372 17.5824C6.66372 20.3488 5.56132 22.9248 4.74212 24.7632C4.66852 24.928 4.59812 25.0864 4.52932 25.24C3.68772 27.1248 3.25572 28.0912 3.20292 28.816C3.20292 28.8192 3.20132 28.8224 3.20132 28.8256C3.30852 28.9232 3.53252 29.0992 3.91972 29.2384C5.48932 29.8672 8.66852 30.3824 14.6637 30.3824C20.6605 30.3824 23.8397 29.8672 25.4077 29.2384C25.7965 29.0992 26.0205 28.9216 26.1277 28.824C26.1277 28.8208 26.1261 28.8176 26.1261 28.8144C26.0733 28.0896 25.6413 27.1216 24.7981 25.2336C24.7309 25.0832 24.6605 24.9248 24.5869 24.7616V24.7616ZM26.1389 28.9648C26.1341 28.9552 26.1293 28.9168 26.1357 28.8816C26.1453 28.9568 26.1421 28.9744 26.1389 28.9648ZM3.19012 28.9664C3.18692 28.976 3.18372 28.9584 3.19332 28.8848C3.19812 28.92 3.19332 28.9568 3.19012 28.9664ZM27.7981 24.1008C26.8701 22.0448 25.8653 19.8144 25.8653 17.5824C25.8653 6.38239 19.4653 4.78239 14.6637 4.78239C9.86532 4.78239 3.46372 6.38239 3.46372 17.5824C3.46372 19.816 2.45732 22.0464 1.52932 24.104C-0.86908 29.4256 -2.74428 33.5824 14.6637 33.5824C32.0749 33.5824 30.1981 29.4224 27.7981 24.1008V24.1008Z"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M16.9819 3.3296C17.4507 3.3888 17.8939 3.048 17.7995 2.5856C17.5051 1.1392 16.2074 0 14.6634 0C13.1178 0 11.8219 1.1392 11.5275 2.5856C11.4331 3.048 11.8763 3.3888 12.3451 3.3296C13.8731 3.1344 15.4539 3.1344 16.9819 3.3296V3.3296Z"
      />
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M9.8046 35.0576C8.9646 35.0016 8.18859 35.6496 8.46059 36.4464C9.26059 38.792 12.3214 40 14.6638 40C17.0078 40 20.0654 38.792 20.867 36.4464C21.139 35.6496 20.363 35.0016 19.523 35.0576C18.635 35.1168 17.6894 35.9776 16.8718 36.3296C16.0894 36.6688 15.067 36.8 14.6638 36.8C14.1822 36.8 13.1678 36.6912 12.4094 36.3616C11.5918 36.008 10.6926 35.1168 9.8046 35.0576Z"
      />
    </svg>
  );
}

function GroupMark({ group, size = 40, radius = 10 }: { group?: NavGroup | null; size?: number; radius?: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center overflow-hidden bg-[#df1a1a] avatar-shell text-[18px] font-medium text-[#ffffff]"
      style={{ width: size, height: size, borderRadius: radius }}
    >
      {group?.avatar_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={group.avatar_url} alt="" className="h-full w-full object-cover" />
      ) : (
        (group?.name ?? "N").charAt(0)
      )}
    </span>
  );
}

export default function TopBar({
  group,
  groups = [],
  activeTab = "community",
  isLoggedIn = false,
  showTabs = true,
  viewer,
  variant = "app",
  surface = false,
}: Props) {
  const router = useRouter();
  const { locale, setLocale, t } = useLocale();
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuQuery, setMenuQuery] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [unreadChats, setUnreadChats] = useState(0);
  const [groupPrefs, setGroupPrefs] = useState<CommunityPrefs>({});
  useEffect(() => {
    const sync = () => setGroupPrefs(readCommunityPrefs());
    sync();
    window.addEventListener(COMMUNITY_PREFS_EVENT, sync);
    return () => window.removeEventListener(COMMUNITY_PREFS_EVENT, sync);
  }, []);
  const menuRef = useRef<HTMLDivElement>(null);
  const bellRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const signOut = async () => {
    setUserMenuOpen(false);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false);
      if (bellRef.current && !bellRef.current.contains(event.target as Node)) setNotifOpen(false);
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) setUserMenuOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setNotifOpen(false);
        setChatOpen(false);
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    if (!isLoggedIn) return;

    const supabase = createClient();
    let cancelled = false;

    const load = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user || cancelled) return;

      const { count } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("is_read", false);

      if (!cancelled) setUnread(count ?? 0);

      const { data: parts } = await supabase
        .from("conversation_participants")
        .select("last_read_at, conversations(last_message_at)")
        .eq("user_id", user.id);

      const chatCount = (
        (parts ?? []) as unknown as Array<{
          last_read_at: string | null;
          conversations: { last_message_at: string | null } | null;
        }>
      ).filter(
        (row) =>
          row.conversations?.last_message_at &&
          (!row.last_read_at || new Date(row.conversations.last_message_at) > new Date(row.last_read_at))
      ).length;

      if (!cancelled) setUnreadChats(chatCount);
    };

    void load();

    const channel = supabase
      .channel("topbar-notifications")
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications" }, () => {
        void load();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () => {
        void load();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "conversation_participants" }, () => {
        void load();
      })
      .subscribe();

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [isLoggedIn]);

  const visibleGroups = groups
    .filter((item) => groupPrefs[item.slug]?.inSwitcher !== false)
    .filter((item) => item.name.toLowerCase().includes(menuQuery.trim().toLowerCase()));
  const filteredGroups = [
    ...visibleGroups.filter((item) => item.slug === MOTHER_COMMUNITY_SLUG),
    ...sortByCommunityOrder(
      visibleGroups.filter((item) => item.slug !== MOTHER_COMMUNITY_SLUG),
      groupPrefs
    ),
  ];

  return (
    <>
      <header
        className={`sticky top-0 z-50 ${
          surface ? "bg-surface shadow-[inset_0_-0.8px_0_var(--color-line)]" : "bg-ink"
        }`}
      >
        <div className="mx-auto flex h-16 w-full max-w-[1109px] items-center gap-1 px-3">
          <div className="relative flex shrink-0 items-center" ref={menuRef}>
            {variant === "marketing" ? (
              <div className="flex h-16 items-center px-1">
                <Logo />
              </div>
            ) : group ? (
              <Link
                href={`/${group.slug}`}
                className="flex h-12 min-w-0 max-w-[260px] items-center gap-2 rounded-[10px] pl-1 pr-2 transition-colors hover:bg-white/[0.06]"
              >
                <GroupMark group={group} />
                <span className="hidden truncate text-[18px] font-medium leading-[22px] text-fg sm:block">
                  {group.name}
                </span>
              </Link>
            ) : (
              <div className="flex h-16 items-center px-1">
                <Logo />
              </div>
            )}

            {variant === "app" && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen((value) => !value);
                    setNotifOpen(false);
                    setUserMenuOpen(false);
                  }}
                  aria-label="Open menu"
                  aria-expanded={menuOpen}
                  className={HEADER_ICON_BUTTON}
                >
                  {/* Skool's group-switcher mark: 12×20, two filled chevrons, 5.6px of air between them. */}
                  <svg width={12} height={20} viewBox="0 0 12 20" fill="currentColor" aria-hidden="true">
                    <path d="M0.702509 13.2926C1.09284 12.8995 1.72829 12.8984 2.12 13.2901L4.58579 15.7559C5.36684 16.5369 6.63316 16.5369 7.41421 15.7559L9.88 13.2901C10.2717 12.8984 10.9072 12.8995 11.2975 13.2926C11.6859 13.6837 11.6848 14.3153 11.295 14.7051L7.41421 18.5859C6.63317 19.3669 5.36684 19.3669 4.58579 18.5859L0.705005 14.7051C0.315239 14.3153 0.314123 13.6837 0.702509 13.2926Z" />
                    <path d="M11.2975 7.28749C10.9072 7.68059 10.2717 7.68171 9.88 7.28999L7.41421 4.82421C6.63316 4.04316 5.36684 4.04316 4.58579 4.82421L2.12 7.28999C1.72829 7.68171 1.09284 7.68059 0.702509 7.28749C0.314123 6.89635 0.315239 6.26476 0.705005 5.87499L4.58579 1.99421C5.36683 1.21316 6.63316 1.21316 7.41421 1.99421L11.295 5.87499C11.6848 6.26476 11.6859 6.89635 11.2975 7.28749Z" />
                  </svg>
                </button>

                {menuOpen && (
                  <div
                    className="absolute left-0 top-full z-[75] w-[336px] rounded-[8px] border border-white/[0.06] bg-surface p-2 shadow-[0_18px_50px_rgba(0,0,0,0.55)]"
                  >
                    <div className="flex h-10 items-center gap-2 rounded-md bg-[#3a3a3a] px-3">
                      <Search size={16} className="shrink-0 text-mut" />
                      <input
                        value={menuQuery}
                        onChange={(event) => setMenuQuery(event.target.value)}
                        placeholder="Search"
                        className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-fg outline-none placeholder:text-mut"
                      />
                      <Link href="/settings" aria-label="Settings" className="text-mut hover:text-fg">
                        <Settings size={16} />
                      </Link>
                    </div>

                    <div className="mt-2">
                      <Link
                        href="/-/feed"
                        onClick={() => setMenuOpen(false)}
                        className="flex h-[52px] items-center gap-3 rounded-md px-3 text-[15px] font-medium text-fg hover:bg-white/[0.06]"
                      >
                        <House size={20} className="text-mut" />
                        {t("menu.feed")}
                      </Link>
                      <Link
                        href="/discovery"
                        onClick={() => setMenuOpen(false)}
                        className="flex h-[52px] items-center gap-3 rounded-md px-3 text-[15px] font-medium text-fg hover:bg-white/[0.06]"
                      >
                        <Compass size={20} className="text-mut" />
                        {t("menu.discover")}
                      </Link>
                      <Link
                        href="/signup/create"
                        onClick={() => setMenuOpen(false)}
                        className="flex h-[52px] items-center gap-3 rounded-md px-3 text-[15px] font-medium text-fg hover:bg-white/[0.06]"
                      >
                        <Plus size={20} className="text-mut" />
                        {t("menu.create")}
                      </Link>
                    </div>

                    {filteredGroups.length > 0 && (
                      <div className="mt-1 border-t border-white/[0.08] pt-1">
                        {filteredGroups.map((item) => (
                          <Link
                            key={item.slug}
                            href={`/${item.slug}`}
                            onClick={() => setMenuOpen(false)}
                            className="flex h-[52px] items-center gap-3 rounded-md px-3 text-[15px] font-medium text-fg hover:bg-white/[0.06]"
                          >
                            <GroupMark group={item} size={32} radius={6} />
                            <span className="truncate">{item.name}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>

          {variant === "app" && group && (
            <div
              aria-disabled="true"
              title="Search is coming later"
              className="relative hidden h-12 min-w-0 flex-1 cursor-default items-center px-1 md:flex"
            >
              <div className="relative flex h-12 w-full items-center">
                <Search size={18} className="pointer-events-none absolute start-4 text-mut" />
                <span className="flex h-12 w-full items-center rounded-[10px] bg-[#444444] ps-10 pe-3 text-[16px] text-mut">
                  {t("header.search")}
                </span>
              </div>
            </div>
          )}

          <div className="flex shrink-0 items-center gap-2">
            {variant === "app" ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setChatOpen((value) => !value);
                    setNotifOpen(false);
                    setMenuOpen(false);
                  }}
                  aria-label={t("header.chats")}
                  className={HEADER_ICON_BUTTON}
                >
                  <ChatIcon />
                  {unreadChats > 0 && (
                    <span className="pointer-events-none absolute left-[30px] top-[-2px] flex h-6 w-6 items-center justify-center rounded-[33px] bg-badge text-[13px] leading-[19.5px] text-[#ffffff]">
                      {unreadChats > 99 ? "99+" : unreadChats}
                    </span>
                  )}
                </button>

                <div className="relative" ref={bellRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen((value) => !value);
                      setChatOpen(false);
                      setMenuOpen(false);
                    }}
                    aria-label={t("header.notifications")}
                    className={HEADER_ICON_BUTTON}
                  >
                    <BellIcon />
                    {unread > 0 && (
                      <span className="pointer-events-none absolute left-[30px] top-[-2px] flex h-6 w-6 items-center justify-center rounded-[33px] bg-badge text-[13px] leading-[19.5px] text-[#ffffff]">
                        {unread > 99 ? "99+" : unread}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <NotificationsPopup
                      onClose={() => setNotifOpen(false)}
                      communitySlug={group?.slug ?? null}
                    />
                  )}
                </div>

                {isLoggedIn ? (
                  <div className="relative" ref={userMenuRef}>
                    <button
                      type="button"
                      onClick={() => setUserMenuOpen((value) => !value)}
                      aria-label="User menu"
                      aria-expanded={userMenuOpen}
                      className={HEADER_ICON_BUTTON}
                    >
                      <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-[#df1a1a] avatar-shell text-[16px] font-medium text-[#ffffff]">
                        {viewer?.avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={viewer.avatar_url}
                            alt={viewer.name}
                            loading="eager"
                            fetchPriority="high"
                            decoding="async"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          (viewer?.name ?? "N").charAt(0)
                        )}
                      </span>
                    </button>

                    {userMenuOpen && (
                      <div className="absolute right-0 top-full z-50 mt-2 w-[224px] overflow-hidden rounded-[10px] bg-[#333] shadow-[0_4px_8.4px_rgba(0,0,0,0.75)]">
                        {langOpen ? (
                          <>
                            <button
                              type="button"
                              onClick={() => setLangOpen(false)}
                              className="flex h-[53px] w-full items-center gap-2 px-[15px] text-left text-[16px] text-[#e4e4e4]"
                            >
                              <span className="text-[#909090]">‹</span> {t("menu.language")}
                            </button>
                            <div className="h-px w-full bg-[#3d3d3d]" />
                            {LOCALES.map((item) => (
                              <button
                                key={item.code}
                                type="button"
                                onClick={() => {
                                  setLocale(item.code);
                                  setLangOpen(false);
                                  setUserMenuOpen(false);
                                }}
                                className="flex h-[45px] w-full items-center justify-between px-[15px] text-left text-[16px] text-[#909090] hover:bg-[#3a3a3a]"
                              >
                                {item.native}
                                {locale === item.code && <span className="text-[13px]">✓</span>}
                              </button>
                            ))}
                          </>
                        ) : (
                          <>
                            <div className="flex h-[53px] items-center px-[15px]">
                              <span className="truncate text-[16px] text-[#e4e4e4]">
                                {viewer?.email ?? viewer?.name ?? t("menu.member")}
                              </span>
                            </div>

                            <Link
                              href={viewer?.username ? `/@${viewer.username}` : "/settings"}
                              onClick={() => setUserMenuOpen(false)}
                              className="mt-1 flex h-[52px] items-center px-[15px] text-[16px] font-bold text-[#e4e4e4] hover:bg-[#3a3a3a]"
                            >
                              {t("menu.profile")}
                            </Link>
                            <Link
                              href="/settings"
                              onClick={() => setUserMenuOpen(false)}
                              className="flex h-[52px] items-center px-[15px] text-[16px] font-bold text-[#e4e4e4] hover:bg-[#3a3a3a]"
                            >
                              {t("menu.settings")}
                            </Link>
                            <Link
                              href="/affiliates"
                              onClick={() => setUserMenuOpen(false)}
                              className="flex h-[52px] items-center px-[15px] text-[16px] font-bold text-[#e4e4e4] hover:bg-[#3a3a3a]"
                            >
                              {t("menu.affiliates")}
                            </Link>

                            <div className="h-px w-full bg-[#3d3d3d]" />

                            <ThemeToggle />

                            <button
                              type="button"
                              onClick={() => setLangOpen(true)}
                              className="mt-1 flex h-[45px] w-full items-center gap-2 px-[15px] text-left text-[16px] text-[#909090] hover:bg-[#3a3a3a]"
                            >
                              <Globe size={16} />
                              {t("menu.language")}
                              <ChevronRight size={15} className="ml-auto" />
                            </button>

                            <Link
                              href="/support"
                              onClick={() => setUserMenuOpen(false)}
                              className="flex h-[45px] items-center px-[15px] text-[16px] text-[#909090] hover:bg-[#3a3a3a]"
                            >
                              {t("menu.help")}
                            </Link>
                            <Link
                              href="/signup/create"
                              onClick={() => setUserMenuOpen(false)}
                              className="flex h-[45px] items-center px-[15px] text-[16px] text-[#909090] hover:bg-[#3a3a3a]"
                            >
                              {t("menu.create")}
                            </Link>
                            <Link
                              href="/discovery"
                              onClick={() => setUserMenuOpen(false)}
                              className="flex h-[45px] items-center px-[15px] text-[16px] text-[#909090] hover:bg-[#3a3a3a]"
                            >
                              {t("menu.discover")}
                            </Link>

                            <button
                              type="button"
                              onClick={() => void signOut()}
                              className="flex h-[53px] w-full items-center px-[15px] text-left text-[16px] text-[#909090] hover:bg-[#3a3a3a]"
                            >
                              {t("menu.logout")}
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="ml-1 hidden items-center gap-2 sm:flex">
                    <Link href="/login" className="px-2 text-[15px] font-medium text-fg/80 hover:text-fg">
                      {t("auth.login")}
                    </Link>
                    <Link href="/signup" className="sk-btn sk-btn-accent h-9 whitespace-nowrap px-4 text-[13px]">
                      {t("auth.signup")}
                    </Link>
                  </div>
                )}
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/login" className="px-2 text-[15px] font-medium text-fg/80 hover:text-fg">
                  {t("auth.login")}
                </Link>
                <Link href="/signup" className="sk-btn sk-btn-accent h-9 whitespace-nowrap px-4 text-[13px]">
                  {t("auth.signup")}
                </Link>
              </div>
            )}
          </div>
        </div>

        {group && showTabs && (
          <div className="border-b border-white/10 pt-[7px]">
            <div className="mx-auto w-full max-w-[1109px] px-3">
              <nav className="flex h-10 items-stretch overflow-x-auto">
                {TABS.map((tab) => {
                  const active = tab.key === activeTab;
                  return (
                    <Link
                      key={tab.key}
                      href={`/${group.slug}${tab.href}`}
                      className={`relative flex h-10 items-center whitespace-nowrap px-4 text-[16px] font-medium transition-colors ${
                        active ? "text-fg" : "text-[#909090] hover:text-fg"
                      }`}
                    >
                      {/* Skool paints the active marker under the label itself, not across the whole tab. */}
                      <span className={`relative ${active ? "after:absolute after:-bottom-[7px] after:left-0 after:h-[3px] after:w-full after:rounded-full after:bg-accent" : ""}`}>
                        {t(`nav.${tab.key}`)}
                      </span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          </div>
        )}
      </header>

      {isLoggedIn && <ChatDeliveryWatcher />}
      {chatOpen && <ChatPopup onClose={() => setChatOpen(false)} />}
    </>
  );
}
