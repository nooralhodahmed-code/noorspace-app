import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen } from "lucide-react";
import CourseCreator from "@/components/skool/CourseCreator";
import { getCommunityBySlug, getCommunityCourses, getViewer } from "@/lib/communities";

export default async function ClassroomPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { community } = await getCommunityBySlug(slug);
  if (!community) notFound();

  const [courses, { user }] = await Promise.all([getCommunityCourses(community.id), getViewer()]);
  const isOwner = user?.id === community.creator_id;

  return (
    <main className="mx-auto w-full max-w-[1085px] px-3 pb-24 pt-[39px]">
      {isOwner && (
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-[22px] font-medium text-fg">Classroom</h1>
          <CourseCreator communityId={community.id} />
        </div>
      )}

      {courses.length === 0 ? (
        <div className="flex flex-col items-center py-24 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-xl bg-surface-2 text-mut">
            <BookOpen size={26} />
          </span>
          <h2 className="mt-4 text-[20px] font-semibold text-white">No courses yet</h2>
          <p className="mt-2 max-w-sm text-[14px] leading-6 text-mut">
            Courses published in this community will show up here.
          </p>
          {isOwner && (
            <div className="mt-5">
              <CourseCreator communityId={community.id} />
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <Link key={course.id} href={`/${community.slug}/classroom/${course.id}`} className="group block">
              <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-white/[0.07] bg-gradient-to-br from-[#2f4f7d] to-[#1d3557]">
                {course.thumbnail_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={course.thumbnail_url}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                )}
              </div>
              <h3 className="mt-4 text-[24px] font-bold leading-tight text-white">{course.title}</h3>
              <p className="sk-clamp-2 mt-2 text-[15px] leading-6 text-mut">
                {course.description?.trim() || "Course"}
              </p>
              <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-surface-3">
                <div className="h-full w-0 rounded-full bg-ok" />
              </div>
              <p className="mt-1 text-[12px] text-dim">0%</p>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
