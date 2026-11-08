import { notFound } from "next/navigation";
import AboutView from "@/components/skool/AboutView";
import FeedView from "@/components/skool/FeedView";
import ProfileView from "@/components/skool/ProfileView";
import {
  getCommunityBySlug,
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

export default async function CommunityPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug.startsWith("@")) return <ProfileView handle={slug.slice(1)} />;

  const { community } = await getCommunityBySlug(slug);
  if (!community) notFound();

  const [{ user }, creator] = await Promise.all([getViewer(), getPublicProfile(community.creator_id)]);
  const isMember = user ? await isCommunityMember(community.id, user.id) : false;

  if (!user || !isMember) {
    return <AboutView community={community} creator={creator} isMember={isMember} isLoggedIn={Boolean(user)} />;
  }

  return <FeedView community={community} creator={creator} />;
}
