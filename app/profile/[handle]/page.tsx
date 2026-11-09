import TopBar from "@/components/skool/TopBar";
import ProfileView from "@/components/skool/ProfileView";
import { getPublicProfile, getViewer, getViewerCommunities } from "@/lib/communities";

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  return { title: `${decodeURIComponent(handle)} (@${decodeURIComponent(handle)})` };
}

export default async function PublicProfilePage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const { user } = await getViewer();
  const groups = user ? await getViewerCommunities(user.id) : [];
  const viewerProfile = user ? await getPublicProfile(user.id) : null;

  return (
    <div className="min-h-screen bg-ink">
      <TopBar
        groups={groups.map(({ slug, name, avatar_url }) => ({ slug, name, avatar_url }))}
        isLoggedIn={Boolean(user)}
        viewer={
          user
            ? {
                name: viewerProfile?.display_name || viewerProfile?.full_name || user.email || "Member",
                avatar_url: viewerProfile?.avatar_url ?? null,
                username: viewerProfile?.username ?? null,
              }
            : null
        }
      />
      <ProfileView handle={decodeURIComponent(handle)} />
    </div>
  );
}
