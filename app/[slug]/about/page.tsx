import { notFound } from "next/navigation";
import AboutView from "@/components/skool/AboutView";
import { getCommunityBySlug, getCommunityReviews, getPublicProfile, getViewer, isCommunityMember } from "@/lib/communities";

export default async function AboutPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { community } = await getCommunityBySlug(slug);
  if (!community) notFound();

  const [{ user }, creator] = await Promise.all([getViewer(), getPublicProfile(community.creator_id)]);
  const isMember = user ? await isCommunityMember(community.id, user.id) : false;
  const { reviews, myReview } = await getCommunityReviews(community.id, user?.id ?? null);

  return (
    <AboutView
      community={community}
      creator={creator}
      isMember={isMember}
      isLoggedIn={Boolean(user)}
      reviews={reviews}
      myReview={myReview}
    />
  );
}
