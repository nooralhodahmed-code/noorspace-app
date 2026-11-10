"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, GripVertical } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import PageRowMenu from "./PageRowMenu";
import SkoolMenu from "./SkoolMenu";

/* The course sidebar page list. Pages sit under the folder (`modules`) they belong to, in
   `order_index` order, and the owner can drag a page to reorder it or drop it into another
   folder. Every drop rewrites `module_id` + `order_index`, so the list is the real source. */

export type ListLesson = {
  id: string;
  title: string;
  module_id: string | null;
  is_free_preview: boolean;
};

export type ListFolder = { id: string; title: string };

type Props = {
  slug: string;
  courseId: string;
  lessons: ListLesson[];
  folders: ListFolder[];
  activeId: string;
  completedIds: string[];
  managing: boolean;
};

export default function CoursePageList({
  slug,
  courseId,
  lessons,
  folders,
  activeId,
  completedIds,
  managing,
}: Props) {
  const router = useRouter();
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [dragId, setDragId] = useState<string | null>(null);
  const [overKey, setOverKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");

  const completed = useMemo(() => new Set(completedIds), [completedIds]);

  const signature = lessons.map((lesson) => `${lesson.id}:${lesson.module_id}:${lesson.title}`).join("|");
  const [draft, setDraft] = useState<{ sig: string; rows: ListLesson[] } | null>(null);
  const rows = draft?.sig === signature ? draft.rows : lessons;
  const setRows = (next: ListLesson[]) => setDraft({ sig: signature, rows: next });

  const groups = useMemo(() => {
    const known = new Set(folders.map((folder) => folder.id));
    const byFolder = new Map<string | null, ListLesson[]>();
    byFolder.set(null, []);
    for (const folder of folders) byFolder.set(folder.id, []);
    for (const row of rows) {
      const key = row.module_id && known.has(row.module_id) ? row.module_id : null;
      byFolder.get(key)!.push(row);
    }
    return byFolder;
  }, [rows, folders]);

  const persist = useCallback(
    async (next: ListLesson[]) => {
      setSaving(true);
      const supabase = createClient();
      const positions = (list: ListLesson[]) => {
        const counters = new Map<string | null, number>();
        const map = new Map<string, { module: string | null; index: number }>();
        for (const row of list) {
          const index = counters.get(row.module_id) ?? 0;
          counters.set(row.module_id, index + 1);
          map.set(row.id, { module: row.module_id, index });
        }
        return map;
      };
      const before = positions(rows);
      const after = positions(next);
      const updates = next.filter((row) => {
        const old = before.get(row.id);
        const now = after.get(row.id)!;
        return !old || old.module !== now.module || old.index !== now.index;
      });
      await Promise.all(
        updates.map((row) =>
          supabase
            .from("lessons")
            .update({ module_id: row.module_id, order_index: after.get(row.id)!.index })
            .eq("id", row.id)
        )
      );
      setSaving(false);
      router.refresh();
    },
    [rows, router]
  );

  const drop = (targetModule: string | null, beforeId: string | null) => {
    if (!dragId) return;
    const moving = rows.find((row) => row.id === dragId);
    setDragId(null);
    setOverKey(null);
    if (!moving) return;
    const rest = rows.filter((row) => row.id !== moving.id);
    const group = rest.filter((row) =>
      targetModule === null ? !row.module_id : row.module_id === targetModule
    );
    const index = beforeId ? group.findIndex((row) => row.id === beforeId) : group.length;
    const moved: ListLesson = { ...moving, module_id: targetModule };
    let insertAt = rest.length;
    if (index >= 0 && index < group.length) {
      insertAt = rest.indexOf(group[index]);
    } else if (group.length > 0) {
      insertAt = rest.indexOf(group[group.length - 1]) + 1;
    } else {
      const anchor = targetModule
        ? rest.findIndex((row) => row.module_id === targetModule)
        : rest.findIndex((row) => row.module_id === null);
      insertAt = anchor === -1 ? rest.length : anchor;
    }
    const next = [...rest.slice(0, insertAt), moved, ...rest.slice(insertAt)];
    setRows(next);
    void persist(next);
  };

  const renameFolder = async (folder: ListFolder, title: string) => {
    setRenamingId(null);
    const clean = title.trim();
    if (!clean || clean === folder.title) return;
    const supabase = createClient();
    await supabase.from("modules").update({ title: clean }).eq("id", folder.id);
    router.refresh();
  };

  const deleteFolder = async (folder: ListFolder) => {
    const supabase = createClient();
    await supabase.from("lessons").update({ module_id: null }).eq("module_id", folder.id);
    await supabase.from("modules").delete().eq("id", folder.id);
    router.refresh();
  };

  const rowNode = (row: ListLesson, indented: boolean) => {
    const isActive = row.id === activeId;
    const isOver = overKey === `row:${row.id}`;
    return (
      <div
        key={row.id}
        className="group/row relative"
        draggable={managing}
        onDragStart={() => setDragId(row.id)}
        onDragEnd={() => {
          setDragId(null);
          setOverKey(null);
        }}
        onDragOver={(event) => {
          if (!managing || !dragId) return;
          event.preventDefault();
          setOverKey(`row:${row.id}`);
        }}
        onDrop={(event) => {
          if (!managing) return;
          event.preventDefault();
          event.stopPropagation();
          drop(row.module_id, row.id);
        }}
      >
        {isOver && <span className="pointer-events-none absolute inset-x-0 -top-px h-[2px] rounded-full bg-accent" />}
        <Link
          href={`/${slug}/classroom/${courseId}?md=${row.id}`}
          className={`flex h-12 items-center gap-2 rounded-[10px] py-3 pl-[10px] text-[16px] leading-6 transition-colors ${
            indented ? "pr-10" : ""
          } ${isActive ? "bg-[#fae3ac] text-[#202124]" : "text-fg hover:bg-raise"}`}
        >
          {managing && (
            <GripVertical
              size={14}
              className={`shrink-0 cursor-grab opacity-0 transition-opacity group-hover/row:opacity-60 ${
                isActive ? "text-[#202124]" : "text-mut"
              }`}
            />
          )}
          {completed.has(row.id) && <Check size={14} className={isActive ? "text-[#202124]" : "text-ok"} />}
          <span className="min-w-0 flex-1 truncate pr-2">{row.title}</span>
        </Link>

        {managing && (
          <PageRowMenu
            active={isActive}
            slug={slug}
            courseId={courseId}
            lessonId={row.id}
            title={row.title}
            trials={row.is_free_preview}
          />
        )}
      </div>
    );
  };

  return (
    <div className={saving ? "opacity-70 transition-opacity" : "transition-opacity"}>
      {folders.map((folder) => {
        const isOpen = open[folder.id] ?? true;
        const items = groups.get(folder.id) ?? [];
        const folderKey = `folder:${folder.id}`;
        return (
          <div
            key={folder.id}
            onDragOver={(event) => {
              if (!managing || !dragId) return;
              event.preventDefault();
              setOverKey(folderKey);
            }}
            onDrop={(event) => {
              if (!managing) return;
              event.preventDefault();
              drop(folder.id, null);
            }}
          >
            <div
              className={`group/folder relative flex h-12 items-center gap-1 rounded-[10px] pl-[10px] pr-2 ${
                overKey === folderKey ? "bg-raise" : ""
              }`}
            >
              {renamingId === folder.id ? (
                <input
                  autoFocus
                  value={draftTitle}
                  onChange={(event) => setDraftTitle(event.target.value)}
                  onBlur={() => void renameFolder(folder, draftTitle)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") void renameFolder(folder, draftTitle);
                    if (event.key === "Escape") setRenamingId(null);
                  }}
                  className="h-8 min-w-0 flex-1 rounded-[6px] border-[0.8px] border-line bg-surface px-2 text-[15px] font-bold text-fg outline-none focus:border-accent"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setOpen((current) => ({ ...current, [folder.id]: !isOpen }))}
                  aria-expanded={isOpen}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                >
                  <ChevronDown
                    size={16}
                    className={`shrink-0 text-mut transition-transform ${isOpen ? "" : "-rotate-90"}`}
                  />
                  <span className="min-w-0 flex-1 truncate text-[16px] font-bold leading-6 text-fg">
                    {folder.title}
                  </span>
                </button>
              )}
              {managing && (
                <span className="opacity-0 transition-opacity group-hover/folder:opacity-100">
                  <SkoolMenu
                    triggerLabel="Folder options"
                    triggerClassName="flex h-10 w-10 items-center justify-center rounded-full text-fg hover:bg-raise"
                    items={[
                      {
                        label: "Rename folder",
                        onSelect: () => {
                          setDraftTitle(folder.title);
                          setRenamingId(folder.id);
                        },
                      },
                      { label: "Delete folder", onSelect: () => void deleteFolder(folder), danger: true },
                    ]}
                  />
                </span>
              )}
            </div>
            {isOpen && (
              <div className="ml-4">
                {items.length === 0 ? (
                  <p className="px-[10px] py-2 text-[14px] text-mut">No pages yet</p>
                ) : (
                  items.map((row) => rowNode(row, true))
                )}
                {managing && dragId && (
                  <div
                    className={`h-8 rounded-[10px] ${overKey === folderKey ? "bg-raise" : ""}`}
                    onDragOver={(event) => {
                      event.preventDefault();
                      setOverKey(folderKey);
                    }}
                    onDrop={(event) => {
                      event.preventDefault();
                      drop(folder.id, null);
                    }}
                  />
                )}
              </div>
            )}
          </div>
        );
      })}

      {(groups.get(null) ?? []).map((row) => rowNode(row, false))}

      {managing && (
        <div
          className="h-8"
          onDragOver={(event) => {
            if (!dragId) return;
            event.preventDefault();
          }}
          onDrop={(event) => {
            event.preventDefault();
            setDragId(null);
            setOverKey(null);
          }}
        />
      )}
    </div>
  );
}
