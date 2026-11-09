import { notFound } from "next/navigation";
import GroupSidebar from "@/components/skool/GroupSidebar";
import PostCard from "@/components/skool/PostCard";
import CommentSection, { type CommentItem } from "@/components/skool/CommentSection";
import { createClient } from "@/utils/supabase/server";
import {
  getCommunityBySlug,
  getJoinedCommunity,
  getPublicProfile,
  getViewer,
  isCommunityMember,
} from "@/lib/communities";
import type { PostRow } from "@/lib/format";

export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string; postId: string }>;
}) {
  const { slug, postId } = await params;
  // Posts are member-only in Skool; a guest is sent back to the About page.
  const { community } = await getJoinedCommunity(slug);

  const supabase = await createClient();
  const { data } = await supabase
    .from("posts")
    .select(
      "id, community_id, author_id, title, content, image_urls, type, is_pinned, likes_count, comments_count, created_at"
    )
    .eq("id", postId)
    .eq("community_id", community.id)
    .eq("is_deleted", false)
    .maybeSingle();

  if (!data) notFound();

  const [author, creator, { user }] = await Promise.all([
    getPublicProfile((data as { author_id: string }).author_id),
    getPublicProfile(community.creator_id),
    getViewer(),
  ]);

  if (user) {
    await supabase
      .from("post_reads")
      .upsert({ post_id: postId, user_id: user.id }, { onConflict: "post_id,user_id" });
  }

  const isMember = user ? await isCommunityMember(community.id, user.id) : false;
  const post = { ...(data as unknown as PostRow), author };

  const { data: commentRows } = await supabase
    .from("comments")
    .select("id, content, created_at, author_id, parent_comment_id, likes_count")
    .eq("post_id", postId)
    .eq("is_deleted", false)
    .order("created_at", { ascending: true });

  const rows = (commentRows ?? []) as Array<{
    id: string;
    content: string;
    created_at: string;
    author_id: string;
    parent_comment_id: string | null;
    likes_count: number | null;
  }>;
  const authorIds = Array.from(new Set(rows.map((row) => row.author_id)));
  const commentAuthors = await Promise.all(authorIds.map((id) => getPublicProfile(id)));
  const authorMap = new Map(authorIds.map((id, index) => [id, commentAuthors[index]]));
  const comments: CommentItem[] = rows.map((row) => ({
    id: row.id,
    content: row.content,
    created_at: row.created_at,
    author: authorMap.get(row.author_id) ?? null,
    parent_comment_id: row.parent_comment_id,
    likes_count: row.likes_count,
  }));

  const viewerProfile = user ? await getPublicProfile(user.id) : null;

  return (
    <main className="mx-auto w-full max-w-[1085px] px-3 pb-24 pt-[39px]">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[770px_273px] lg:gap-[42px]">
        <div className="min-w-0">
          <article className="overflow-hidden rounded-[10px] border border-[#444] bg-[#333]">
            <PostCard
              post={post}
              community={community}
              viewerId={user?.id ?? null}
              canModerate={user?.id === community.creator_id}
              variant="detail"
            />
            <CommentSection
              postId={postId}
              viewer={viewerProfile}
              initialComments={comments}
              canModerate={user?.id === community.creator_id}
              variant="detail"
            />
          </article>
        </div>

        <GroupSidebar community={community} creator={creator} isMember={isMember} />
      </div>
    </main>
  );
}
