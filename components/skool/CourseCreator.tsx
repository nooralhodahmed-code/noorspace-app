"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, X } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

export default function CourseCreator({ communityId }: { communityId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const create = async () => {
    if (!title.trim()) return;
    setSaving(true);
    setError("");

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setSaving(false);
      setError("You must be signed in.");
      return;
    }

    const { data, error: insertError } = await supabase
      .from("courses")
      .insert({
        community_id: communityId,
        creator_id: user.id,
        title: title.trim(),
        description: description.trim() || null,
        status: "published",
      })
      .select("id")
      .single();

    setSaving(false);

    if (insertError || !data) {
      setError(insertError?.message ?? "Could not create the course.");
      return;
    }

    setOpen(false);
    setTitle("");
    setDescription("");
    router.push(`./classroom/${(data as { id: string }).id}` as never);
    router.refresh();
  };

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="sk-btn sk-btn-accent h-10 px-4 text-[13px]">
        <Plus size={15} />
        New course
      </button>

      {open && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <div className="relative w-full max-w-[460px] rounded-xl border border-white/10 bg-surface p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-medium text-fg">New course</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="text-dim hover:text-fg">
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <label className="block">
                <span className="mb-1.5 block text-[13px] font-medium text-mut">Title</span>
                <input value={title} onChange={(event) => setTitle(event.target.value)} className="sk-input h-11 text-sm" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[13px] font-medium text-mut">Description</span>
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  rows={3}
                  className="w-full resize-none rounded-lg border border-white/10 bg-ink p-3 text-sm text-fg outline-none focus:border-white/25"
                />
              </label>
            </div>

            {error && <p className="mt-3 text-[12px] text-danger">{error}</p>}

            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setOpen(false)} className="sk-btn h-10 px-4 text-[13px]">
                Cancel
              </button>
              <button type="button" onClick={() => void create()} disabled={saving || !title.trim()} className="sk-btn sk-btn-accent h-10 px-4 text-[13px]">
                {saving && <Loader2 size={14} className="animate-spin" />}
                Create course
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
