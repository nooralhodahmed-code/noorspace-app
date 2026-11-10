import Link from "next/link";
import { ShieldAlert, Users } from "lucide-react";
import GroupSettingsDrawer from "./GroupSettingsDrawer";
import JoinButton from "./JoinButton";
import { createClient } from "@/utils/supabase/server";
import { getCommunityLeaderboard, getMembershipStatus, getViewer } from "@/lib/communities";
import { displayName, formatMembers, initialsFrom, joinLabel, type CommunitySummary, type PublicProfile } from "@/lib/format";

type Props = {
  community: CommunitySummary;
  creator: PublicProfile | null;
  isMember: boolean;
  isLoggedIn?: boolean;
  inviteToken?: string | null;
};

export default async function GroupSidebar({ community, creator, isMember, isLoggedIn = false, inviteToken = null }: Props) {
  const members = community.member_count ?? 0;
  const supabase = await createClient();
  const { data: onlineData } = await supabase.rpc("community_online_count", { p_community: community.id });
  const online = typeof onlineData === "number" ? onlineData : 0;
  const { user } = await getViewer();
  const isOwner = user?.id === community.creator_id;
  const leaderboard = await getCommunityLeaderboard(community.id);
  const membershipStatus = user ? await getMembershipStatus(community.id, user.id) : null;

  return (
    <aside className="w-full shrink-0 lg:w-[273px]">
      <div className="overflow-hidden rounded-[10px] bg-surface-3">
        {isOwner ? (
          <Link
            href={`/${community.slug}?sm=adminGeneral`}
            className="relative flex h-[144px] w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#2f4f7d] via-[#3a5f52] to-[#8cab46]"
          >
            {community.cover_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={community.cover_url} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="text-[16px] font-medium text-white">Upload cover photo</span>
            )}
          </Link>
        ) : (
          <div className="relative h-[144px] w-full overflow-hidden bg-gradient-to-br from-[#2f4f7d] via-[#3a5f52] to-[#8cab46]">
            {community.cover_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={community.cover_url} alt="" className="h-full w-full object-cover" />
            )}
          </div>
        )}

        <div className="px-[17px] py-[17px]">
          <h2 className="text-[18px] font-medium leading-[27px] text-fg">{community.name}</h2>
          <p className="text-[13px] font-bold leading-[20px] text-[#909090]">noorspace.com/{community.slug}</p>

          <p className="mt-[25px] text-[16px] leading-6 text-fg">
            {community.description?.trim() || "Add your group description here by clicking the \u201cSettings\u201d button."}
          </p>

          <div className="mt-[25px] grid grid-cols-3 divide-x divide-[#444] border-y border-[#444] py-7 text-center">
            <div>
              <p className="text-[18px] font-medium leading-[27px] text-fg">{formatMembers(members)}</p>
              <p className="text-[13px] leading-[20px] text-[#909090]">Member</p>
            </div>
            <div>
              <p className="text-[18px] font-medium leading-[27px] text-fg">{formatMembers(online)}</p>
              <p className="text-[13px] leading-[20px] text-[#909090]">Online</p>
            </div>
            <div>
              <p className="text-[18px] font-medium leading-[27px] text-fg">1</p>
              <p className="text-[13px] leading-[20px] text-[#909090]">Admin</p>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-surface text-[11px] font-bold text-white ring-2 ring-surface-3">
              {creator?.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={creator.avatar_url} alt="" className="h-full w-full object-cover" />
              ) : (
                initialsFrom(displayName(creator, "Community admin"))
              )}
            </span>
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-surface text-[11px] font-semibold text-mut ring-2 ring-surface-3">
              <Users size={13} />
            </span>
          </div>

          <div className="mt-4">
            {isMember ? (
              isOwner ? (
                <Link
                  href={`/${community.slug}?sm=adminGeneral`}
                  className="flex h-12 w-full items-center justify-center rounded-[4px] border border-[#444] text-[16px] font-bold uppercase text-[#909090] transition-colors hover:border-[#666] hover:text-fg"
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

            {isOwner && (
              <Link
                href={`/${community.slug}/-/reports`}
                className="mt-2 flex h-9 w-full items-center justify-center gap-2 rounded-[6px] border border-[#444] text-[13px] font-bold text-[#909090] transition-colors hover:text-white"
              >
                <ShieldAlert size={14} />
                Reports
              </Link>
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
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    index === 0
                      ? "bg-[#f0b429] text-ink"
                      : index === 1
                        ? "bg-[#c9ccd1] text-ink"
                        : index === 2
                          ? "bg-[#cd7f32] text-white"
                          : "bg-surface-3 text-mut"
                  }`}
                >
                  {index + 1}
                </span>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-surface-3 text-[10px] font-medium text-white">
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

          <Link
            href={`/${community.slug}/-/leaderboards`}
            className="mt-3 block text-[13px] font-medium text-link hover:underline"
          >
            See all leaderboards
          </Link>
        </div>
      )}

      <p className="mt-4 flex items-center justify-center gap-1 text-[12px] text-dim">
        Powered by
        <span className="font-bold text-white">
          noOr<span className="text-accent">Space</span>
        </span>
      </p>
    </aside>
  );
}