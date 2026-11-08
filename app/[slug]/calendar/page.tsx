import { notFound } from "next/navigation";
import CalendarView from "@/components/skool/CalendarView";
import { getCommunityBySlug, getCommunityEvents, getViewer } from "@/lib/communities";

export default async function CalendarPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { community } = await getCommunityBySlug(slug);
  if (!community) notFound();

  const [events, { user }] = await Promise.all([getCommunityEvents(community.id), getViewer()]);
  const isOwner = user?.id === community.creator_id;

  return <CalendarView events={events} communityId={community.id} isOwner={isOwner} />;
}
