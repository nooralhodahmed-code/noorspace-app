import { notFound } from "next/navigation";
import Link from "next/link";
import PostCard from "./PostCard";
import FollowButton from "./FollowButton";
import { createClient } from "@/utils/supabase/server";
import { getViewer } from "@/lib/communities";
import {
  LEVELS,
  displayName,
  formatMembers,
  initialsFrom,
  levelForPoints,
  priceLabel,
  type CommunitySummary,
  type PostRow,
} from "@/lib/format";

const MEMBER_COMMUNITY_COLUMNS =
  "id, slug, name, description, avatar_url, cover_url, category, language, member_count, pricing_type, price_amount, price_currency, billing_interval, is_published, creator_id, created_at, settings";

export default async function ProfileView({ handle }: { handle: string }) {
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("public_profiles")
    .select("id, username, full_name, display_name, avatar_url, bio, role, xp_total")
    .ilike("username", handle)
    .maybeSingle();

  if (!profile) notFound();

  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const [{ data: memberships }, { data: postRows }, { data: activityRows }] = await Promise.all([
    supabase.from("memberships").select("community_id").eq("member_id", profile.id).eq("status", "active"),
    supabase
      .from("posts")
      .select(
        "id, community_id, author_id, title, content, image_urls, type, is_pinned, likes_count, comments_count, created_at"
      )
      .eq("author_id", profile.id)
      .eq("is_deleted", false)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("posts")
      .select("created_at")
      .eq("author_id", profile.id)
      .eq("is_deleted", false)
      .gte("created_at", sixMonthsAgo.toISOString())
      .limit(1000),
  ]);

  const communityIds = Array.from(
    new Set([
      ...((memberships ?? []) as Array<{ community_id: string }>).map((row) => row.community_id),
      ...((postRows ?? []) as Array<{ community_id: string }>).map((row) => row.community_id),
    ])
  );

  const { data: communityRows } = communityIds.length
    ? await supabase.from("communities").select(MEMBER_COMMUNITY_COLUMNS).in("id", communityIds)
    : { data: [] as unknown[] };

  const communities = (communityRows ?? []) as unknown as CommunitySummary[];
  const communityMap = new Map(communities.map((community) => [community.id, community]));
  const posts = (postRows ?? []) as unknown as PostRow[];

  const { user: viewer } = await getViewer();
  const isOwner = viewer?.id === profile.id;
  const { data: xpRows } = isOwner
    ? await supabase
        .from("xp_events")
        .select("event_type, xp_earned, created_at")
        .eq("member_id", profile.id)
        .order("created_at", { ascending: false })
        .limit(5)
    : { data: null };

  const counts = new Map<string, number>();
  for (const row of (activityRows ?? []) as Array<{ created_at: string }>) {
    const key = new Date(row.created_at).toISOString().slice(0, 10);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const days: Array<{ date: string; count: number }> = [];
  const today = new Date();
  for (let i = 181; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    const key = date.toISOString().slice(0, 10);
    days.push({ date: key, count: counts.get(key) ?? 0 });
  }

  const [{ count: followerCount }, { count: followingCount }] = await Promise.all([
    supabase.from("follows").select("follower_id", { count: "exact", head: true }).eq("following_id", profile.id),
    supabase.from("follows").select("follower_id", { count: "exact", head: true }).eq("follower_id", profile.id),
  ]);

  const name = displayName(profile);
  const xp = profile.xp_total ?? 0;
  const level = levelForPoints(xp);
  const activeDays = days.filter((day) => day.count > 0).length;
  const currentFloor = LEVELS.find((entry) => entry.level === level.level)?.points ?? 0;
  const nextFloor = LEVELS.find((entry) => entry.level === level.nextLevel)?.points ?? currentFloor;
  const levelProgress = nextFloor > currentFloor ? Math.round(((xp - currentFloor) / (nextFloor - currentFloor)) * 100) : 100;

  return (
    <main className="mx-auto w-full max-w-[1000px] px-4 pb-24 pt-6 md:px-6">
      <section className="rounded-xl border border-white/[0.07] bg-surface-2 p-6">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-[#df1a1a] avatar-shell text-2xl font-bold text-white">
            {profile.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={profile.avatar_url} alt={name} className="h-full w-full object-cover" />
            ) : (
              initialsFrom(name)
            )}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-[28px] font-bold leading-tight text-white">{name}</h1>
              {viewer && viewer.id !== profile.id && <FollowButton targetId={profile.id} />}
            </div>
            <p className="text-[14px] text-dim">@{profile.username ?? handle}</p>
            <p className="mt-1 text-[13px] text-mut">
              <span className="font-medium text-fg">{followerCount ?? 0}</span> followers
              <span className="px-1.5 text-dim">·</span>
              <span className="font-medium text-fg">{followingCount ?? 0}</span> following
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px]">
              <span className="rounded-full bg-white/5 px-2.5 py-1 font-semibold text-white/70">
                Level {level.level}
              </span>
              <span className="rounded-full bg-white/5 px-2.5 py-1 font-semibold text-white/70">
                {formatMembers(profile.xp_total ?? 0)} points
              </span>
              {profile.role && profile.role !== "member" && (
                <span className="rounded-full bg-accent/15 px-2.5 py-1 font-semibold capitalize text-accent">
                  {profile.role}
                </span>
              )}
            </div>
          </div>
        </div>
        {profile.bio && <p className="mt-4 text-[15px] leading-7 text-fg/80">{profile.bio}</p>}
      </section>

      <section className="mt-4 rounded-xl border border-white/[0.07] bg-surface p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[15px] font-medium text-fg">Points & level</h2>
          <p className="text-[13px] text-mut">
            {xp} points · Level {level.level}
          </p>
        </div>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-ok" style={{ width: `${Math.min(100, Math.max(0, levelProgress))}%` }} />
        </div>
        <p className="mt-2 text-[13px] text-dim">
          {level.nextLevel ? `${level.pointsToNext} points to Level ${level.nextLevel}` : "Max level reached"}
        </p>
        <ul className="mt-4 grid grid-cols-1 gap-2 text-[13px] text-mut sm:grid-cols-2">
          <li className="rounded-lg bg-white/[0.04] px-3 py-2">+10 · Create a post</li>
          <li className="rounded-lg bg-white/[0.04] px-3 py-2">+5 · Comment on a post</li>
          <li className="rounded-lg bg-white/[0.04] px-3 py-2">+1 · Someone likes your post or comment</li>
          <li className="rounded-lg bg-white/[0.04] px-3 py-2">+50 · Complete a lesson</li>
        </ul>

        {isOwner && xpRows && xpRows.length > 0 && (
          <div className="mt-5 border-t border-white/[0.07] pt-4">
            <p className="text-[12px] font-medium uppercase tracking-wide text-dim">Your last points</p>
            <ul className="mt-2 space-y-1.5 text-[13px] text-mut">
              {(xpRows as Array<{ event_type: string; xp_earned: number; created_at: string }>).map((row, index) => (
                <li key={`${row.event_type}-${index}`} className="flex items-center justify-between">
                  <span>{XP_LABELS[row.event_type] ?? row.event_type}</span>
                  <span className="text-fg">+{row.xp_earned}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="mt-4 rounded-xl border border-white/[0.07] bg-surface-2 p-6">
        <h2 className="text-[15px] font-bold text-white">Activity</h2>
        <p className="mt-1 text-[12px] text-dim">
          {activeDays} active day{activeDays === 1 ? "" : "s"} in the last 6 months
        </p>
        <div className="mt-4 overflow-x-auto">
          <div className="flex gap-1">
            {chunk(days, 7).map((week, index) => (
              <div key={index} className="flex flex-col gap-1">
                {week.map((day) => (
                  <span
                    key={day.date}
                    title={`${day.date}: ${day.count} post${day.count === 1 ? "" : "s"}`}
                    className={`h-3 w-3 rounded-sm ${heatClass(day.count)}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mt-4">
        <h2 className="mb-3 text-[18px] font-bold text-white">Communities</h2>
        {communities.length === 0 ? (
          <p className="rounded-xl border border-white/[0.07] bg-surface-2 px-5 py-6 text-[13px] text-mut">
            Not a member of any community yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {communities.map((community) => (
              <Link
                key={community.id}
                href={`/${community.slug}`}
                className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-surface-2 p-4 hover:border-white/20"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#df1a1a] avatar-shell text-sm font-bold text-white">
                  {community.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={community.avatar_url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    community.name.charAt(0)
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-bold text-white">{community.name}</span>
                  <span className="block text-[12px] text-dim">
                    {formatMembers(community.member_count ?? 0)} members · {priceLabel(community)}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="mt-6 space-y-3">
        <h2 className="text-[18px] font-bold text-white">Recent posts</h2>
        {posts.length === 0 ? (
          <p className="rounded-xl border border-white/[0.07] bg-surface-2 px-5 py-6 text-[13px] text-mut">
            No posts yet.
          </p>
        ) : (
          posts.map((post) => {
            const community = communityMap.get(post.community_id);
            if (!community) return null;
            return (
              <PostCard
                key={post.id}
                post={{ ...post, author: profile }}
                community={community}
                viewerId={isOwner ? profile.id : null}
              />
            );
          })
        )}
      </section>
    </main>
  );
}

const XP_LABELS: Record<string, string> = {
  post_created: "Post created",
  comment: "Comment on a post",
  like_received: "Like received",
  lesson_complete: "Lesson completed",
};

function chunk<T>(items: T[], size: number) {
  const result: T[][] = [];
  for (let i = 0; i < items.length; i += size) result.push(items.slice(i, i + size));
  return result;
}

function heatClass(count: number) {
  if (count === 0) return "bg-white/[0.06]";
  if (count === 1) return "bg-ok/30";
  if (count === 2) return "bg-ok/55";
  if (count <= 4) return "bg-ok/75";
  return "bg-ok";
}
