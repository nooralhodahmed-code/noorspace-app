import { CalendarDays } from "lucide-react";
import InviteButton from "@/components/skool/InviteButton";
import ChatMemberButton from "@/components/skool/ChatMemberButton";
import JoinRequests from "@/components/skool/JoinRequests";
import { getCommunityMembers, getJoinRequests, getJoinedCommunity, getPublicProfile } from "@/lib/communities";
import {
  displayName,
  formatMembers,
  initialsFrom,
  levelForPoints,
  type MemberRow,
} from "@/lib/format";

export default async function MembersPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { slug } = await params;
  const { tab } = await searchParams;
  const { community, user, supabase } = await getJoinedCommunity(slug);
  const isOwner = user.id === community.creator_id;

  const [members, creator, requests, viewerMembership] = await Promise.all([
    getCommunityMembers(community.id),
    getPublicProfile(community.creator_id),
    isOwner ? getJoinRequests(community.id) : Promise.resolve([]),
    supabase.from("memberships").select("role").eq("community_id", community.id).eq("member_id", user.id).maybeSingle(),
  ]);

  // Owner and admins may always message a member; everyone else has to respect both switches.
  const viewerRole = (viewerMembership.data as { role: string } | null)?.role ?? "member";
  const viewerIsAdmin = isOwner || viewerRole === "owner" || viewerRole === "admin";
  const memberChatAllowed = community.allow_member_chat !== false;

  const rows: MemberRow[] =
    members.length > 0
      ? members
      : creator
        ? [{ member_id: creator.id, joined_at: community.created_at, profile: creator }]
        : [];

  const memberCount = community.member_count ?? rows.length;

  return (
    <main className="mx-auto w-full max-w-[1085px] px-3 pb-24 pt-[39px]">
      <div className="flex flex-wrap items-center gap-2">
        <span className="sk-pill" data-active="true">
          Members <span className="ml-1 text-white/50">{formatMembers(memberCount)}</span>
        </span>
        <span className="sk-pill">
          Admins <span className="ml-1 text-white/50">1</span>
        </span>
        <span className="sk-pill">
          Online <span className="ml-1 text-white/50">0</span>
        </span>
        <div className="ml-auto">
          <InviteButton slug={community.slug} communityId={community.id} />
        </div>
      </div>

      {isOwner && <JoinRequests requests={requests} highlight={tab === "requests"} />}

      <div className="mt-4 overflow-hidden rounded-xl border border-white/[0.07] bg-surface-2">
        {rows.length === 0 ? (
          <p className="px-6 py-16 text-center text-[15px] text-mut">No members yet.</p>
        ) : (
          rows.map((row) => {
            const profile = row.profile;
            const level = levelForPoints(profile?.xp_total ?? 0);
            const isAdmin = profile?.id === community.creator_id;
            const handle =
              profile?.username ??
              `${(profile?.full_name ?? "member")
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-|-$/g, "")}-${row.member_id.slice(0, 4)}`;

            return (
              <div key={row.member_id} className="flex items-start gap-4 border-b border-white/[0.06] p-5 last:border-b-0">
                <div className="relative shrink-0">
                  <span className="flex h-[72px] w-[72px] items-center justify-center overflow-hidden rounded-full bg-surface-3 text-lg font-bold text-white">
                    {profile?.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={profile.avatar_url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      initialsFrom(displayName(profile))
                    )}
                  </span>
                  <span className="absolute -bottom-0.5 -right-0.5 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-surface-2 bg-ink px-1 text-[11px] font-bold text-white">
                    {level.level}
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[19px] font-bold text-white">{displayName(profile)}</span>
                    {isAdmin && <span className="text-[14px]">👑</span>}
                  </div>
                  <p className="text-[13px] text-dim">@{handle}</p>
                  <p className="mt-2 text-[14px] leading-6 text-mut">
                    {profile?.bio?.trim() || "Member"}
                  </p>
                  <p className="mt-2 flex items-center gap-2 text-[13px] text-dim">
                    <CalendarDays size={13} />
                    Joined{" "}
                    {new Date(row.joined_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                </div>

                {row.member_id === user.id ? null : (
                  <ChatMemberButton
                    memberId={row.member_id}
                    communityId={community.id}
                    blockedReason={
                      !viewerIsAdmin && !memberChatAllowed
                        ? "Member-to-member chat is turned off in this community"
                        : !viewerIsAdmin && profile?.allow_dms === false
                          ? "This member turned off messages"
                          : null
                    }
                  />
                )}
              </div>
            );
          })
        )}
      </div>
    </main>
  );
}
