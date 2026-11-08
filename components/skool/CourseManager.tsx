"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

type ModuleRow = { id: string; title: string; order_index: number | null };
type LessonRow = {
  id: string;
  module_id: string | null;
  title: string;
  description: string | null;
  video_url: string | null;
  order_index: number | null;
};

type Editing =
  | null
  | { kind: "module" }
  | { kind: "lesson"; moduleId: string; lesson?: LessonRow };

export default function CourseManager({
  courseId,
  courseTitle,
  communitySlug,
  modules,
  lessons,
}: {
  courseId: string;
  courseTitle: string;
  communitySlug: string;
  modules: ModuleRow[];
  lessons: LessonRow[];
}) {
  const router = useRouter();
  const [editing, setEditing] = useState<Editing>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const openModule = () => {
    setEditing({ kind: "module" });
    setTitle("");
    setDescription("");
    setVideoUrl("");
    setError("");
  };

  const openLesson = (moduleId: string, lesson?: LessonRow) => {
    setEditing({ kind: "lesson", moduleId, lesson });
    setTitle(lesson?.title ?? "");
    setDescription(lesson?.description ?? "");
    setVideoUrl(lesson?.video_url ?? "");
    setError("");
  };

  const save = async () => {
    if (!editing || !title.trim()) return;
    setSaving(true);
    setError("");
    const supabase = createClient();

    if (editing.kind === "module") {
      const nextOrder = modules.length + 1;
      const { error: insertError } = await supabase.from("modules").insert({
        course_id: courseId,
        title: title.trim(),
        order_index: nextOrder,
      });
      if (insertError) setError(insertError.message);
    } else if (editing.lesson) {
      const { error: updateError } = await supabase
        .from("lessons")
        .update({
          title: title.trim(),
          description: description.trim() || null,
          video_url: videoUrl.trim() || null,
        })
        .eq("id", editing.lesson.id);
      if (updateError) setError(updateError.message);
    } else {
      const siblings = lessons.filter((lesson) => lesson.module_id === editing.moduleId);
      const { error: insertError } = await supabase.from("lessons").insert({
        course_id: courseId,
        module_id: editing.moduleId,
        title: title.trim(),
        description: description.trim() || null,
        video_url: videoUrl.trim() || null,
        order_index: siblings.length + 1,
      });
      if (insertError) setError(insertError.message);
    }

    setSaving(false);
    if (!error) {
      setEditing(null);
      router.refresh();
    }
  };

  const removeLesson = async (lesson: LessonRow) => {
    if (!window.confirm(`Delete lesson “${lesson.title}”?`)) return;
    const supabase = createClient();
    await supabase.from("lessons").update({ is_deleted: true }).eq("id", lesson.id);
    router.refresh();
  };

  const removeModule = async (module: ModuleRow, moduleLessons: LessonRow[]) => {
    if (!window.confirm(`Delete module “${module.title}” and its ${moduleLessons.length} lesson(s)?`)) return;
    const supabase = createClient();
    for (const lesson of moduleLessons) {
      await supabase.from("lessons").update({ is_deleted: true }).eq("id", lesson.id);
    }
    await supabase.from("modules").update({ is_deleted: true }).eq("id", module.id);
    router.refresh();
  };

  const move = async (lesson: LessonRow, direction: -1 | 1, siblings: LessonRow[]) => {
    const index = siblings.findIndex((row) => row.id === lesson.id);
    const target = siblings[index + direction];
    if (!target) return;
    const supabase = createClient();
    await supabase.from("lessons").update({ order_index: target.order_index ?? index + 1 }).eq("id", lesson.id);
    await supabase.from("lessons").update({ order_index: lesson.order_index ?? index + 2 }).eq("id", target.id);
    router.refresh();
  };

  const removeCourse = async () => {
    if (!window.confirm(`Delete the course “${courseTitle}”?`)) return;
    const supabase = createClient();
    await supabase.from("courses").update({ is_deleted: true }).eq("id", courseId);
    router.push(`/${communitySlug}/classroom`);
    router.refresh();
  };

  return (
    <div className="mt-6 rounded-xl border border-white/[0.07] bg-surface-2 p-4">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-medium text-fg">Manage course</p>
        <button type="button" onClick={() => void removeCourse()} aria-label="Delete course" className="text-dim hover:text-danger">
          <Trash2 size={15} />
        </button>
      </div>

      <button type="button" onClick={openModule} className="sk-btn mt-3 h-9 w-full text-[12px]">
        <Plus size={14} />
        Add module
      </button>

      <div className="mt-3 space-y-3">
        {modules.map((module) => {
          const moduleLessons = lessons.filter((lesson) => lesson.module_id === module.id);
          return (
            <div key={module.id} className="rounded-lg border border-white/[0.07] p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-[12px] font-medium uppercase tracking-wide text-dim">{module.title}</p>
                <button
                  type="button"
                  onClick={() => void removeModule(module, moduleLessons)}
                  aria-label={`Delete ${module.title}`}
                  className="text-dim hover:text-danger"
                >
                  <Trash2 size={13} />
                </button>
              </div>

              <div className="mt-2 space-y-1">
                {moduleLessons.map((lesson, index) => (
                  <div key={lesson.id} className="flex items-center gap-1 rounded-md px-1 py-1 hover:bg-white/[0.04]">
                    <span className="min-w-0 flex-1 truncate text-[12px] text-fg">{lesson.title}</span>
                    <button type="button" onClick={() => void move(lesson, -1, moduleLessons)} disabled={index === 0} aria-label="Move up" className="text-dim hover:text-fg disabled:opacity-30">
                      <ArrowUp size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={() => void move(lesson, 1, moduleLessons)}
                      disabled={index === moduleLessons.length - 1}
                      aria-label="Move down"
                      className="text-dim hover:text-fg disabled:opacity-30"
                    >
                      <ArrowDown size={12} />
                    </button>
                    <button type="button" onClick={() => openLesson(module.id, lesson)} aria-label="Edit lesson" className="text-dim hover:text-fg">
                      <Pencil size={12} />
                    </button>
                    <button type="button" onClick={() => void removeLesson(lesson)} aria-label="Delete lesson" className="text-dim hover:text-danger">
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => openLesson(module.id)}
                className="mt-2 flex items-center gap-1 text-[12px] font-medium text-link hover:underline"
              >
                <Plus size={12} />
                Add lesson
              </button>
            </div>
          );
        })}
      </div>

      {editing && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setEditing(null)} />
          <div className="relative w-full max-w-[480px] rounded-xl border border-white/10 bg-surface p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-medium text-fg">
                {editing.kind === "module" ? "New module" : editing.lesson ? "Edit lesson" : "New lesson"}
              </h2>
              <button type="button" onClick={() => setEditing(null)} aria-label="Close" className="text-dim hover:text-fg">
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="mb-1.5 block text-[13px] font-medium text-mut">Title</span>
                <input value={title} onChange={(event) => setTitle(event.target.value)} className="sk-input h-11 text-sm" />
              </label>

              {editing.kind === "lesson" && (
                <>
                  <label className="block">
                    <span className="mb-1.5 block text-[13px] font-medium text-mut">Description</span>
                    <textarea
                      value={description}
                      onChange={(event) => setDescription(event.target.value)}
                      rows={2}
                      className="w-full resize-none rounded-lg border border-white/10 bg-ink p-3 text-sm text-fg outline-none focus:border-white/25"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-[13px] font-medium text-mut">Video URL</span>
                    <input
                      value={videoUrl}
                      onChange={(event) => setVideoUrl(event.target.value)}
                      placeholder="https://www.loom.com/share/… or youtube / vimeo / .mp4"
                      className="sk-input h-11 text-sm"
                    />
                  </label>
                </>
              )}
            </div>

            {error && <p className="mt-3 text-[12px] text-danger">{error}</p>}

            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="sk-btn h-10 px-4 text-[13px]">
                Cancel
              </button>
              <button type="button" onClick={() => void save()} disabled={saving || !title.trim()} className="sk-btn sk-btn-accent h-10 px-4 text-[13px]">
                {saving && <Loader2 size={14} className="animate-spin" />}
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
