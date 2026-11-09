"use client";

import { usePathname } from "next/navigation";
import TopBar, { type NavGroup } from "./TopBar";
import type { TabKey } from "@/lib/format";

type Props = {
  group: NavGroup;
  groups: NavGroup[];
  isLoggedIn: boolean;
  showTabs?: boolean;
  viewer: { name: string; avatar_url: string | null; username?: string | null; email?: string | null } | null;
};

export default function GroupHeader({ group, groups, isLoggedIn, showTabs = true, viewer }: Props) {
  const pathname = usePathname();
  const rest = pathname.slice(`/${group.slug}`.length);

  let activeTab: TabKey = "community";
  if (rest.startsWith("/classroom")) activeTab = "classroom";
  else if (rest.startsWith("/calendar")) activeTab = "calendar";
  else if (rest.startsWith("/-/members")) activeTab = "members";
  else if (rest.startsWith("/-/map")) activeTab = "map";
  else if (rest.startsWith("/-/leaderboards")) activeTab = "leaderboards";
  else if (rest.startsWith("/about")) activeTab = "about";

  return (
    <TopBar
      group={group}
      groups={groups}
      isLoggedIn={isLoggedIn}
      viewer={viewer}
      activeTab={activeTab}
      showTabs={showTabs}
    />
  );
}
