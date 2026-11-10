import { createClient } from "@/utils/supabase/server";
import { notFound, redirect } from "next/navigation";
import type {
  CommunityCategory,
  CommunitySummary,
  CourseRow,
  EventRow,
  MemberRow,
  PostRow,
  PublicProfile,
} from "./format";
import type { CourseAccessMode } from "./courses";

const COMMUNITY_COLUMNS = [
  "id",
  "slug",
  "name",
  "description",
  "avatar_url",
  "cover_url",
  "media_urls",
  "landing_video_url",
  "category",
  "language",
  "member_count",
  "pricing_type",
  "price_amount",
  "price_currency",
  "billing_interval",
  "is_published",
  "creator_id",
  "join_mode",
  "post_min_level",
  "allow_member_chat",
  "created_at",
  "settings",
  "rating_avg",
  "rating_count",
].join(",");

const PUBLIC_PROFILE_COLUMNS = [
  "id",
  "username",
  "full_name",
  "display_name",
  "avatar_url",
  "bio",
  "role",
  "xp_total",
  "country",
  "city",
  "allow_dms",
].join(",");

export async function getPublishedCommunities(options?: { category?: string; q?: string }) {
  const supabase = await createClient();
  let query = supabase
    .from("communities")
    .select(COMMUNITY_COLUMNS)
    .eq("is_published", true)
    .eq("is_deleted", false)
    .order("created_at", { ascending: false });

  if (options?.category && options.category !== "all") {
    query = query.eq("category", options.category);
  }
  if (options?.q) {
    query = query.ilike("name", `%${options.q}%`);
  }

  const { data, error } = await query;
  const rows = (data ?? []) as unknown as CommunitySummary[];
  return {
    // Discovery → "Show in Discovery" lives in communities.settings.discovery_listed.
    communities: rows.filter((community) => community.settings?.discovery_listed !== false),
    error: error?.message ?? null,
  };
}

export async function getCommunityBySlug(slug: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("communities")
    .select(COMMUNITY_COLUMNS)
    .eq("slug", slug)
    .eq("is_published", true)
    .eq("is_deleted", false)
    .maybeSingle();

  return {
    community: (data ?? null) as CommunitySummary | null,
    error: error?.message ?? null,
  };
}

export async function getPublicProfile(id: string) {
  if (!id) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("public_profiles")
    .select(PUBLIC_PROFILE_COLUMNS)
    .eq("id", id)
    .maybeSingle();

  return (data ?? null) as PublicProfile | null;
}

export async function getPublicProfiles(ids: string[]) {
  if (!ids.length) return [] as PublicProfile[];
  const supabase = await createClient();
  const { data } = await supabase
    .from("public_profiles")
    .select(PUBLIC_PROFILE_COLUMNS)
    .in("id", ids);

  return (data ?? []) as unknown as PublicProfile[];
}

export async function getViewer() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function isCommunityMember(communityId: string, userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("memberships")
    .select("id")
    .eq("community_id", communityId)
    .eq("member_id", userId)
    .eq("status", "active")
    .maybeSingle();

  return Boolean(data);
}

/** active / pending / cancelled / expired / banned, or null when there is no row. */
export async function getMembershipStatus(communityId: string, userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("memberships")
    .select("status")
    .eq("community_id", communityId)
    .eq("member_id", userId)
    .maybeSingle();

  return ((data as { status: string } | null)?.status ?? null) as string | null;
}

/**
 * Skool hides everything but the About page from non-members: `/classroom`, `/calendar`
 * and `/-/members` bounce a guest back to `/about`. Returns the community for members.
 */
export async function getJoinedCommunity(slug: string) {
  const { community } = await getCommunityBySlug(slug);
  if (!community) notFound();

  const { supabase, user } = await getViewer();
  if (!user) redirect(`/${slug}`);

  const status = await getMembershipStatus(community.id, user.id);
  if (status !== "active") redirect(`/${slug}`);

  return { community, user, supabase };
}

/** Pending join requests for a community (owner only, enforced by RLS). */
export async function getJoinRequests(communityId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("memberships")
    .select("id, member_id, joined_at")
    .eq("community_id", communityId)
    .eq("status", "pending")
    .order("joined_at", { ascending: true });

  const rows = (data ?? []) as Array<{ id: string; member_id: string; joined_at: string }>;
  if (!rows.length) return [];

  const profiles = await getPublicProfiles(rows.map((row) => row.member_id));
  const byId = new Map(profiles.map((profile) => [profile.id, profile]));

  return rows.map((row) => {
    const profile = byId.get(row.member_id) ?? null;
    return {
      id: row.id,
      member_id: row.member_id,
      joined_at: row.joined_at,
      name: displayNameOf(profile),
      avatar_url: profile?.avatar_url ?? null,
    };
  });
}

function displayNameOf(profile: PublicProfile | null) {
  return profile?.display_name || profile?.full_name || profile?.username || "Member";
}

export async function getViewerCommunities(userId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("memberships")
    .select(`community_id, communities (${COMMUNITY_COLUMNS})`)
    .eq("member_id", userId)
    .eq("status", "active");

  const rows = (data ?? []) as unknown as Array<{ communities: CommunitySummary | CommunitySummary[] | null }>;
  return rows
    .flatMap((row) => (Array.isArray(row.communities) ? row.communities : row.communities ? [row.communities] : []))
    .filter(Boolean);
}

/* Settings lists pending requests too (Skool shows them as "… • Pending"), which is why this
   one carries the membership status while `getViewerCommunities` stays active-only for the app. */
export async function getSettingsCommunities(userId: string) {
  const supabase = await createClient();
  const [{ data }, { data: owned }] = await Promise.all([
    supabase
      .from("memberships")
      .select(`status, community_id, communities (${COMMUNITY_COLUMNS})`)
      .eq("member_id", userId)
      .in("status", ["active", "pending"]),
    supabase.from("communities").select(COMMUNITY_COLUMNS).eq("creator_id", userId),
  ]);

  const rows = (data ?? []) as unknown as Array<{
    status: string;
    communities: CommunitySummary | CommunitySummary[] | null;
  }>;
  const list = rows.flatMap((row) => {
    const found = Array.isArray(row.communities) ? row.communities : row.communities ? [row.communities] : [];
    return found.filter(Boolean).map((community) => ({ ...community, membership_status: row.status }));
  });

  /* A creator always sees their community here, even if the membership trigger never ran. */
  const seen = new Set(list.map((community) => community.id));
  for (const community of (owned ?? []) as unknown as CommunitySummary[]) {
    if (!seen.has(community.id)) list.push({ ...community, membership_status: "active" });
  }

  return list;
}

/* Where a signed-in visitor lands: their last created community, else the newest community
   they belong to, else nothing (Discovery). */
export async function getDefaultCommunitySlug(userId: string) {
  const communities = await getViewerCommunities(userId);
  if (communities.length === 0) return null;

  const owned = communities.filter((community) => community.creator_id === userId);
  const pool = owned.length > 0 ? owned : communities;
  const newest = [...pool].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )[0];

  return newest?.slug ?? null;
}

export async function getCommunityCategories(communityId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("community_categories")
    .select("id, community_id, name, emoji, position")
    .eq("community_id", communityId)
    .order("position", { ascending: true });

  if (error || !data) return [] as CommunityCategory[];
  return data as unknown as CommunityCategory[];
}

export async function getCommunityPosts(communityId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("posts")
    .select(
      "id, community_id, author_id, content, title, image_urls, type, is_pinned, likes_count, comments_count, created_at, category_id, video_url, poll, attachments"
    )
    .eq("community_id", communityId)
    .eq("is_deleted", false)
    .eq("status", "published")
    .order("is_pinned", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(30);

  if (error || !data) return [] as PostRow[];

  const posts = data as unknown as PostRow[];
  const authorIds = Array.from(new Set(posts.map((post) => post.author_id)));

  const { data: commentRows } = await supabase
    .from("comments")
    .select("post_id, author_id, created_at")
    .in(
      "post_id",
      posts.map((post) => post.id)
    )
    .eq("is_deleted", false)
    .order("created_at", { ascending: false })
    .limit(200);

  const commentsByPost = new Map<string, { authorIds: string[]; lastAt: string }>();
  for (const comment of ((commentRows ?? []) as unknown as Array<{
    post_id: string;
    author_id: string;
    created_at: string;
  }>)) {
    const entry = commentsByPost.get(comment.post_id);
    if (!entry) {
      commentsByPost.set(comment.post_id, { authorIds: [comment.author_id], lastAt: comment.created_at });
      continue;
    }
    if (!entry.authorIds.includes(comment.author_id) && entry.authorIds.length < 5) {
      entry.authorIds.push(comment.author_id);
    }
  }

  const commenterIds = Array.from(
    new Set(Array.from(commentsByPost.values()).flatMap((entry) => entry.authorIds))
  );

  const [profiles, commenterProfiles] = await Promise.all([
    getPublicProfiles(authorIds),
    commenterIds.length > 0 ? getPublicProfiles(commenterIds) : Promise.resolve([] as PublicProfile[]),
  ]);

  const byId = new Map(profiles.map((profile) => [profile.id, profile]));
  const commentersById = new Map<string, PublicProfile>();
  for (const profile of commenterProfiles) commentersById.set(profile.id, profile);
  for (const profile of profiles) if (!commentersById.has(profile.id)) commentersById.set(profile.id, profile);

  const categories = await getCommunityCategories(communityId);
  const categoryById = new Map(categories.map((category) => [category.id, category]));

  const pollPostIds = posts.filter((post) => post.poll).map((post) => post.id);
  const pollCounts = new Map<string, Record<string, number>>();
  const myVotes = new Map<string, string>();

  const { data: authData } = await supabase.auth.getUser();
  const viewerId = authData.user?.id ?? null;

  if (pollPostIds.length > 0) {
    const { data: voteRows } = await supabase
      .from("poll_votes")
      .select("post_id, option_id, user_id")
      .in("post_id", pollPostIds);

    for (const vote of ((voteRows ?? []) as unknown as Array<{
      post_id: string;
      option_id: string;
      user_id: string;
    }>)) {
      const bucket = pollCounts.get(vote.post_id) ?? {};
      bucket[vote.option_id] = (bucket[vote.option_id] ?? 0) + 1;
      pollCounts.set(vote.post_id, bucket);
      if (viewerId && vote.user_id === viewerId) myVotes.set(vote.post_id, vote.option_id);
    }
  }

  const readIds = new Set<string>();
  if (viewerId && posts.length > 0) {
    const { data: readRows } = await supabase
      .from("post_reads")
      .select("post_id")
      .eq("user_id", viewerId)
      .in(
        "post_id",
        posts.map((post) => post.id)
      );
    for (const row of ((readRows ?? []) as unknown as Array<{ post_id: string }>)) readIds.add(row.post_id);
  }

  return posts.map((post) => {
    const commentInfo = commentsByPost.get(post.id);
    return {
      ...post,
      author: byId.get(post.author_id) ?? null,
      category: post.category_id ? categoryById.get(post.category_id) ?? null : null,
      pollCounts: pollCounts.get(post.id) ?? {},
      myVote: myVotes.get(post.id) ?? null,
      unread: viewerId ? post.author_id !== viewerId && !readIds.has(post.id) : false,
      commenters: (commentInfo?.authorIds ?? [])
        .map((id) => commentersById.get(id))
        .filter(Boolean) as PublicProfile[],
      last_comment_at: commentInfo?.lastAt ?? null,
    };
  });
}

export async function getCommunityCourses(communityId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("courses")
    .select("id, title, description, thumbnail_url, status")
    .eq("community_id", communityId)
    .eq("is_deleted", false)
    .order("created_at", { ascending: true });

  if (error) return [] as CourseRow[];
  return (data ?? []) as unknown as CourseRow[];
}

export type ClassroomCourse = CourseRow & {
  access_mode: CourseAccessMode | null;
  unlock_level: number | null;
  unlock_days: number | null;
  price_egp: number | null;
  sort_index: number | null;
  lesson_count: number;
  completed_count: number;
  percent: number;
};

/** Courses for the classroom grid, in the owner's manual order, with the viewer's real lesson progress. */
export async function getClassroomCourses(communityId: string, viewerId: string | null, includeDrafts = false) {
  const supabase = await createClient();
  const columns =
    "id, title, description, thumbnail_url, status, access_mode, unlock_level, unlock_days, price_egp, sort_index";
  const build = (list: string, ordered: boolean) => {
    let query = supabase.from("courses").select(list).eq("community_id", communityId).eq("is_deleted", false);
    if (!includeDrafts) query = query.eq("status", "published");
    return ordered
      ? query.order("sort_index", { ascending: true, nullsFirst: false }).order("created_at", { ascending: true })
      : query.order("created_at", { ascending: true });
  };

  let { data, error } = await build(columns, true);
  if (error) ({ data, error } = await build("id, title, description, thumbnail_url, status", false));
  if (error || !data?.length) return [] as ClassroomCourse[];

  const courses = data as unknown as Array<
    CourseRow & {
      access_mode?: CourseAccessMode | null;
      unlock_level?: number | null;
      unlock_days?: number | null;
      price_egp?: number | null;
      sort_index?: number | null;
    }
  >;
  const courseIds = courses.map((course) => course.id);

  const { data: lessons } = await supabase
    .from("lessons")
    .select("id, course_id")
    .in("course_id", courseIds)
    .eq("is_deleted", false);

  const lessonsByCourse = new Map<string, string[]>();
  for (const lesson of (lessons ?? []) as Array<{ id: string; course_id: string }>) {
    const list = lessonsByCourse.get(lesson.course_id) ?? [];
    list.push(lesson.id);
    lessonsByCourse.set(lesson.course_id, list);
  }

  const completed = new Set<string>();
  if (viewerId) {
    const { data: progress } = await supabase
      .from("lesson_progress")
      .select("lesson_id")
      .in("course_id", courseIds)
      .eq("member_id", viewerId)
      .eq("is_completed", true);
    for (const row of (progress ?? []) as Array<{ lesson_id: string }>) completed.add(row.lesson_id);
  }

  return courses.map((course): ClassroomCourse => {
    const lessonIds = lessonsByCourse.get(course.id) ?? [];
    const done = lessonIds.filter((id) => completed.has(id)).length;
    return {
      ...course,
      access_mode: course.access_mode ?? null,
      unlock_level: course.unlock_level ?? null,
      unlock_days: course.unlock_days ?? null,
      price_egp: course.price_egp ?? null,
      sort_index: course.sort_index ?? null,
      lesson_count: lessonIds.length,
      completed_count: done,
      percent: lessonIds.length === 0 ? 0 : Math.round((done / lessonIds.length) * 100),
    };
  });
}

export async function getCommunityEvents(communityId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("events")
    .select("id, title, description, starts_at, ends_at, type, join_url, rsvp_count, cover_url")
    .eq("community_id", communityId)
    .eq("is_deleted", false)
    .order("starts_at", { ascending: true });

  if (error) return [] as EventRow[];
  return (data ?? []) as unknown as EventRow[];
}

export async function getCommunityMembers(communityId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("public_memberships")
    .select("member_id, joined_at")
    .eq("community_id", communityId)
    .eq("status", "active")
    .order("joined_at", { ascending: false })
    .limit(30);

  if (error || !data) return [] as MemberRow[];

  const rows = data as unknown as MemberRow[];
  const profiles = await getPublicProfiles(rows.map((row) => row.member_id));
  const byId = new Map(profiles.map((profile) => [profile.id, profile]));

  return rows.map((row) => ({ ...row, profile: byId.get(row.member_id) ?? null }));
}

export async function getCommunityReviews(communityId: string, viewerId: string | null) {
  const supabase = await createClient();
  const { data: reviewRows } = await supabase
    .from("community_reviews")
    .select("id, rating, body, created_at, member_id")
    .eq("community_id", communityId)
    .order("created_at", { ascending: false })
    .limit(100);

  const rows = (reviewRows ?? []) as Array<{
    id: string;
    rating: number;
    body: string | null;
    created_at: string;
    member_id: string;
  }>;

  const authorIds = Array.from(new Set(rows.map((row) => row.member_id)));
  const authors = authorIds.length ? await getPublicProfiles(authorIds) : [];
  const authorMap = new Map(authors.map((author) => [author.id, author]));

  const reviews = rows.map((row) => {
    const author = authorMap.get(row.member_id);
    return {
      id: row.id,
      rating: row.rating,
      body: row.body,
      created_at: row.created_at,
      member_id: row.member_id,
      authorName: author?.display_name || author?.full_name || author?.username || "Member",
      authorAvatar: author?.avatar_url ?? null,
    };
  });

  const mine = viewerId ? rows.find((row) => row.member_id === viewerId) : undefined;

  return {
    reviews,
    myReview: mine ? { rating: mine.rating, body: mine.body } : null,
  };
}

/**
 * Every active member ranked by points, so nobody who has not earned anything yet disappears
 * from the board. Runs through the community_leaderboard RPC because the memberships SELECT
 * policy only exposes your own row to a regular member. Top 5 in the feed card, top 10 on the
 * leaderboards page.
 */
export async function getCommunityLeaderboard(communityId: string, limit = 10) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("community_leaderboard", {
    p_community: communityId,
    p_limit: limit,
  });

  if (error || !data) return [] as Array<{ member: PublicProfile; points: number }>;

  const rows = data as Array<{
    member_id: string;
    name: string;
    username: string | null;
    avatar_url: string | null;
    points: number;
  }>;

  return rows.map((row) => ({
    member: {
      id: row.member_id,
      username: row.username,
      full_name: row.name,
      display_name: null,
      avatar_url: row.avatar_url,
      bio: null,
      role: null,
      xp_total: row.points,
    } as PublicProfile,
    points: row.points,
  }));
}
