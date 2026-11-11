"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { COMMUNITY_PREFS_EVENT, MOTHER_COMMUNITY_SLUG, readCommunityPrefs, sortByCommunityOrder, type CommunityPrefs } from "@/lib/community-prefs";
import {
  Bell,
  ChevronRight,
  Compass,
  Globe,
  House,
  MessageSquare,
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

function GroupMark({ group, size = 40, radius = 10 }: { group?: NavGroup | null; size?: number; radius?: number }) {
  return (
    <span
      className="flex shrink-0 items-center justify-center overflow-hidden bg-[#df1a1a] text-[18px] font-medium text-[#ffffff]"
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
          <div className="relative flex items-center" ref={menuRef}>
            {variant === "marketing" ? (
              <div className="flex h-16 items-center px-1">
                <Logo />
              </div>
            ) : group ? (
              <Link
                href={`/${group.slug}`}
                className="flex h-12 max-w-[260px] items-center gap-2 rounded-[10px] pl-1 pr-2 transition-colors hover:bg-white/[0.06]"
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
                  className="flex h-12 w-12 items-center justify-center rounded-full text-fg/80 transition-colors hover:bg-white/[0.06] hover:text-fg"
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
              className="relative mx-auto hidden h-12 w-full max-w-[625px] cursor-default items-center px-2 md:flex"
            >
              <div className="relative flex h-12 w-full items-center">
                <Search size={18} className="pointer-events-none absolute start-4 text-mut" />
                <span className="flex h-12 w-full items-center rounded-[10px] bg-[#444444] ps-10 pe-3 text-[16px] text-mut">
                  {t("header.search")}
                </span>
              </div>
            </div>
          )}

          <div className="ml-auto flex items-center">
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
                  className="relative flex h-12 w-12 items-center justify-center rounded-full text-[#909090] transition-colors hover:bg-white/[0.06] hover:text-fg"
                >
                  <MessageSquare size={23} strokeWidth={1.7} />
                  {unreadChats > 0 && (
                    <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-danger" />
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
                    className="relative flex h-12 w-12 items-center justify-center rounded-full text-[#909090] transition-colors hover:bg-white/[0.06] hover:text-fg"
                  >
                    <Bell size={25} strokeWidth={1.6} />
                    {unread > 0 && (
                      <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-danger" />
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
                  <div className="relative ml-1" ref={userMenuRef}>
                    <button
                      type="button"
                      onClick={() => setUserMenuOpen((value) => !value)}
                      aria-label="User menu"
                      aria-expanded={userMenuOpen}
                      className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-[#df1a1a] text-[16px] font-medium text-[#ffffff] ring-2 ring-transparent hover:ring-white/20"
                    >
                      {viewer?.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={viewer.avatar_url} alt={viewer.name} className="h-full w-full object-cover" />
                      ) : (
                        (viewer?.name ?? "N").charAt(0)
                      )}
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
