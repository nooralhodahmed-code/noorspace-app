import { notFound, redirect } from "next/navigation";
import AboutView from "@/components/skool/AboutView";
import FeedView from "@/components/skool/FeedView";
import ProfileView from "@/components/skool/ProfileView";
import type { AdminTab } from "@/components/skool/AdminView";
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
  searchParams: Promise<{ invite?: string; join?: string; sm?: string }>;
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

  // Back from signup/login with a join intent: finish joining, then show the feed.
  // join_community is idempotent — an existing member is never added twice (no duplicate
  // row, so member_count and the "joined" notification cannot fire again).
  if (wantsJoin && user) {
    if (!isMember) {
      await supabase.rpc("join_community", { p_community_id: community.id });
    }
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

  return <FeedView community={community} creator={creator} adminTab={adminTabFrom(query.sm)} />;
}

/* Skool opens its group admin from the same community URL with ?sm=admin<Screen>. */
function adminTabFrom(value?: string): AdminTab | null {
  switch (value) {
    case "adminGeneral":
      return "General";
    case "adminMedia":
      return "Media";
    case "adminAffiliates":
      return "Affiliates";
    case "adminInvite":
      return "Invite";
    case "adminDiscovery":
      return "Discovery";
    case "adminCommunity":
      return "Community";
    case "adminNotifications":
      return "Notifications";
    case "adminDashboard":
      return "Dashboard";
    default:
      return null;
  }
}
