import TopBar from "@/components/skool/TopBar";
import ProfileView from "@/components/skool/ProfileView";
import { getPublicProfile, getViewer, getViewerCommunities } from "@/lib/communities";

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  return { title: `${decodeURIComponent(handle)} (@${decodeURIComponent(handle)})` };
}

export default async function PublicProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ handle: string }>;
  searchParams: Promise<{ g?: string }>;
}) {
  const { handle } = await params;
  const { g } = await searchParams;
  const { user } = await getViewer();
  const groups = user ? await getViewerCommunities(user.id) : [];
  const viewerProfile = user ? await getPublicProfile(user.id) : null;
  /* Skool's profile header carries the community the profile was opened from (`?g=`) — that is what
     puts the group link, the switcher and the search field in the bar. Falling back to the viewer's
     first community keeps the search on screen for a signed-in member. */
  const headerGroup = groups.find((group) => group.slug === g) ?? groups[0] ?? null;

  return (
    <div className="min-h-screen bg-ink">
      <TopBar
        group={headerGroup ? { slug: headerGroup.slug, name: headerGroup.name, avatar_url: headerGroup.avatar_url } : null}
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
