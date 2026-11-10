import Link from "next/link";
import { Search } from "lucide-react";
import TopBar from "./TopBar";
import CommunityCard from "./CommunityCard";
import DiscoveryFilterBar from "./DiscoveryFilterBar";
import SiteFooter from "./SiteFooter";
import { getPublishedCommunities, getPublicProfile, getViewer, getViewerCommunities } from "@/lib/communities";
import { communityTags } from "@/lib/format";
import { descriptionText } from "@/lib/description-media";

type SearchParams = {
  q?: string;
  category?: string;
  sort?: string;
  price?: string;
  page?: string;
};

const PAGE_SIZE = 9;

function makeHref(params: SearchParams, overrides: Partial<SearchParams>) {
  const merged = { ...params, ...overrides };
  const search = new URLSearchParams();
  if (merged.q) search.set("q", merged.q);
  if (merged.category && merged.category !== "all") search.set("category", merged.category);
  if (merged.sort && merged.sort !== "trending") search.set("sort", merged.sort);
  if (merged.price && merged.price !== "all") search.set("price", merged.price);
  if (merged.page && Number(merged.page) > 1) search.set("page", String(merged.page));
  return `/discovery${search.toString() ? `?${search.toString()}` : ""}`;
}

export default async function DiscoveryView({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const category = params.category ?? "all";
  const sort = params.sort ?? "trending";
  const price = params.price ?? "all";
  const requestedPage = Math.max(1, Number(params.page ?? "1") || 1);

  const [{ communities, error }, { user }] = await Promise.all([getPublishedCommunities(), getViewer()]);
  const groups = user ? await getViewerCommunities(user.id) : [];
  const viewerProfile = user ? await getPublicProfile(user.id) : null;

  const categories = Array.from(
    new Set(communities.map((community) => community.category).filter(Boolean))
  ).sort() as string[];

  const needle = q.toLowerCase();
  const filtered = communities
    .filter((community) => {
      const matchesQuery =
        !needle ||
        community.name.toLowerCase().includes(needle) ||
        community.slug.toLowerCase().includes(needle) ||
        descriptionText(community.description).toLowerCase().includes(needle) ||
        communityTags(community).some((tag) => tag.toLowerCase().includes(needle));
      const matchesCategory = category === "all" || community.category === category;
      const isFree = (community.pricing_type ?? "free") === "free";
      const matchesPrice = price === "all" || (price === "free" ? isFree : !isFree);
      return matchesQuery && matchesCategory && matchesPrice;
    })
    .sort((a, b) =>
      sort === "new"
        ? new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        : (b.member_count ?? 0) - (a.member_count ?? 0)
    );

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages);
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1).filter(
    (number) => totalPages <= 7 || Math.abs(number - page) <= 2 || number === 1 || number === totalPages
  );

  return (
    <div className="flex min-h-screen flex-col bg-ink">
      {user ? (
        <TopBar
          variant="app"
          isLoggedIn
          groups={groups.map(({ slug, name, avatar_url }) => ({ slug, name, avatar_url }))}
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
      ) : (
        <TopBar variant="marketing" />
      )}

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 pb-16 pt-12 md:px-8 md:pt-16">
        <div className="mx-auto max-w-[1085px]">
          <div className="text-center">
            <h1 className="text-[36px] font-bold leading-tight tracking-tight text-white md:text-[44px]">
              Discover communities
            </h1>
            <p className="mt-2 text-[17px] text-mut">
              or{" "}
              <Link href="/signup/create" className="text-link hover:underline">
                create your own
              </Link>
            </p>
          </div>

          <form action="/discovery" method="get" className="mx-auto mt-8 flex max-w-[720px] items-center">
            <div className="relative w-full">
              <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-mut" />
              <input
                name="q"
                defaultValue={q}
                placeholder="Search for anything"
                className="h-[52px] w-full rounded-[8px] bg-[#3a3a3a] pl-11 pr-4 text-[16px] text-fg outline-none placeholder:text-mut focus:bg-[#414141]"
              />
              {category !== "all" && <input type="hidden" name="category" value={category} />}
              {sort !== "trending" && <input type="hidden" name="sort" value={sort} />}
              {price !== "all" && <input type="hidden" name="price" value={price} />}
            </div>
          </form>

          <DiscoveryFilterBar
            categories={categories}
            activeCategory={category}
            sort={sort}
            price={price}
            q={q}
          />

          {error && (
            <p className="mt-6 rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-red-300">
              Could not load communities: {error}
            </p>
          )}

          {filtered.length === 0 ? (
            <div className="mt-16 text-center">
              <p className="text-[20px] font-semibold text-white">No communities found</p>
              <p className="mt-2 text-sm text-mut">Try a different search or clear your filters.</p>
              <Link href="/discovery" className="sk-btn mt-5">
                Show all
              </Link>
            </div>
          ) : (
            <>
              <div className="mt-6 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
                {paged.map((community, index) => (
                  <CommunityCard key={community.id} community={community} priority={index < 3} />
                ))}
              </div>

              <p className="mt-8 text-center text-[13px] text-dim">
                {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}{" "}
                {filtered.length === 1 ? "community" : "communities"}
              </p>

              {totalPages > 1 && (
                <nav className="mt-4 flex items-center justify-center gap-1.5">
                  {page > 1 ? (
                    <Link href={makeHref(params, { page: String(page - 1) })} className="sk-btn h-9 px-3 text-[12px]">
                      Previous
                    </Link>
                  ) : (
                    <span className="sk-btn h-9 cursor-not-allowed px-3 text-[12px] opacity-40">Previous</span>
                  )}

                  {pageNumbers.map((number, index) => {
                    const previous = pageNumbers[index - 1];
                    const showGap = previous && number - previous > 1;
                    return (
                      <span key={number} className="flex items-center gap-1.5">
                        {showGap && <span className="px-1 text-dim">…</span>}
                        <Link
                          href={makeHref(params, { page: String(number) })}
                          className={`flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-[13px] font-semibold ${
                            number === page ? "bg-white text-ink" : "text-mut hover:bg-white/10 hover:text-white"
                          }`}
                        >
                          {number}
                        </Link>
                      </span>
                    );
                  })}

                  {page < totalPages ? (
                    <Link href={makeHref(params, { page: String(page + 1) })} className="sk-btn h-9 px-3 text-[12px]">
                      Next
                    </Link>
                  ) : (
                    <span className="sk-btn h-9 cursor-not-allowed px-3 text-[12px] opacity-40">Next</span>
                  )}
                </nav>
              )}
            </>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
