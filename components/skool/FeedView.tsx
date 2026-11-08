import Link from "next/link";
import { CalendarDays } from "lucide-react";
import GroupSidebar from "./GroupSidebar";
import CommunityFeed from "./CommunityFeed";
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
  type CommunitySummary,
  type PublicProfile,
} from "@/lib/format";

type Props = {
  community: CommunitySummary;
  creator: PublicProfile | null;
};

export default async function FeedView({ community, creator }: Props) {
  const { user } = await getViewer();
  const viewerProfile = user ? await getPublicProfile(user.id) : null;

  const [posts, events, categories] = await Promise.all([
    getCommunityPosts(community.id),
    getCommunityEvents(community.id),
    getCommunityCategories(community.id),
  ]);

  const nextEvent = events.find((event) => new Date(event.starts_at).getTime() > Date.now());
  const level = levelForPoints(viewerProfile?.xp_total ?? 0);
  const viewer = {
    name: displayName(viewerProfile) === "Community admin" ? user?.email?.split("@")[0] ?? "You" : displayName(viewerProfile),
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
                  Math.ceil((new Date(nextEvent.starts_at).getTime() - Date.now()) / 86_400_000)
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
          />
        </div>

        <GroupSidebar community={community} creator={creator} isMember />
      </div>
    </main>
  );
}
