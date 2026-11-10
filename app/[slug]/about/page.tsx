import { notFound } from "next/navigation";
import AboutView from "@/components/skool/AboutView";
import {
  getCommunityBySlug,
  getCommunityReviews,
  getPublicProfile,
  getViewer,
  isCommunityMember,
} from "@/lib/communities";

export default async function AboutPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ view?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const { community } = await getCommunityBySlug(slug);
  if (!community) notFound();

  const [{ user }, creator] = await Promise.all([getViewer(), getPublicProfile(community.creator_id)]);
  const isMember = user ? await isCommunityMember(community.id, user.id) : false;
  const { reviews, myReview } = await getCommunityReviews(community.id, user?.id ?? null);
  const isOwner = Boolean(user && user.id === community.creator_id);

  // Skool shows the owner their landing-page editor until they pick "View as member".
  const ownerView = isOwner && query.view !== "member";

  return (
    <AboutView
      community={community}
      creator={creator}
      isMember={isMember}
      isLoggedIn={Boolean(user)}
      reviews={reviews}
      myReview={myReview}
      ownerView={ownerView}
      canEdit={isOwner}
    />
  );
}
