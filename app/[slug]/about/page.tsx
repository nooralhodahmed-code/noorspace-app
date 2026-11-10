import { notFound } from "next/navigation";
import AboutView from "@/components/skool/AboutView";
import {
  getCommunityBySlug,
  getCommunityReviews,
  getPublicProfile,
  getPublishedCommunities,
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
  const popular = ownerView
    ? (await getPublishedCommunities()).communities.filter((row) => row.id !== community.id).slice(0, 3)
    : [];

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
      popular={popular.map((row) => ({ slug: row.slug, name: row.name, avatar_url: row.avatar_url ?? null }))}
    />
  );
}
