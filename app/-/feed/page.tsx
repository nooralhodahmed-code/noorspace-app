import { redirect } from "next/navigation";
import TopBar from "@/components/skool/TopBar";
import PostCard from "@/components/skool/PostCard";
import { createClient } from "@/utils/supabase/server";
import {
  getCommunityBySlug,
  getPublicProfile,
  getPublicProfiles,
  getViewer,
  getViewerCommunities,
} from "@/lib/communities";
import type { CommunitySummary, PostRow } from "@/lib/format";

export const metadata = { title: "Feed · noOrSpace" };

export default async function GlobalFeedPage() {
  const { user, supabase } = await getViewer();
  if (!user) redirect("/login");

  const [groups, viewerProfile] = await Promise.all([
    getViewerCommunities(user.id),
    getPublicProfile(user.id),
  ]);

  const ids = groups.map((group) => group.id);

  let posts: PostRow[] = [];
  if (ids.length > 0) {
    const { data } = await supabase
      .from("posts")
      .select("id, community_id, author_id, title, content, image_urls, type, is_pinned, likes_count, comments_count, created_at")
      .in("community_id", ids)
      .eq("is_deleted", false)
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .limit(30);

    const rows = (data ?? []) as unknown as PostRow[];
    const profiles = await getPublicProfiles(Array.from(new Set(rows.map((row) => row.author_id))));
    const byId = new Map(profiles.map((profile) => [profile.id, profile]));
    posts = rows.map((row) => ({ ...row, author: byId.get(row.author_id) ?? null }));
  }

  const groupsById = new Map<string, CommunitySummary>(groups.map((group) => [group.id, group]));

  return (
    <div className="min-h-screen bg-ink">
      <TopBar
        isLoggedIn
        groups={groups.map(({ slug, name, avatar_url }) => ({ slug, name, avatar_url }))}
        viewer={{
          name: viewerProfile?.display_name || viewerProfile?.full_name || user.email || "Member",
          avatar_url: viewerProfile?.avatar_url ?? null,
          username: viewerProfile?.username ?? null,
          email: user.email ?? null,
        }}
      />

      <main className="mx-auto w-full max-w-[720px] px-4 pb-24 pt-6">
        {posts.length === 0 ? (
          <div className="sk-card px-6 py-16 text-center">
            <p className="text-[20px] font-semibold text-white">Your feed is empty</p>
            <p className="mt-2 text-[14px] text-mut">Join a community to see posts here.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map((post) => {
              const community = groupsById.get(post.community_id);
              if (!community) return null;
              return <PostCard key={post.id} post={post} community={community} />;
            })}
          </div>
        )}
      </main>
    </div>
  );
}
