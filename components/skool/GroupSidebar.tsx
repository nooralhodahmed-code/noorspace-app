import Link from "next/link";
import GroupSettingsDrawer from "./GroupSettingsDrawer";
import JoinButton from "./JoinButton";
import { createClient } from "@/utils/supabase/server";
import { getCommunityLeaderboard, getMembershipStatus, getViewer } from "@/lib/communities";
import { formatMembers, initialsFrom, displayName, joinLabel, type CommunitySummary, type PublicProfile } from "@/lib/format";
import { descriptionText } from "@/lib/description-media";

type Props = {
  community: CommunitySummary;
  creator: PublicProfile | null;
  isMember: boolean;
  isLoggedIn?: boolean;
  inviteToken?: string | null;
};

export default async function GroupSidebar({ community, isMember, isLoggedIn = false, inviteToken = null }: Props) {
  const members = community.member_count ?? 0;
  const supabase = await createClient();
  const { data: onlineData } = await supabase.rpc("community_online_count", { p_community: community.id });
  const online = typeof onlineData === "number" ? onlineData : 0;
  const { user } = await getViewer();
  const isOwner = user?.id === community.creator_id;
  const leaderboard = await getCommunityLeaderboard(community.id);
  const membershipStatus = user ? await getMembershipStatus(community.id, user.id) : null;

  // Members can read co-membership rows; guests cannot, and the creator is always one admin.
  let admins = 1;
  if (membershipStatus === "active") {
    const { count } = await supabase
      .from("memberships")
      .select("id", { count: "exact", head: true })
      .eq("community_id", community.id)
      .eq("status", "active")
      .in("role", ["owner", "admin"]);
    admins = count ?? 1;
  }

  return (
    <aside className="w-full shrink-0 lg:w-[273px]">
      <div className="relative overflow-hidden rounded-[10px] bg-[#333]">
        {/* Skool's corner sash, measured on skool.com/<group>/about: 120x37 rotated 45°, anchored
            inside the group card so the card's overflow clips it, gold #f8d481, 11px copy. */}
        <Link
          href="/"
          className="absolute right-[-30px] top-[10px] z-[3] flex h-[37px] w-[120px] rotate-45 flex-col items-center justify-start gap-[2px] bg-orange pt-1 text-center text-[11px] leading-none text-[#202124] [filter:drop-shadow(0_1px_8px_rgba(0,0,0,0.1))_drop-shadow(0_2px_6px_rgba(60,64,67,0.15))_drop-shadow(0_1px_2px_rgba(60,64,67,0.32))]"
        >
          <span>powered by</span>
          <span className="text-[10px] font-extrabold tracking-tight">noOrSpace</span>
        </Link>
        {isOwner ? (
          <Link
            href={`/${community.slug}?sm=adminGeneral`}
            className="relative flex h-[144px] w-full items-center justify-center overflow-hidden bg-[#df1a1a] avatar-shell"
          >
            {community.cover_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={community.cover_url}
                alt=""
                loading="eager"
                fetchPriority="high"
                decoding="async"
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-[16px] font-medium text-white">Upload cover photo</span>
            )}
          </Link>
        ) : (
          <div className="relative h-[144px] w-full overflow-hidden bg-[#df1a1a] avatar-shell">
            {community.cover_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={community.cover_url}
                alt=""
                loading="eager"
                fetchPriority="high"
                decoding="async"
                className="h-full w-full object-cover"
              />
            )}
          </div>
        )}

        <div className="px-[17px] py-[17px]">
          <h2 className="text-[18px] font-medium leading-[27px] text-fg">{community.name}</h2>
          <p className="text-[13px] font-bold leading-[20px] text-[#909090]">noorspace.com/{community.slug}</p>

          <p className="mt-[25px] text-[16px] leading-6 text-fg">
            {descriptionText(community.description) ||
              "Add your group description here by clicking the \u201cSettings\u201d button."}
          </p>

          <div className="mt-[25px] flex items-start gap-12 py-2">
            <div>
              <p className="text-[18px] font-medium leading-[27px] text-fg">{formatMembers(members)}</p>
              <p className="text-[13px] leading-[20px] text-[#909090]">Member</p>
            </div>
            <div>
              <p className="text-[18px] font-medium leading-[27px] text-fg">{formatMembers(online)}</p>
              <p className="text-[13px] leading-[20px] text-[#909090]">Online</p>
            </div>
            <div>
              <p className="text-[18px] font-medium leading-[27px] text-fg">{admins}</p>
              <p className="text-[13px] leading-[20px] text-[#909090]">Admin</p>
            </div>
          </div>

          <div className="mt-4">
            {isMember ? (
              isOwner ? (
                <Link
                  href={`/${community.slug}?sm=adminGeneral`}
                  className="flex h-12 w-full items-center justify-center rounded-[4px] border border-line text-[16px] font-bold text-[#909090] transition-colors hover:border-[#666] hover:text-fg"
                >
                  Settings
                </Link>
              ) : (
                <GroupSettingsDrawer
                  community={{
                    id: community.id,
                    slug: community.slug,
                    name: community.name,
                    description: community.description,
                    category: community.category,
                    avatar_url: community.avatar_url,
                    cover_url: community.cover_url,
                    media_urls: community.media_urls ?? null,
                    join_mode: community.join_mode ?? "auto",
                    post_min_level: community.post_min_level ?? 0,
                    allow_member_chat: community.allow_member_chat !== false,
                    is_published: community.is_published,
                    creator_id: community.creator_id,
                  }}
                  isOwner={false}
                  viewerId={user?.id ?? null}
                />
              )
            ) : (
              <JoinButton
                communityId={community.id}
                slug={community.slug}
                isLoggedIn={isLoggedIn}
                isMember={isMember}
                inviteToken={inviteToken}
                label={joinLabel(community)}
                joinMode={community.join_mode ?? "auto"}
                membershipStatus={membershipStatus}
              />
            )}

          </div>
        </div>
      </div>

      {leaderboard.length > 0 && (
        <div className="mt-4 rounded-xl border border-white/[0.06] bg-surface-2 p-5">
          <h3 className="text-[16px] font-bold text-white">Leaderboard</h3>
          <div className="mt-3 space-y-2.5">
            {leaderboard.slice(0, 5).map((row, index) => (
              <Link
                key={row.member.id}
                href={row.member.username ? `/@${row.member.username}` : "/discovery"}
                className="flex items-center gap-2.5 hover:opacity-90"
              >
                <span
                  className={`flex h-[27px] w-[27px] shrink-0 items-center justify-center rounded-full text-[16px] font-bold ${
                    index === 0
                      ? "bg-orange text-[#ffffff]"
                      : index === 1
                        ? "bg-[#909090] text-[#ffffff]"
                        : index === 2
                          ? "bg-[#a77b53] text-[#ffffff]"
                          : "text-[#909090]"
                  }`}
                >
                  {index + 1}
                </span>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#df1a1a] avatar-shell text-[10px] font-medium text-[#ffffff]">
                  {row.member.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={row.member.avatar_url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    initialsFrom(displayName(row.member))
                  )}
                </span>
                <span className="min-w-0 flex-1 truncate text-[14px] text-fg">{displayName(row.member)}</span>
                <span className="text-[13px] font-semibold text-ok">+{row.points}</span>
              </Link>
            ))}
          </div>

          {leaderboard.length > 5 && (
            <Link
              href={`/${community.slug}/-/leaderboards`}
              className="mt-3 block text-[13px] font-medium text-link hover:underline"
            >
              See all leaderboards
            </Link>
          )}
        </div>
      )}

      <p className="mt-4 flex items-center justify-center gap-[6px] text-[14px] text-[#909090]">
        <Link href="/" className="flex items-center gap-[6px] hover:underline">
          powered by
          <span className="text-[14px] font-bold text-fg">
            noOr<span className="text-accent">Space</span>
          </span>
        </Link>
      </p>
    </aside>
  );
}