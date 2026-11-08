import { notFound } from "next/navigation";
import AboutView from "@/components/skool/AboutView";
import type { ReviewItem } from "@/components/skool/ReviewsSection";
import { createClient } from "@/utils/supabase/server";
import { getCommunityBySlug, getPublicProfile, getViewer, isCommunityMember } from "@/lib/communities";

export default async function AboutPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { community } = await getCommunityBySlug(slug);
  if (!community) notFound();

  const [{ user }, creator] = await Promise.all([getViewer(), getPublicProfile(community.creator_id)]);
  const isMember = user ? await isCommunityMember(community.id, user.id) : false;

  const supabase = await createClient();
  const { data: reviewRows } = await supabase
    .from("community_reviews")
    .select("id, rating, body, created_at, member_id")
    .eq("community_id", community.id)
    .order("created_at", { ascending: false })
    .limit(30);

  const rows = (reviewRows ?? []) as Array<{
    id: string;
    rating: number;
    body: string | null;
    created_at: string;
    member_id: string;
  }>;

  const authorIds = Array.from(new Set(rows.map((row) => row.member_id)));
  const authors = authorIds.length
    ? (((
        await supabase
          .from("public_profiles")
          .select("id, username, full_name, display_name, avatar_url")
          .in("id", authorIds)
      ).data ?? []) as Array<{
        id: string;
        username: string | null;
        full_name: string | null;
        display_name: string | null;
        avatar_url: string | null;
      }>)
    : [];
  const authorMap = new Map(authors.map((author) => [author.id, author]));

  const reviews: ReviewItem[] = rows.map((row) => {
    const author = authorMap.get(row.member_id);
    return {
      id: row.id,
      rating: row.rating,
      body: row.body,
      created_at: row.created_at,
      member_id: row.member_id,
      authorName: author?.display_name || author?.full_name || author?.username || "Member",
      authorAvatar: author?.avatar_url ?? null,
    };
  });

  const mine = user ? rows.find((row) => row.member_id === user.id) : undefined;

  return (
    <AboutView
      community={community}
      creator={creator}
      isMember={isMember}
      isLoggedIn={Boolean(user)}
      reviews={reviews}
      myReview={mine ? { rating: mine.rating, body: mine.body } : null}
    />
  );
}
