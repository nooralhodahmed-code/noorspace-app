import Link from "next/link";
import {
  getCommunityCourses,
  getCommunityMembers,
  getJoinedCommunity,
  getPublicProfiles,
} from "@/lib/communities";
import { displayName, initialsFrom, relativeTime } from "@/lib/format";

type SearchParams = { q?: string; type?: string };

export default async function SearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { slug } = await params;
  const { q = "", type = "community" } = await searchParams;
  const { community, supabase } = await getJoinedCommunity(slug);

  const query = q.trim();

  const [courses, members] = await Promise.all([
    getCommunityCourses(community.id),
    getCommunityMembers(community.id),
  ]);

  let posts: Array<{ id: string; title: string | null; content: string; created_at: string; author_id: string }> = [];
  if (query) {
    const { data } = await supabase
      .from("posts")
      .select("id, title, content, created_at, author_id")
      .eq("community_id", community.id)
      .eq("is_deleted", false)
      .ilike("content", `%${query}%`)
      .limit(20);
    posts = (data ?? []) as typeof posts;
  }

  const profiles = await getPublicProfiles(Array.from(new Set(posts.map((post) => post.author_id))));
  const profilesById = new Map(profiles.map((profile) => [profile.id, profile]));

  const matchingCourses = query
    ? courses.filter(
        (course) =>
          course.title.toLowerCase().includes(query.toLowerCase()) ||
          (course.description ?? "").toLowerCase().includes(query.toLowerCase())
      )
    : courses;

  const matchingMembers = query
    ? members.filter(
        (row) =>
          displayName(row.profile).toLowerCase().includes(query.toLowerCase()) ||
          (row.profile?.username ?? "").toLowerCase().includes(query.toLowerCase())
      )
    : members;

  const tabs = [
    { key: "community", label: "Community", count: posts.length },
    { key: "classroom", label: "Classroom", count: matchingCourses.length },
    { key: "members", label: "Members", count: matchingMembers.length },
  ];

  return (
    <main className="mx-auto w-full max-w-[1109px] px-3 pb-24 pt-8">
      <form action={`/${community.slug}/-/search`} method="get" className="max-w-[640px]">
        <input
          name="q"
          defaultValue={query}
          placeholder="Search"
          aria-label="Search"
          className="h-11 w-full rounded-[10px] border-[0.8px] border-line bg-surface px-4 text-[16px] text-fg outline-none placeholder:text-mut focus:border-mut"
        />
        <input type="hidden" name="type" value={type} />
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {tabs.map((tab) => {
          const active = tab.key === type;
          return (
            <Link
              key={tab.key}
              href={`/${community.slug}/-/search?type=${tab.key}${query ? `&q=${encodeURIComponent(query)}` : ""}`}
              className={`flex h-9 items-center gap-1 rounded-[25px] border-[0.8px] px-4 text-[14px] transition-colors ${
                active
                  ? "border-accent bg-accent text-[#202124]"
                  : "border-line text-mut hover:border-mut hover:text-fg"
              }`}
            >
              {tab.label}
              <span className={active ? "text-[#202124]/70" : "text-mut"}>{tab.count}</span>
            </Link>
          );
        })}
      </div>

      {!query ? (
        <p className="py-16 text-center text-[15px] text-mut">Search posts, courses, and members.</p>
      ) : (
        <>
          <p className="mt-6 text-[14px] text-mut">
            {tabs.find((tab) => tab.key === type)?.count ?? 0} results for &ldquo;{query}&rdquo; in{" "}
            {tabs.find((tab) => tab.key === type)?.label}
          </p>
          <div className="mt-4 space-y-3">
          {type === "community" &&
            (posts.length === 0 ? (
              <p className="py-10 text-center text-[14px] text-mut">No posts found for &ldquo;{query}&rdquo;.</p>
            ) : (
              posts.map((post) => {
                const author = profilesById.get(post.author_id);
                return (
                  <Link
                    key={post.id}
                    href={`/${community.slug}/${post.id}`}
                    className="block rounded-xl border border-white/[0.07] bg-surface-2 p-5 hover:border-white/20"
                  >
                    <div className="flex items-center gap-2 text-[13px] text-dim">
                      <span className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-full bg-surface-3 text-[10px] font-bold text-white">
                        {author?.avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={author.avatar_url} alt="" className="h-full w-full object-cover" />
                        ) : (
                          initialsFrom(displayName(author))
                        )}
                      </span>
                      <span className="font-semibold text-white/75">{displayName(author)}</span>
                      <span>Ã¢â‚¬Â¢</span>
                      <span>{relativeTime(post.created_at)}</span>
                    </div>
                    {post.title && <h3 className="mt-2 text-[18px] font-bold text-white">{post.title}</h3>}
                    <p className="sk-clamp-2 mt-1 text-[15px] leading-6 text-mut">{post.content}</p>
                  </Link>
                );
              })
            ))}

          {type === "classroom" &&
            (matchingCourses.length === 0 ? (
              <p className="py-10 text-center text-[14px] text-mut">No courses found for &ldquo;{query}&rdquo;.</p>
            ) : (
              matchingCourses.map((course) => (
                <Link
                  key={course.id}
                  href={`/${community.slug}/classroom/${course.id}`}
                  className="flex items-center gap-4 rounded-xl border border-white/[0.07] bg-surface-2 p-4 hover:border-white/20"
                >
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-surface-3 text-lg">Ã°Å¸Å½â€œ</span>
                  <div className="min-w-0">
                    <p className="text-[16px] font-semibold text-white">{course.title}</p>
                    <p className="sk-clamp-1 text-[13px] text-mut">{course.description ?? "Course"}</p>
                  </div>
                </Link>
              ))
            ))}

          {type === "members" &&
            (matchingMembers.length === 0 ? (
              <p className="py-10 text-center text-[14px] text-mut">No members found for &ldquo;{query}&rdquo;.</p>
            ) : (
              matchingMembers.map((row) => (
                <div
                  key={row.member_id}
                  className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-surface-2 p-4"
                >
                  <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-surface-3 text-xs font-bold text-white">
                    {row.profile?.avatar_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={row.profile.avatar_url} alt="" className="h-full w-full object-cover" />
                    ) : (
                      initialsFrom(displayName(row.profile))
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold text-white">{displayName(row.profile)}</p>
                    <p className="text-[12px] text-dim">@{row.profile?.username ?? "member"}</p>
                  </div>
                </div>
              ))
            ))}
        </div>
        </>
      )}
    </main>
  );
}

