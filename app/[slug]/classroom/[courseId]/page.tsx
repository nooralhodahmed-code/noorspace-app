import { notFound } from "next/navigation";
import Link from "next/link";
import { Check, Pencil } from "lucide-react";
import CourseAccessManager from "@/components/skool/CourseAccessManager";
import CoursePageEditor from "@/components/skool/CoursePageEditor";
import CourseSidebarMenu from "@/components/skool/CourseSidebarMenu";
import PageRowMenu from "@/components/skool/PageRowMenu";
import LessonCompleteButton from "@/components/skool/LessonCompleteButton";
import { getJoinedCommunity, getPublicProfiles } from "@/lib/communities";
import { courseLockMessage, getCourseAccess } from "@/lib/courses";
import { displayName } from "@/lib/format";

type Lesson = {
  id: string;
  module_id: string | null;
  course_id: string;
  title: string;
  description: string | null;
  content: string | null;
  status: string | null;
  video_type: string | null;
  video_url: string | null;
  bunny_video_id: string | null;
  duration_seconds: number | null;
  order_index: number | null;
  is_free_preview: boolean;
};

function embedUrl(lesson: Lesson) {
  const url = lesson.video_url ?? "";
  if (!url) return null;

  if (url.includes("loom.com")) {
    const id = url.split("/").filter(Boolean).pop()?.split("?")[0];
    return id ? `https://www.loom.com/embed/${id}?hide_owner=true&hide_share=true&hide_title=true&hideEmbedTopBar=true` : null;
  }

  if (url.includes("vimeo.com")) {
    const id = url.split("/").filter(Boolean).pop()?.split("?")[0];
    return id ? `https://player.vimeo.com/video/${id}` : null;
  }

  if (url.includes("youtube.com") || url.includes("youtu.be")) {
    const id = url.includes("youtu.be") ? url.split("/").pop()?.split("?")[0] : new URL(url).searchParams.get("v");
    return id ? `https://www.youtube.com/embed/${id}` : null;
  }

  return null;
}

export default async function LessonPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; courseId: string }>;
  searchParams: Promise<{ md?: string; view?: string; edit?: string }>;
}) {
  const { slug, courseId } = await params;
  const { md, view, edit } = await searchParams;

  const { community, supabase, user } = await getJoinedCommunity(slug);
  const { data: course } = await supabase
    .from("courses")
    .select("id, title, description, community_id, thumbnail_url, status, access_mode, unlock_level, unlock_days, price_egp")
    .eq("id", courseId)
    .eq("community_id", community.id)
    .eq("is_deleted", false)
    .maybeSingle();

  if (!course) notFound();

  const isOwner = user.id === community.creator_id;
  const managing = isOwner && view !== "member";
  if (!managing && (course as { status: string | null }).status !== "published") notFound();

  const access = await getCourseAccess(supabase, courseId, user.id);
  const granted = access === "granted";

  const { data: lessons } = await supabase
    .from("lessons")
    .select("id, module_id, course_id, title, description, content, status, video_type, video_url, bunny_video_id, duration_seconds, order_index, is_free_preview")
    .eq("course_id", courseId)
    .eq("is_deleted", false)
    .order("order_index");

  const lessonList = (lessons ?? []) as Lesson[];

  /* `Trials: Can access` (`lessons.is_free_preview`) is what lets a member who has not unlocked the
     course *yet* still read that page. It only applies while the gate is about progress or time
     (`level` / `time`); a paid (`buy`) or invite-only (`private`) course keeps its full paywall. */
  const previewOpen = access === "level" || access === "time";
  const visibleLessons = managing
    ? lessonList
    : lessonList.filter(
        (lesson) =>
          (lesson.status ?? "published") !== "draft" && (granted || (previewOpen && lesson.is_free_preview))
      );
  const active = visibleLessons.find((lesson) => lesson.id === md) ?? visibleLessons[0] ?? null;

  if (!managing && !active) {
    return (
      <main className="mx-auto w-full max-w-[1109px] px-3 pb-48 pt-8">
        <h1 className="text-[23px] font-bold leading-[34.5px] text-fg">{course.title}</h1>
        <p className="mt-2 text-[16px] leading-6 text-fg">{courseLockMessage(access, course)}</p>
        <Link href={`/${community.slug}/classroom`} className="mt-6 inline-block text-[16px] font-bold text-mut hover:text-fg">
          Back to classroom
        </Link>
      </main>
    );
  }

  const memberOptions: Array<{ id: string; name: string }> = [];
  const grantedMembers: Array<{ id: string; name: string }> = [];
  if (managing && (course as { access_mode?: string | null }).access_mode === "private") {
    const [{ data: memberRows }, { data: grantRows }] = await Promise.all([
      supabase
        .from("public_memberships")
        .select("member_id")
        .eq("community_id", community.id)
        .eq("status", "active")
        .limit(200),
      supabase.from("course_access").select("member_id").eq("course_id", courseId),
    ]);
    const ids = ((memberRows ?? []) as Array<{ member_id: string }>).map((row) => row.member_id);
    const grantedIds = new Set(((grantRows ?? []) as Array<{ member_id: string }>).map((row) => row.member_id));
    const profiles = await getPublicProfiles(ids);
    const byId = new Map(profiles.map((profile) => [profile.id, profile]));
    for (const id of ids) {
      const member = { id, name: displayName(byId.get(id) ?? null) };
      memberOptions.push(member);
      if (grantedIds.has(id)) grantedMembers.push(member);
    }
  }

  const editingLesson = managing && edit ? lessonList.find((lesson) => lesson.id === edit) ?? null : null;

  const completedIds = new Set<string>();
  if (granted) {
    const { data: progress } = await supabase
      .from("lesson_progress")
      .select("lesson_id")
      .eq("course_id", courseId)
      .eq("member_id", user.id)
      .eq("is_completed", true);
    for (const row of (progress ?? []) as Array<{ lesson_id: string }>) completedIds.add(row.lesson_id);
  }

  const percent = visibleLessons.length === 0 ? 0 : Math.round((completedIds.size / visibleLessons.length) * 100);
  const iframe = active ? embedUrl(active) : null;
  const isFile = active ? /\.(mp4|webm|ogg)(\?|$)/i.test(active.video_url ?? "") : false;

  return (
    <main className="mx-auto w-full max-w-[1109px] px-3 pb-48 pt-8">
      <div className="flex flex-col gap-8 lg:flex-row lg:gap-0">
        <aside className="mt-[-6px] w-full shrink-0 lg:w-[360px] lg:pr-8">
          <div className="group relative flex h-10 items-center justify-between pl-[10px]">
            <h1 className="truncate text-[18px] font-medium leading-[27px] text-fg">{course.title}</h1>
            {managing && (
              <span className="hidden group-hover:flex">
                <CourseSidebarMenu slug={community.slug} courseId={courseId} />
              </span>
            )}
          </div>

          <div className="px-[10px]">
            <div className="relative h-6 w-[308px] max-w-full overflow-hidden rounded-full bg-line">
              <div className="absolute inset-y-0 left-0 rounded-full bg-accent" style={{ width: `${percent}%` }} />
              <span className="relative z-10 block pl-4 text-[13px] font-bold leading-6 text-fg">{percent}%</span>
            </div>
          </div>

          <nav className="mt-6">
            {active && visibleLessons.map((lesson) => (
              <LessonRow
                key={lesson.id}
                lesson={lesson}
                slug={community.slug}
                courseId={courseId}
                activeId={active.id}
                completed={completedIds.has(lesson.id)}
                managing={managing}
              />
            ))}          </nav>

          {managing && (course as { access_mode?: string | null }).access_mode === "private" && (
            <CourseAccessManager courseId={courseId} members={memberOptions} granted={grantedMembers} />
          )}
        </aside>

        <section className="min-w-0 flex-1">
          {editingLesson ? (
            <CoursePageEditor
              communityId={community.id}
              backHref={`/${community.slug}/classroom/${courseId}?md=${editingLesson.id}`}
              lesson={editingLesson}
            />
          ) : (
          <div className="rounded-[10px] border-[0.8px] border-line bg-surface p-8">
            <div className="flex h-10 items-center justify-between gap-3">
              <h2 className="min-w-0 truncate text-[23px] font-bold leading-[34.5px] text-fg">
                {active ? active.title : course.title}
              </h2>
              {active && (
                <div className="flex shrink-0 items-center gap-2">
                  {granted && (
                    <LessonCompleteButton
                      lessonId={active.id}
                      courseId={courseId}
                      memberId={user.id}
                      completed={completedIds.has(active.id)}
                    />
                  )}
                  {managing && (
                    <Link
                      href={`?md=${active.id}&edit=${active.id}`}
                      aria-label="Edit page"
                      title="Edit page"
                      className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-mut transition-colors hover:bg-raise hover:text-fg"
                    >
                      <Pencil size={20} />
                    </Link>
                  )}
                </div>
              )}
            </div>

            {active ? (
              <>
                {(iframe || isFile) && (
                  <div className="mt-4 overflow-hidden rounded-[10px] bg-black">
                    {iframe ? (
                      <div className="relative aspect-video w-full">
                        <iframe
                          src={iframe}
                          title={active.title}
                          allow="autoplay; fullscreen; picture-in-picture"
                          allowFullScreen
                          className="absolute inset-0 h-full w-full"
                        />
                      </div>
                    ) : (
                      <video src={active.video_url ?? undefined} controls className="aspect-video w-full" />
                    )}
                  </div>
                )}

                {active.content ? (
                  <div className="sk-page-content mt-4" dangerouslySetInnerHTML={{ __html: active.content }} />
                ) : active.description ? (
                  <p className="mt-6 whitespace-pre-wrap text-[16px] leading-6 text-fg">{active.description}</p>
                ) : null}
              </>
            ) : null}
          </div>
          )}
        </section>
      </div>
    </main>
  );
}

function LessonRow({
  lesson,
  slug,
  courseId,
  activeId,
  completed,
  managing,
}: {
  lesson: Lesson;
  slug: string;
  courseId: string;
  activeId: string;
  completed: boolean;
  managing: boolean;
}) {
  const isActive = lesson.id === activeId;
  return (
    <div className="group/row relative">
      <Link
        href={`/${slug}/classroom/${courseId}?md=${lesson.id}`}
        className={`flex h-12 items-center gap-2 rounded-[10px] py-3 pl-[10px] text-[16px] leading-6 transition-colors ${
          isActive ? "bg-[#fae3ac] text-[#202124]" : "text-fg hover:bg-raise"
        }`}
      >
        {completed && <Check size={14} className={isActive ? "text-[#202124]" : "text-ok"} />}
        <span className="min-w-0 flex-1 truncate pr-2">{lesson.title}</span>
      </Link>

      {managing && (
        <PageRowMenu
          active={isActive}
          slug={slug}
          courseId={courseId}
          lessonId={lesson.id}
          title={lesson.title}
          trials={lesson.is_free_preview}
        />
      )}
    </div>
  );
}









