import { notFound } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, ChevronLeft } from "lucide-react";
import LessonCompleteButton from "@/components/skool/LessonCompleteButton";
import CourseManager from "@/components/skool/CourseManager";
import { createClient } from "@/utils/supabase/server";
import { getCommunityBySlug, getViewer } from "@/lib/communities";

type Lesson = {
  id: string;
  module_id: string | null;
  course_id: string;
  title: string;
  description: string | null;
  video_type: string | null;
  video_url: string | null;
  bunny_video_id: string | null;
  duration_seconds: number | null;
  order_index: number | null;
  is_free_preview: boolean;
};

type Module = { id: string; title: string; order_index: number | null };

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
  searchParams: Promise<{ md?: string }>;
}) {
  const { slug, courseId } = await params;
  const { md } = await searchParams;

  const { community } = await getCommunityBySlug(slug);
  if (!community) notFound();

  const supabase = await createClient();
  const { data: course } = await supabase
    .from("courses")
    .select("id, title, description, community_id")
    .eq("id", courseId)
    .eq("community_id", community.id)
    .eq("is_deleted", false)
    .maybeSingle();

  if (!course) notFound();

  const [{ data: modules }, { data: lessons }, { user }] = await Promise.all([
    supabase.from("modules").select("id, title, order_index").eq("course_id", courseId).eq("is_deleted", false).order("order_index"),
    supabase
      .from("lessons")
      .select("id, module_id, course_id, title, description, video_type, video_url, bunny_video_id, duration_seconds, order_index, is_free_preview")
      .eq("course_id", courseId)
      .eq("is_deleted", false)
      .order("order_index"),
    getViewer(),
  ]);

  const moduleList = (modules ?? []) as Module[];
  const lessonList = (lessons ?? []) as Lesson[];
  if (lessonList.length === 0) notFound();

  const active = lessonList.find((lesson) => lesson.id === md) ?? lessonList[0];

  let completedIds = new Set<string>();
  if (user) {
    const { data: progress } = await supabase
      .from("lesson_progress")
      .select("lesson_id, is_completed")
      .eq("course_id", courseId)
      .eq("member_id", user.id)
      .eq("is_completed", true);
    completedIds = new Set(((progress ?? []) as Array<{ lesson_id: string }>).map((row) => row.lesson_id));
  }

  const percent = Math.round((completedIds.size / lessonList.length) * 100);
  const isComplete = completedIds.has(active.id);
  const iframe = embedUrl(active);
  const isFile = /\.(mp4|webm|ogg)(\?|$)/i.test(active.video_url ?? "");

  return (
    <main className="mx-auto w-full max-w-[1400px] px-4 pb-20 pt-4 md:px-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="rounded-xl border border-white/[0.07] bg-surface-2 p-5">
          <Link
            href={`/${community.slug}/classroom`}
            className="mb-3 inline-flex items-center gap-1 text-[12px] text-dim hover:text-white"
          >
            <ChevronLeft size={13} /> Classroom
          </Link>
          <h1 className="text-[24px] font-bold leading-tight text-white">{course.title}</h1>

          <div className="mt-3 flex items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-ok" style={{ width: `${percent}%` }} />
            </div>
            <span className="text-[11px] text-dim">{percent}%</span>
          </div>

          <div className="mt-5 max-h-[380px] space-y-1 overflow-y-auto">
            {moduleList.length === 0
              ? lessonList.map((lesson) => (
                  <LessonLink
                    key={lesson.id}
                    lesson={lesson}
                    slug={community.slug}
                    courseId={courseId}
                    activeId={active.id}
                    completed={completedIds.has(lesson.id)}
                  />
                ))
              : moduleList.map((module) => {
                  const moduleLessons = lessonList.filter((lesson) => lesson.module_id === module.id);
                  if (moduleLessons.length === 0) return null;
                  return (
                    <div key={module.id} className="pb-2">
                      <p className="px-2 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wider text-dim">
                        {module.title}
                      </p>
                      {moduleLessons.map((lesson) => (
                        <LessonLink
                          key={lesson.id}
                          lesson={lesson}
                          slug={community.slug}
                          courseId={courseId}
                          activeId={active.id}
                          completed={completedIds.has(lesson.id)}
                        />
                      ))}
                    </div>
                  );
                })}
          </div>

          {user?.id === community.creator_id && (
            <CourseManager
              courseId={courseId}
              courseTitle={course.title}
              communitySlug={community.slug}
              modules={moduleList}
              lessons={lessonList.map((lesson) => ({
                id: lesson.id,
                module_id: lesson.module_id,
                title: lesson.title,
                description: lesson.description,
                video_url: lesson.video_url,
                order_index: lesson.order_index,
              }))}
            />
          )}
        </aside>

        <section className="min-w-0 rounded-xl border border-white/[0.07] bg-surface-2 p-5 md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[30px] font-bold leading-tight text-white">{active.title}</h2>
              {active.description && <p className="mt-2 text-[14px] leading-6 text-mut">{active.description}</p>}
            </div>
            {user && (
              <LessonCompleteButton
                lessonId={active.id}
                courseId={courseId}
                memberId={user.id}
                completed={isComplete}
              />
            )}
          </div>

          <div className="mt-5 overflow-hidden rounded-lg bg-black">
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
            ) : isFile ? (
              <video src={active.video_url ?? undefined} controls className="aspect-video w-full" />
            ) : (
              <div className="flex aspect-video w-full items-center justify-center text-[14px] text-white/40">
                No video for this lesson yet.
              </div>
            )}
          </div>

          {active.video_url && (
            <p className="mt-3 truncate text-[11px] text-dim">Source: {active.video_url}</p>
          )}
        </section>
      </div>
    </main>
  );
}

function LessonLink({
  lesson,
  slug,
  courseId,
  activeId,
  completed,
}: {
  lesson: Lesson;
  slug: string;
  courseId: string;
  activeId: string;
  completed: boolean;
}) {
  const isActive = lesson.id === activeId;
  return (
    <Link
      href={`/${slug}/classroom/${courseId}?md=${lesson.id}`}
      className={`flex items-center gap-2 rounded-lg px-3 py-2 text-[14px] font-medium transition-colors ${
        isActive ? "bg-accent text-ink" : "text-white/75 hover:bg-white/5 hover:text-white"
      }`}
    >
      {completed ? (
        <CheckCircle2 size={15} className={isActive ? "text-ink" : "text-ok"} />
      ) : (
        <span className={`h-2 w-2 shrink-0 rounded-full ${isActive ? "bg-ink/60" : "bg-white/25"}`} />
      )}
      <span className="truncate">{lesson.title}</span>
    </Link>
  );
}
