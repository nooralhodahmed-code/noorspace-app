import Link from "next/link";
import { getJoinedCommunity } from "@/lib/communities";
import { displayName, formatMembers, initialsFrom, levelForPoints } from "@/lib/format";

const SCOPES = ["community", "classroom", "members"] as const;
type Scope = (typeof SCOPES)[number];

type PostHit = { id: string; title: string | null; content: string | null; created_at: string; author_id: string };
type CourseHit = { id: string; title: string; description: string | null };
type MemberHit = {
  id: string;
  full_name: string | null;
  display_name: string | null;
  username: string | null;
  avatar_url: string | null;
  xp_total: number | null;
  bio: string | null;
  role: string | null;
};

/* Skool's search page (measured from skool.com/<group>/-/search?q=): the only input is the header
   one, so this page opens with three scope buttons carrying the *totals* of each scope, then a
   single `<n> results for "q" in <Scope>` line and the hits. */
export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string; t?: string }>;
}) {
  const { slug } = await params;
  const { q, t } = await searchParams;
  const { community, supabase } = await getJoinedCommunity(slug);

  const term = (q ?? "").trim();
  const scope: Scope = SCOPES.includes(t as Scope) ? (t as Scope) : "community";
  /* PostgREST's `or()` reads commas and parentheses as syntax, so the pattern is stripped of them. */
  const like = `%${term.replace(/[%,()*]/g, " ").trim()}%`;

  const [{ count: postTotal }, { count: courseTotal }, { count: memberTotal }] = await Promise.all([
    supabase.from("posts").select("id", { count: "exact", head: true }).eq("community_id", community.id).eq("is_deleted", false),
    supabase.from("courses").select("id", { count: "exact", head: true }).eq("community_id", community.id).eq("is_deleted", false),
    supabase
      .from("memberships")
      .select("member_id", { count: "exact", head: true })
      .eq("community_id", community.id)
      .eq("status", "active"),
  ]);

  let posts: Array<PostHit & { author: MemberHit | null }> = [];
  let courses: CourseHit[] = [];
  let members: MemberHit[] = [];

  if (term) {
    if (scope === "community") {
      const { data } = await supabase
        .from("posts")
        .select("id, title, content, created_at, author_id")
        .eq("community_id", community.id)
        .eq("is_deleted", false)
        .or(`title.ilike.${like},content.ilike.${like}`)
        .order("created_at", { ascending: false })
        .limit(25);
      const rows = (data ?? []) as unknown as PostHit[];
      const authorIds = Array.from(new Set(rows.map((row) => row.author_id)));
      const { data: authors } = authorIds.length
        ? await supabase
            .from("public_profiles")
            .select("id, full_name, display_name, username, avatar_url, xp_total, bio, role")
            .in("id", authorIds)
        : { data: [] as unknown[] };
      const byId = new Map(((authors ?? []) as unknown as MemberHit[]).map((author) => [author.id, author]));
      posts = rows.map((row) => ({ ...row, author: byId.get(row.author_id) ?? null }));
    } else if (scope === "classroom") {
      const { data } = await supabase
        .from("courses")
        .select("id, title, description")
        .eq("community_id", community.id)
        .eq("is_deleted", false)
        .or(`title.ilike.${like},description.ilike.${like}`)
        .order("created_at", { ascending: true })
        .limit(25);
      courses = (data ?? []) as unknown as CourseHit[];
    } else {
      const { data: membershipRows } = await supabase
        .from("memberships")
        .select("member_id")
        .eq("community_id", community.id)
        .eq("status", "active")
        .limit(1000);
      const ids = ((membershipRows ?? []) as Array<{ member_id: string }>).map((row) => row.member_id);
      const { data } = ids.length
        ? await supabase
            .from("public_profiles")
            .select("id, full_name, display_name, username, avatar_url, xp_total, bio, role")
            .in("id", ids)
            .or(`full_name.ilike.${like},display_name.ilike.${like},username.ilike.${like}`)
            .limit(25)
        : { data: [] as unknown[] };
      members = (data ?? []) as unknown as MemberHit[];
    }
  }

  const totals: Record<Scope, number> = {
    community: postTotal ?? 0,
    classroom: courseTotal ?? 0,
    members: memberTotal ?? 0,
  };
  const labels: Record<Scope, string> = { community: "Community", classroom: "Classroom", members: "Members" };
  const hitCount = scope === "community" ? posts.length : scope === "classroom" ? courses.length : members.length;
  const href = (next: Scope) =>
    `/${slug}/-/search?${new URLSearchParams({ ...(term ? { q: term } : {}), t: next }).toString()}`;

  return (
    <main className="mx-auto w-full max-w-[1109px] px-3 pb-24 pt-8">
      <div className="flex items-center gap-6">
        {SCOPES.map((item) => (
          <Link
            key={item}
            href={href(item)}
            aria-current={scope === item ? "page" : undefined}
            className={`h-10 rounded-[4px] px-2 text-[16px] font-medium leading-10 ${
              scope === item ? "text-fg" : "text-mut hover:text-fg"
            }`}
          >
            {labels[item]} <span className="text-mut">{formatMembers(totals[item])}</span>
          </Link>
        ))}
      </div>

      <p className="mt-4 text-[16px] leading-6 text-mut">
        {term ? (
          <>
            {hitCount} result{hitCount === 1 ? "" : "s"} for &ldquo;{term}&rdquo; in {labels[scope]}
          </>
        ) : (
          <>Search posts, classroom and members in {community.name}.</>
        )}
      </p>

      <div className="mt-4 border-t-[0.8px] border-line">
        {scope === "community" &&
          posts.map((post) => (
            <Link
              key={post.id}
              href={`/${slug}/${post.id}`}
              className="flex items-center gap-3 border-b-[0.8px] border-line py-4 hover:bg-raise/40"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#df1a1a] avatar-shell text-[14px] font-bold text-[#ffffff]">
                {post.author?.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={post.author.avatar_url} alt="" className="h-full w-full object-cover" />
                ) : (
                  initialsFrom(displayName(post.author))
                )}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[16px] font-bold leading-6 text-fg">
                  {post.title?.trim() || stripHtml(post.content).slice(0, 80) || "Post"}
                </span>
                <span className="block truncate text-[13px] leading-5 text-mut">
                  {displayName(post.author)} ·{" "}
                  {new Date(post.created_at).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
              </span>
            </Link>
          ))}

        {scope === "classroom" &&
          courses.map((course) => (
            <Link
              key={course.id}
              href={`/${slug}/classroom/${course.id}`}
              className="flex items-center gap-3 border-b-[0.8px] border-line py-4 hover:bg-raise/40"
            >
              <span className="min-w-0">
                <span className="block truncate text-[16px] font-bold leading-6 text-fg">{course.title}</span>
                <span className="block truncate text-[13px] leading-5 text-mut">
                  {stripHtml(course.description).slice(0, 120) || "Course"}
                </span>
              </span>
            </Link>
          ))}

        {scope === "members" &&
          members.map((member) => {
            const level = levelForPoints(member.xp_total ?? 0);
            return (
              <Link
                key={member.id}
                href={member.username ? `/@${encodeURIComponent(member.username)}` : `/${slug}/-/members`}
                className="flex h-[63px] items-center gap-3 border-b-[0.8px] border-line py-2 hover:bg-raise/40"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#df1a1a] avatar-shell text-[15px] font-bold text-[#ffffff]">
                  {member.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={member.avatar_url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    initialsFrom(displayName(member))
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[16px] font-bold leading-6 text-fg">{displayName(member)}</span>
                  <span className="block truncate text-[13px] leading-5 text-mut">
                    @{member.username ?? "member"} · Level {level.level}
                  </span>
                </span>
              </Link>
            );
          })}
      </div>
    </main>
  );
}

function stripHtml(value?: string | null) {
  return (value ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
