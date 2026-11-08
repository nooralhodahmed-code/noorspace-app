import { notFound } from "next/navigation";
import Link from "next/link";
import { Search as SearchIcon } from "lucide-react";
import { createClient } from "@/utils/supabase/server";
import {
  getCommunityBySlug,
  getCommunityCourses,
  getCommunityMembers,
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
  const { community } = await getCommunityBySlug(slug);
  if (!community) notFound();

  const query = q.trim();
  const supabase = await createClient();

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
    <main className="mx-auto w-full max-w-[1085px] px-3 pb-24 pt-[39px]">
      <form action={`/${community.slug}/-/search`} method="get" className="flex items-center">
        <div className="relative w-full max-w-[640px]">
          <SearchIcon size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
          <input
            name="q"
            defaultValue={query}
            placeholder="Search"
            className="h-11 w-full rounded-lg bg-surface-2 pl-10 pr-3 text-[15px] text-white outline-none placeholder:text-white/35 focus:bg-surface-3"
          />
          <input type="hidden" name="type" value={type} />
        </div>
      </form>

      <div className="mt-4 flex gap-6 border-b border-white/[0.07]">
        {tabs.map((tab) => (
          <Link
            key={tab.key}
            href={`/${community.slug}/-/search?type=${tab.key}${query ? `&q=${encodeURIComponent(query)}` : ""}`}
            className="-mb-px border-b-2 py-3 text-[15px] font-semibold"
            style={{
              borderColor: type === tab.key ? "#fff" : "transparent",
              color: type === tab.key ? "#fff" : "rgba(255,255,255,0.45)",
            }}
          >
            {tab.label} <span className="ml-1 text-[13px] text-dim">{tab.count}</span>
          </Link>
        ))}
      </div>

      {!query ? (
        <p className="py-16 text-center text-[15px] text-mut">Search posts, courses, and members.</p>
      ) : (
        <div className="mt-4 space-y-3">
          {type === "community" &&
            (posts.length === 0 ? (
              <p className="py-10 text-center text-[14px] text-mut">No posts found for “{query}”.</p>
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
                      <span>•</span>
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
              <p className="py-10 text-center text-[14px] text-mut">No courses found for “{query}”.</p>
            ) : (
              matchingCourses.map((course) => (
                <Link
                  key={course.id}
                  href={`/${community.slug}/classroom/${course.id}`}
                  className="flex items-center gap-4 rounded-xl border border-white/[0.07] bg-surface-2 p-4 hover:border-white/20"
                >
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-surface-3 text-lg">🎓</span>
                  <div className="min-w-0">
                    <p className="text-[16px] font-semibold text-white">{course.title}</p>
                    <p className="sk-clamp-1 text-[13px] text-mut">{course.description ?? "Course"}</p>
                  </div>
                </Link>
              ))
            ))}

          {type === "members" &&
            (matchingMembers.length === 0 ? (
              <p className="py-10 text-center text-[14px] text-mut">No members found for “{query}”.</p>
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
      )}
    </main>
  );
}
