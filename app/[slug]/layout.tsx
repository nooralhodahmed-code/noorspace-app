import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import GroupHeader from "@/components/skool/GroupHeader";
import GroupRail from "@/components/skool/GroupRail";
import PreviewBar from "@/components/skool/PreviewBar";
import TopBar from "@/components/skool/TopBar";
import { getCommunityBySlug, getMembershipStatus, getPublicProfile, getViewer, getViewerCommunities } from "@/lib/communities";
import { descriptionText } from "@/lib/description-media";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (slug.startsWith("@")) return { title: `${slug.slice(1)} (@${slug.slice(1)})` };
  const { community } = await getCommunityBySlug(slug);
  if (!community) return { title: "Community not found" };
  return {
    title: community.name,
    description: descriptionText(community.description) || `Join ${community.name}.`,
  };
}

export default async function GroupLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  if (slug.startsWith("@")) {
    const { user } = await getViewer();
    const groups = user ? await getViewerCommunities(user.id) : [];
    const viewerProfile = user ? await getPublicProfile(user.id) : null;

    return (
      <div className="min-h-screen bg-ink">
        <TopBar
          groups={groups.map(({ slug: groupSlug, name, avatar_url }) => ({ slug: groupSlug, name, avatar_url }))}
          isLoggedIn={Boolean(user)}
          viewer={
            user
              ? {
                  name: viewerProfile?.display_name || viewerProfile?.full_name || user.email || "Member",
                  avatar_url: viewerProfile?.avatar_url ?? null,
                  username: viewerProfile?.username ?? null,
                  email: user.email ?? null,
                }
              : null
          }
        />
        {children}
      </div>
    );
  }

  const { community } = await getCommunityBySlug(slug);
  if (!community) notFound();

  const { user } = await getViewer();
  const groups = user ? await getViewerCommunities(user.id) : [];
  const viewerProfile = user ? await getPublicProfile(user.id) : null;
  const membershipStatus = user ? await getMembershipStatus(community.id, user.id) : null;
  const isOwner = Boolean(user && user.id === community.creator_id);

  return (
    <div className="min-h-screen bg-ink">
      <GroupHeader
        group={{ slug: community.slug, name: community.name, avatar_url: community.avatar_url }}
        groups={groups.map(({ slug: groupSlug, name, avatar_url }) => ({ slug: groupSlug, name, avatar_url }))}
        isLoggedIn={Boolean(user)}
        showTabs={membershipStatus === "active"}
        viewer={
          user
            ? {
                name: viewerProfile?.display_name || viewerProfile?.full_name || user.email || "Member",
                avatar_url: viewerProfile?.avatar_url ?? null,
                username: viewerProfile?.username ?? null,
                email: user.email ?? null,
              }
            : null
        }
      />
      {children}
      <GroupRail
        groups={groups.map(({ slug: groupSlug, name, avatar_url, created_at, creator_id }) => ({
          slug: groupSlug,
          name,
          avatar_url,
          created_at,
          creator_id,
        }))}
        currentSlug={community.slug}
        viewerId={user?.id ?? null}
      />
      <Suspense fallback={null}>
        <PreviewBar slug={community.slug} isOwner={isOwner} />
      </Suspense>
    </div>
  );
}
