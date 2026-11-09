import { notFound, redirect } from "next/navigation";
import AboutView from "@/components/skool/AboutView";
import FeedView from "@/components/skool/FeedView";
import ProfileView from "@/components/skool/ProfileView";
import {
  getCommunityBySlug,
  getCommunityReviews,
  getPublicProfile,
  getViewer,
  isCommunityMember,
} from "@/lib/communities";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug.startsWith("@")) return { title: `${slug.slice(1)} (@${slug.slice(1)})` };
  const { community } = await getCommunityBySlug(slug);
  return { title: community ? `${community.name}` : "Community not found" };
}

export default async function CommunityPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ invite?: string; join?: string }>;
}) {
  const { slug } = await params;
  if (slug.startsWith("@")) return <ProfileView handle={slug.slice(1)} />;

  const { community } = await getCommunityBySlug(slug);
  if (!community) notFound();

  const query = await searchParams;
  const inviteToken = typeof query.invite === "string" ? query.invite : "";
  const wantsJoin = query.join === "1";

  const { supabase, user } = await getViewer();
  const isMember = user ? await isCommunityMember(community.id, user.id) : false;

  // Back from signup with a join intent: finish joining, then show the feed.
  if (wantsJoin && user && !isMember) {
    await supabase
      .from("memberships")
      .insert({ community_id: community.id, member_id: user.id, status: "active" });
    redirect(`/${slug}`);
  }

  // A member who opens an invite link does not need the extra query string.
  if (inviteToken && user && isMember) {
    await supabase.rpc("redeem_invite", { p_token: inviteToken });
    redirect(`/${slug}`);
  }

  const creator = await getPublicProfile(community.creator_id);

  if (!user || !isMember) {
    const { reviews, myReview } = await getCommunityReviews(community.id, user?.id ?? null);
    return (
      <AboutView
        community={community}
        creator={creator}
        isMember={isMember}
        isLoggedIn={Boolean(user)}
        inviteToken={inviteToken || null}
        reviews={reviews}
        myReview={myReview}
      />
    );
  }

  return <FeedView community={community} creator={creator} />;
}
