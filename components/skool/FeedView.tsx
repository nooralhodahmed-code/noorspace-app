import Link from "next/link";
import { CalendarDays } from "lucide-react";
import GroupSidebar from "./GroupSidebar";
import CommunityFeed from "./CommunityFeed";
import AdminView, { type AdminTab } from "./AdminView";
import {
  getCommunityCategories,
  getCommunityEvents,
  getCommunityPosts,
  getPublicProfile,
  getViewer,
} from "@/lib/communities";
import {
  displayName,
  levelForPoints,
  nowMs,
  type CommunitySummary,
  type PublicProfile,
} from "@/lib/format";

type Props = {
  community: CommunitySummary;
  creator: PublicProfile | null;
  adminTab?: AdminTab | null;
};

export default async function FeedView({ community, creator, adminTab = null }: Props) {
  const { supabase, user } = await getViewer();
  const viewerProfile = user ? await getPublicProfile(user.id) : null;

  const [posts, events, categories] = await Promise.all([
    getCommunityPosts(community.id),
    getCommunityEvents(community.id),
    getCommunityCategories(community.id),
  ]);

  // Skool's "Set up your group" card is creator-only and is driven by real progress:
  // cover uploaded, description written, 3 people joined through invites, first post written.
  let setup: { coverDone: boolean; aboutDone: boolean; invitesDone: number; postDone: boolean } | null = null;
  if (user && user.id === community.creator_id) {
    const [{ data: inviteRows }, { data: ownPosts }] = await Promise.all([
      supabase.from("community_invites").select("uses").eq("community_id", community.id),
      supabase.from("posts").select("id").eq("community_id", community.id).eq("author_id", user.id).limit(1),
    ]);
    setup = {
      coverDone: Boolean(community.cover_url),
      aboutDone: Boolean(community.description?.trim()),
      invitesDone: (inviteRows ?? []).reduce(
        (total: number, row: { uses?: number | null }) => total + (row.uses ?? 0),
        0
      ),
      postDone: (ownPosts ?? []).length > 0,
    };
  }

  const now = nowMs();
  const nextEvent = events.find((event) => new Date(event.starts_at).getTime() > now);
  const level = levelForPoints(viewerProfile?.xp_total ?? 0);
  const viewer = {
    name: displayName(viewerProfile, user?.email?.split("@")[0] ?? "Member"),
    avatar_url: viewerProfile?.avatar_url ?? null,
  };

  return (
    <main className="mx-auto w-full max-w-[1085px] px-3 pb-24 pt-[39px]">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[770px_273px] lg:gap-[42px]">
        <div className="min-w-0">
          {nextEvent && (
            <Link
              href={`/${community.slug}/calendar`}
              className="mb-3 flex items-center justify-center gap-2 py-2 text-[14px] font-medium text-link hover:underline"
            >
              <CalendarDays size={15} />
              <span className="text-mut">🔒 {nextEvent.title} is happening in</span>
              <span>
                {Math.max(
                  1,
                  Math.ceil((new Date(nextEvent.starts_at).getTime() - now) / 86_400_000)
                )}{" "}
                days
              </span>
            </Link>
          )}

          <CommunityFeed
            community={community}
            posts={posts}
            categories={categories}
            viewer={viewer}
            viewerId={user?.id ?? null}
            canModerate={user?.id === community.creator_id}
            level={level.level}
            pointsToNext={level.pointsToNext}
            setup={setup}
          />
        </div>

        <GroupSidebar community={community} creator={creator} isMember />
      </div>

      {adminTab && setup && user ? (
        <AdminView
          community={{
            id: community.id,
            slug: community.slug,
            name: community.name,
            description: community.description,
            category: community.category,
            avatar_url: community.avatar_url,
            cover_url: community.cover_url,
            is_published: community.is_published,
            creator_id: community.creator_id,
            media_urls: community.media_urls ?? null,
            settings: (community.settings ?? null) as {
              support_email?: string;
              private?: boolean;
              discovery_listed?: boolean;
            } | null,
          }}
          viewerEmail={user.email ?? null}
          initialTab={adminTab}
          setup={setup}
          memberCount={community.member_count ?? 0}
          postCount={posts.length}
        />
      ) : null}
    </main>
  );
}
