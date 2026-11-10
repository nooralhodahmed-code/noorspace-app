import Link from "next/link";
import CourseCardMenu from "@/components/skool/CourseCardMenu";
import CourseCreator from "@/components/skool/CourseCreator";
import { getClassroomCourses, getJoinedCommunity } from "@/lib/communities";

const PAGE_SIZE = 12;

/* Skool's pager arrows are a tall, narrow chevron in a 25x40 box rendered at 12x12. */
function PagerArrow({ direction }: { direction: "left" | "right" }) {
  return (
    <svg viewBox="0 0 25 40" width={12} height={12} fill="none" aria-hidden="true" className="shrink-0">
      <path
        d={direction === "left" ? "M23 2 L3 20 L23 38" : "M2 2 L22 20 L2 38"}
        stroke="currentColor"
        strokeWidth={5.3}
      />
    </svg>
  );
}

export default async function ClassroomPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ view?: string; page?: string }>;
}) {
  const { slug } = await params;
  const { view, page } = await searchParams;
  const { community, user } = await getJoinedCommunity(slug);
  const previewing = view === "member";
  const isOwner = user.id === community.creator_id && !previewing;
  const ordered = await getClassroomCourses(community.id, user.id, isOwner);

  const totalPages = Math.max(1, Math.ceil(ordered.length / PAGE_SIZE));
  const current = Math.min(Math.max(Number.parseInt(page ?? "1", 10) || 1, 1), totalPages);
  const courses = ordered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const firstOnPage = ordered.length === 0 ? 0 : (current - 1) * PAGE_SIZE + 1;
  const lastOnPage = (current - 1) * PAGE_SIZE + courses.length;

  const pageHref = (target: number) =>
    `/${community.slug}/classroom?${previewing ? "view=member&" : ""}page=${target}`;
  const pageButton = "flex h-12 items-center gap-2 rounded-[33px] px-[14px] text-[13px] font-bold";

  return (
    <main className="mx-auto w-full max-w-[1109px] px-3 pb-24 pt-8">
      <div className="flex flex-wrap items-start gap-x-4 gap-y-8">
        {courses.map((course) => {
          const index = ordered.findIndex((row) => row.id === course.id);
          const before = index > 0 ? ordered[index - 1] : null;
          const after = index >= 0 && index < ordered.length - 1 ? ordered[index + 1] : null;

          return (
            <div key={course.id} className="relative h-[355px] w-[350px] shrink-0">
              <Link
                href={`/${community.slug}/classroom/${course.id}`}
                className="flex h-full w-full flex-col overflow-hidden rounded-[10px] border-[0.8px] border-line bg-surface transition-shadow hover:shadow-[0_1px_2px_rgba(60,64,67,0.32),0_2px_6px_rgba(60,64,67,0.15),0_1px_8px_rgba(0,0,0,0.1)]"
              >
                <div className="h-[187px] w-full shrink-0 overflow-hidden bg-raise">
                  {course.thumbnail_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={course.thumbnail_url} alt="" loading="lazy" className="h-full w-full object-cover" />
                  )}
                </div>

                <div className="shrink-0 px-[13px] pb-6 pt-4">
                  <h3 className="truncate text-[20px] font-bold leading-[30px] text-fg">{course.title}</h3>
                  {course.description && (
                    <p className="sk-clamp-2 mt-2 text-[16px] leading-6 text-fg">{course.description}</p>
                  )}

                  <div className="relative mt-4 h-6 overflow-hidden rounded-full bg-line">
                    <div
                      className="absolute inset-y-0 left-0 rounded-full bg-accent"
                      style={{ width: `${course.percent}%` }}
                    />
                    <span className="relative z-10 block pl-4 text-[13px] font-bold leading-6 text-fg">
                      {course.percent}%
                    </span>
                  </div>
                </div>
              </Link>

              {isOwner && (
                <CourseCardMenu
                  course={course}
                  slug={community.slug}
                  communityId={community.id}
                  prev={before && before.sort_index != null ? { id: before.id, sort_index: before.sort_index } : null}
                  next={after && after.sort_index != null ? { id: after.id, sort_index: after.sort_index } : null}
                />
              )}
            </div>
          );
        })}

        {isOwner && <CourseCreator communityId={community.id} />}
      </div>

      {ordered.length > 0 && (
        <div className="py-8">
          <div className="flex h-12 items-center justify-between">
            <div className="flex items-center gap-1">
              {current > 1 ? (
                <Link href={pageHref(current - 1)} className={`${pageButton} cursor-pointer text-fg hover:bg-raise`}>
                  <PagerArrow direction="left" />
                  Previous
                </Link>
              ) : (
                <span className={`${pageButton} cursor-default text-mut`}>
                  <PagerArrow direction="left" />
                  Previous
                </span>
              )}

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((target) => (
                <Link
                  key={target}
                  href={pageHref(target)}
                  aria-current={target === current ? "page" : undefined}
                  className={`flex h-12 w-12 cursor-pointer items-center justify-center rounded-full text-[13px] font-bold ${
                    target === current ? "bg-[#fae3ac] text-[#202124]" : "text-fg hover:bg-raise"
                  }`}
                >
                  {target}
                </Link>
              ))}

              {current < totalPages ? (
                <Link href={pageHref(current + 1)} className={`${pageButton} cursor-pointer text-fg hover:bg-raise`}>
                  Next
                  <PagerArrow direction="right" />
                </Link>
              ) : (
                <span className={`${pageButton} cursor-default text-mut`}>
                  Next
                  <PagerArrow direction="right" />
                </span>
              )}
            </div>

            <div className="text-[13px] font-normal text-mut">
              {firstOnPage}-{lastOnPage} of {ordered.length}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}


