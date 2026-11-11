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
    <main className="mx-auto w-full max-w-[1109px] px-3 pb-24 pt-8">
      <div className="flex h-12 items-center justify-between gap-3">
        <h1 className="text-[16px] font-medium leading-6 text-fg">
          Members <span className="text-mut">{formatMembers(memberCount)}</span>
        </h1>
        <InviteButton slug={community.slug} communityId={community.id} />
      </div>

      {isOwner && <JoinRequests requests={requests} highlight={tab === "requests"} />}

      <div className="mt-4 border-t-[0.8px] border-line">
        {rows.length === 0 ? (
          <p className="py-16 text-center text-[16px] text-mut">No members yet.</p>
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
              <div
                key={row.member_id}
                className="flex h-[63px] items-center gap-3 border-b-[0.8px] border-line py-2"
              >
                <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden text-white rounded-full bg-[#df1a1a] avatar-shell text-[15px] font-bold text-fg">
                  {profile?.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={profile.avatar_url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    initialsFrom(displayName(profile))
                  )}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[16px] font-bold leading-6 text-fg">
                    {displayName(profile)}
                    {isAdmin && <span className="ml-1 text-[13px] font-normal text-mut">Admin</span>}
                  </p>
                  <p className="truncate text-[13px] leading-5 text-mut">
                    @{handle} · Level {level.level} · joined{" "}
                    {new Date(row.joined_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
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

