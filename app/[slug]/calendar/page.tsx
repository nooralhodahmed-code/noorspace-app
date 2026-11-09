import CalendarView from "@/components/skool/CalendarView";
import { getCommunityEvents, getJoinedCommunity } from "@/lib/communities";

export default async function CalendarPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { community, user } = await getJoinedCommunity(slug);
  const events = await getCommunityEvents(community.id);
  const isOwner = user.id === community.creator_id;

  return <CalendarView events={events} communityId={community.id} isOwner={isOwner} />;
}
