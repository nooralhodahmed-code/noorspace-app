"use client";

import { useEffect, useMemo, useState } from "react";
import { Copy, Loader2, Settings, Trash2, Upload, X } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { initialsFrom } from "@/lib/format";
import { descriptionText, withPreservedMedia } from "@/lib/description-media";
import NotificationPrefsForm from "./NotificationPrefsForm";

type Community = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  category: string | null;
  avatar_url: string | null;
  cover_url: string | null;
  media_urls?: string[] | null;
  join_mode?: string | null;
  post_min_level?: number | null;
  allow_member_chat?: boolean | null;
  is_published: boolean;
  creator_id: string;
};

type Member = {
  id: string;
  member_id: string;
  role: string;
  joined_at: string;
  name: string;
  avatar_url: string | null;
};

const CATEGORIES = [
  "Business",
  "Tech",
  "AI",
  "Marketing",
  "Ecom",
  "Finance",
  "Health & Fitness",
  "Self Improvement",
  "Education",
  "Design",
  "Music",
  "Gaming",
  "Other",
];

function Toggle({ on, onChange }: { on: boolean; onChange: (value: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      aria-pressed={on}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-accent" : "bg-white/15"}`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full transition-transform ${
          on ? "left-[22px] bg-ink" : "left-0.5 bg-white/70"
        }`}
      />
    </button>
  );
}

export default function GroupSettingsDrawer({
  community,
  isOwner,
  viewerId,
}: {
  community: Community;
  isOwner: boolean;
  viewerId: string | null;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<
    "General" | "Media" | "Categories" | "Members" | "Invite" | "Notifications" | "Membership"
  >(isOwner ? "General" : "Invite");

  const [name, setName] = useState(community.name);
  const [description, setDescription] = useState(descriptionText(community.description));
  const [category, setCategory] = useState(community.category ?? "Other");
  const [avatarUrl, setAvatarUrl] = useState(community.avatar_url ?? "");
  const [coverUrl, setCoverUrl] = useState(community.cover_url ?? "");
  const [media, setMedia] = useState<string[]>(community.media_urls ?? []);
  const [mediaBusy, setMediaBusy] = useState(false);
  const [joinMode, setJoinMode] = useState(community.join_mode === "approval" ? "approval" : "auto");
  const [joinModeBusy, setJoinModeBusy] = useState(false);
  const [joinModeError, setJoinModeError] = useState("");
  const [postMinLevel, setPostMinLevel] = useState(community.post_min_level === 2 ? 2 : 0);
  const [postLevelBusy, setPostLevelBusy] = useState(false);
  const [postLevelError, setPostLevelError] = useState("");
  const [memberChat, setMemberChat] = useState(community.allow_member_chat !== false);
  const [memberChatBusy, setMemberChatBusy] = useState(false);
  const [memberChatError, setMemberChatError] = useState("");
  const [published, setPublished] = useState(community.is_published);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [members, setMembers] = useState<Member[]>([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const [categories, setCategories] = useState<Array<{ id: string; name: string; emoji: string | null; position: number }>>([]);
  const [categoryName, setCategoryName] = useState("");
  const [categoryEmoji, setCategoryEmoji] = useState("");
  const [categoryBusy, setCategoryBusy] = useState(false);

  useEffect(() => {
    if (!open || tab !== "Categories") return;
    void (async () => {
      const { data } = await supabase
        .from("community_categories")
        .select("id, name, emoji, position")
        .eq("community_id", community.id)
        .order("position", { ascending: true });
      setCategories((data ?? []) as Array<{ id: string; name: string; emoji: string | null; position: number }>);
    })();
  }, [open, tab, community.id, supabase]);

  const addCategory = async () => {
    const name = categoryName.trim();
    if (!name || categoryBusy) return;
    setCategoryBusy(true);
    setError("");
    const position = categories.length > 0 ? Math.max(...categories.map((item) => item.position)) + 1 : 0;
    const { data, error: insertError } = await supabase
      .from("community_categories")
      .insert({
        community_id: community.id,
        name,
        emoji: categoryEmoji.trim() || null,
        position,
      })
      .select("id, name, emoji, position")
      .single();
    setCategoryBusy(false);

    if (insertError) {
      setError(insertError.code === "23505" ? "That category already exists." : insertError.message);
      return;
    }

    setCategories((current) => [
      ...current,
      data as { id: string; name: string; emoji: string | null; position: number },
    ]);
    setCategoryName("");
    setCategoryEmoji("");
  };

  const removeCategory = async (id: string) => {
    setError("");
    const { error: deleteError } = await supabase.from("community_categories").delete().eq("id", id);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setCategories((current) => current.filter((item) => item.id !== id));
  };

  const inviteUrl = typeof window === "undefined" ? "" : `${window.location.origin}/${community.slug}`;

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (!open || tab !== "Members") return;
    let cancelled = false;

    void (async () => {
      setMembersLoading(true);
      const { data: rows } = await supabase
        .from("memberships")
        .select("id, member_id, role, joined_at")
        .eq("community_id", community.id)
        .eq("status", "active")
        .order("joined_at", { ascending: true });

      const list = (rows ?? []) as Array<{ id: string; member_id: string; role: string; joined_at: string }>;
      const ids = Array.from(new Set([...list.map((row) => row.member_id), community.creator_id]));

      const { data: profiles } = ids.length
        ? await supabase
            .from("public_profiles")
            .select("id, username, full_name, display_name, avatar_url")
            .in("id", ids)
        : { data: [] as unknown[] };

      const byId = new Map(
        ((profiles ?? []) as unknown as Array<{
          id: string;
          username: string | null;
          full_name: string | null;
          display_name: string | null;
          avatar_url: string | null;
        }>).map((profile) => [
          profile.id,
          {
            name: profile.display_name || profile.full_name || profile.username || "Member",
            avatar_url: profile.avatar_url,
          },
        ])
      );

      const mapped: Member[] = list.map((row) => ({
        ...row,
        name: byId.get(row.member_id)?.name ?? "Member",
        avatar_url: byId.get(row.member_id)?.avatar_url ?? null,
      }));

      if (!cancelled) {
        setMembers(mapped);
        setMembersLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, tab, community.id, community.creator_id, supabase]);

  const upload = async (file: File, kind: "logo" | "cover") => {
    setError("");
    const extension = file.name.split(".").pop() ?? "png";
    const path = `${community.id}/${kind}-${Date.now()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from("community-assets").upload(path, file, { upsert: true });

    if (uploadError) {
      setError(`Upload failed: ${uploadError.message}`);
      return;
    }

    const { data } = supabase.storage.from("community-assets").getPublicUrl(path);
    if (kind === "logo") setAvatarUrl(data.publicUrl);
    else setCoverUrl(data.publicUrl);
  };

  const saveMedia = async (next: string[]) => {
    const { error: updateError } = await supabase.from("communities").update({ media_urls: next }).eq("id", community.id);
    if (updateError) {
      setError(updateError.message);
      return false;
    }
    setMedia(next);
    return true;
  };

  const addMedia = async (files: FileList) => {
    if (mediaBusy) return;
    setError("");
    setMediaBusy(true);

    const uploaded: string[] = [];
    for (const file of Array.from(files).slice(0, 10)) {
      const extension = file.name.split(".").pop() ?? "png";
      const path = `${community.id}/media-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
      const { error: uploadError } = await supabase.storage.from("community-media").upload(path, file, { upsert: true });
      if (uploadError) {
        setError(`Upload failed: ${uploadError.message}`);
        break;
      }
      uploaded.push(supabase.storage.from("community-media").getPublicUrl(path).data.publicUrl);
    }

    if (uploaded.length > 0) await saveMedia([...media, ...uploaded]);
    setMediaBusy(false);
  };

  const removeMedia = async (url: string) => {
    setError("");
    const path = url.split("/community-media/")[1];
    if (path) {
      await supabase.storage
        .from("community-media")
        .remove([decodeURIComponent(path.split("?")[0])]);
    }
    await saveMedia(media.filter((item) => item !== url));
  };

  const saveJoinMode = async (next: "auto" | "approval") => {
    if (next === joinMode || joinModeBusy) return;
    setJoinModeBusy(true);
    setJoinModeError("");
    const { error: updateError } = await supabase.from("communities").update({ join_mode: next }).eq("id", community.id);
    setJoinModeBusy(false);
    if (updateError) {
      setJoinModeError(updateError.message);
      return;
    }
    setJoinMode(next);
  };

  const savePostLevel = async (next: 0 | 2) => {
    if (next === postMinLevel || postLevelBusy) return;
    setPostLevelBusy(true);
    setPostLevelError("");
    const { error: updateError } = await supabase
      .from("communities")
      .update({ post_min_level: next })
      .eq("id", community.id);
    setPostLevelBusy(false);
    if (updateError) {
      setPostLevelError(updateError.message);
      return;
    }
    setPostMinLevel(next);
  };

  const saveMemberChat = async (next: boolean) => {
    if (memberChatBusy) return;
    setMemberChatBusy(true);
    setMemberChatError("");
    const { error: updateError } = await supabase
      .from("communities")
      .update({ allow_member_chat: next })
      .eq("id", community.id);
    setMemberChatBusy(false);
    if (updateError) {
      setMemberChatError(updateError.message);
      return;
    }
    setMemberChat(next);
  };

  const saveGeneral = async () => {
    setSaving(true);
    setError("");
    setMessage("");

    const { error: updateError } = await supabase
      .from("communities")
      .update({
        name: name.trim(),
        description: withPreservedMedia(description, community.description) || null,
        category,
        avatar_url: avatarUrl.trim() || null,
        cover_url: coverUrl.trim() || null,
        is_published: published,
      })
      .eq("id", community.id);

    setSaving(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setMessage("Community updated.");
    window.location.reload();
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  const setRole = async (member: Member, role: string) => {
    const { error: roleError } = await supabase.from("memberships").update({ role }).eq("id", member.id);
    if (!roleError) setMembers((list) => list.map((row) => (row.id === member.id ? { ...row, role } : row)));
  };

  const removeMember = async (member: Member) => {
    if (!window.confirm(`Remove ${member.name} from this community?`)) return;
    const { error: removeError } = await supabase.from("memberships").delete().eq("id", member.id);
    if (!removeError) setMembers((list) => list.filter((row) => row.id !== member.id));
  };

  const leave = async () => {
    if (!viewerId) return;
    if (!window.confirm("Leave this community?")) return;
    await supabase.from("memberships").delete().eq("community_id", community.id).eq("member_id", viewerId);
    window.location.href = "/discovery";
  };

  const tabs = isOwner
    ? (["General", "Media", "Categories", "Members", "Invite", "Notifications", "Membership"] as const)
    : (["Invite", "Notifications", "Membership"] as const);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="sk-btn w-full">
        <Settings size={14} />
        Settings
      </button>

      {open && (
        <div className="fixed inset-0 z-[70]">
          <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <aside className="absolute right-0 top-0 flex h-full w-full max-w-[560px] flex-col border-l border-white/10 bg-ink-2">
            <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
              <div>
                <h2 className="text-[18px] font-medium text-fg">{community.name}</h2>
                <p className="text-[12px] text-dim">Community settings</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="flex h-9 w-9 items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex gap-5 overflow-x-auto border-b border-white/10 px-6">
              {tabs.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setTab(item)}
                  className={`-mb-px shrink-0 border-b-2 py-3 text-[14px] font-medium ${
                    tab === item ? "border-white text-white" : "border-transparent text-white/45 hover:text-white/75"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6">
              {tab === "General" && isOwner && (
                <div className="space-y-5">
                  <div>
                    <p className="text-[13px] font-medium text-mut">Cover image</p>
                    <div className="mt-2 overflow-hidden rounded-lg border border-white/10">
                      <div className="relative aspect-[16/7] w-full bg-surface-3">
                        {coverUrl && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={coverUrl} alt="" className="h-full w-full object-cover" />
                        )}
                        <label className="absolute bottom-2 right-2 flex h-9 cursor-pointer items-center gap-2 rounded-md bg-black/60 px-3 text-[12px] font-medium text-white hover:bg-black/80">
                          <Upload size={14} />
                          Upload
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              if (file) void upload(file, "cover");
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                  <div>
                    <p className="text-[13px] font-medium text-mut">Logo</p>
                    <div className="mt-2 flex items-center gap-3">
                      <span className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-[10px] bg-surface-3 text-lg font-medium text-white">
                        {avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
                        ) : (
                          initialsFrom(community.name)
                        )}
                      </span>
                      <label className="sk-btn h-9 cursor-pointer px-3 text-[12px]">
                        <Upload size={14} />
                        Upload logo
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) void upload(file, "logo");
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  <label className="block">
                    <span className="mb-1.5 block text-[13px] font-medium text-mut">Name</span>
                    <input value={name} onChange={(event) => setName(event.target.value)} className="sk-input h-11 text-sm" />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-[13px] font-medium text-mut">Description</span>
                    <textarea
                      value={description}
                      onChange={(event) => setDescription(event.target.value.slice(0, 300))}
                      rows={3}
                      className="w-full resize-none rounded-lg border border-white/10 bg-surface p-3 text-sm text-white outline-none focus:border-white/25"
                    />
                    <span className="text-[11px] text-dim">{description.length}/300</span>
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-[13px] font-medium text-mut">Category</span>
                    <select value={category} onChange={(event) => setCategory(event.target.value)} className="sk-input h-11 text-sm">
                      {CATEGORIES.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="flex items-center justify-between border-t border-white/[0.07] pt-4">
                    <div>
                      <p className="text-[14px] font-medium text-fg">Published</p>
                      <p className="text-[12px] text-dim">Listed in Discover and readable by anyone with the link.</p>
                    </div>
                    <Toggle on={published} onChange={setPublished} />
                  </div>

                  {error && <p className="text-[13px] text-danger">{error}</p>}
                  {message && <p className="text-[13px] text-ok">{message}</p>}

                  <button type="button" onClick={saveGeneral} disabled={saving} className="sk-btn sk-btn-accent">
                    {saving && <Loader2 size={14} className="animate-spin" />}
                    Save changes
                  </button>
                </div>
              )}

              {tab === "Media" && isOwner && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-[19px] font-medium text-fg">Community media</h3>
                    <p className="mt-1 text-[13px] text-mut">
                      These images appear under the cover on your public page, as 90×90 tiles.
                    </p>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    {media.map((url) => (
                      <div key={url} className="group relative aspect-square overflow-hidden rounded-[10px] bg-surface-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={url} alt="" className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => void removeMedia(url)}
                          aria-label="Delete media"
                          className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-md bg-black/70 text-white/80 hover:text-danger"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}

                    <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-[10px] border border-dashed border-white/20 text-[11px] font-medium text-dim hover:border-white/40 hover:text-fg">
                      {mediaBusy ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
                      Add
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(event) => {
                          const files = event.target.files;
                          if (files && files.length > 0) void addMedia(files);
                          event.target.value = "";
                        }}
                      />
                    </label>
                  </div>

                  {error && <p className="text-[12px] text-danger">{error}</p>}
                </div>
              )}

              {tab === "Categories" && isOwner && (
                <div className="space-y-4">
                  <p className="text-[14px] leading-6 text-mut">
                    Categories become the pills above the feed and the picker in the composer.
                  </p>

                  <div className="flex items-end gap-2">
                    <div className="w-[64px]">
                      <p className="mb-1 text-[12px] font-medium text-dim">Emoji</p>
                      <input
                        value={categoryEmoji}
                        onChange={(event) => setCategoryEmoji(event.target.value.slice(0, 4))}
                        placeholder="📢"
                        className="sk-input h-10 w-full text-center"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="mb-1 text-[12px] font-medium text-dim">Name</p>
                      <input
                        value={categoryName}
                        onChange={(event) => setCategoryName(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") void addCategory();
                        }}
                        placeholder="e.g. Wins"
                        className="sk-input h-10 w-full"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void addCategory()}
                      disabled={categoryBusy || !categoryName.trim()}
                      className="sk-btn sk-btn-accent h-10 shrink-0 px-4 text-[13px]"
                    >
                      {categoryBusy && <Loader2 size={13} className="animate-spin" />}
                      Add
                    </button>
                  </div>

                  {error && <p className="text-[12px] text-danger">{error}</p>}

                  <div className="divide-y divide-white/[0.06] rounded-lg border border-white/[0.08]">
                    {categories.length === 0 ? (
                      <p className="px-4 py-6 text-center text-[13px] text-dim">No categories yet.</p>
                    ) : (
                      categories.map((item) => (
                        <div key={item.id} className="flex items-center gap-3 px-4 py-3">
                          <span className="w-6 text-center text-[16px]">{item.emoji ?? "•"}</span>
                          <span className="min-w-0 flex-1 truncate text-[14px] text-fg">{item.name}</span>
                          <button
                            type="button"
                            onClick={() => void removeCategory(item.id)}
                            aria-label={`Delete ${item.name}`}
                            className="text-dim hover:text-danger"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {tab === "Members" && isOwner && (
                <div>
                  <p className="text-[13px] text-dim">
                    {members.length} member{members.length === 1 ? "" : "s"}
                  </p>
                  <div className="mt-3 divide-y divide-white/[0.07]">
                    {membersLoading ? (
                      <p className="py-6 text-center text-[13px] text-dim">Loading…</p>
                    ) : (
                      members.map((member) => {
                        const isCreator = member.member_id === community.creator_id;
                        return (
                          <div key={member.id} className="flex items-center gap-3 py-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#df1a1a] avatar-shell text-[11px] font-medium text-white">
                              {member.avatar_url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={member.avatar_url} alt="" className="h-full w-full object-cover" />
                              ) : (
                                initialsFrom(member.name)
                              )}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[14px] font-medium text-fg">{member.name}</p>
                              <p className="text-[12px] capitalize text-dim">{isCreator ? "Owner" : member.role}</p>
                            </div>
                            {!isCreator && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => void setRole(member, member.role === "admin" ? "member" : "admin")}
                                  className="rounded-md border border-white/15 px-2.5 py-1 text-[12px] font-medium text-fg hover:border-white/30"
                                >
                                  {member.role === "admin" ? "Make member" : "Make admin"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void removeMember(member)}
                                  aria-label={`Remove ${member.name}`}
                                  className="text-dim hover:text-danger"
                                >
                                  <Trash2 size={15} />
                                </button>
                              </>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {tab === "Invite" && (
                <div>
                  <h3 className="text-[19px] font-medium text-fg">Invite people</h3>
                  <p className="mt-1 text-[13px] text-mut">Share this link to invite people to {community.name}.</p>
                  <div className="mt-4 flex gap-2">
                    <input readOnly value={inviteUrl} className="sk-input h-11 flex-1 text-sm" />
                    <button type="button" onClick={copy} className="sk-btn h-11 shrink-0">
                      <Copy size={14} />
                      {copied ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>
              )}

              {tab === "Notifications" && (
                <NotificationPrefsForm communityId={community.id} isOwner={isOwner} />
              )}

              {tab === "Membership" && (
                <div>
                  <h3 className="text-[19px] font-medium text-fg">Membership</h3>
                  {!isOwner ? (
                    <button type="button" onClick={leave} className="sk-btn mt-4 w-full text-danger">
                      Leave community
                    </button>
                  ) : (
                    <>
                      <p className="mt-1 text-[13px] text-mut">Choose what happens when someone clicks join.</p>

                      <div className="mt-4 space-y-2">
                        {(
                          [
                            {
                              value: "auto" as const,
                              title: "Auto accept",
                              hint: "Everyone who joins is added right away.",
                            },
                            {
                              value: "approval" as const,
                              title: "Manual approval",
                              hint: "New members wait until you approve them.",
                            },
                          ]
                        ).map((option) => {
                          const active = joinMode === option.value;
                          return (
                            <button
                              key={option.value}
                              type="button"
                              onClick={() => void saveJoinMode(option.value)}
                              disabled={joinModeBusy}
                              className={`flex w-full items-start gap-3 rounded-lg border px-3 py-3 text-left transition-colors ${
                                active
                                  ? "border-accent/60 bg-accent/10"
                                  : "border-white/10 hover:border-white/25"
                              }`}
                            >
                              <span
                                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                  active ? "border-accent" : "border-white/30"
                                }`}
                              >
                                {active && <span className="h-2 w-2 rounded-full bg-accent" />}
                              </span>
                              <span className="min-w-0">
                                <span className="block text-[14px] font-medium text-fg">{option.title}</span>
                                <span className="block text-[12px] text-dim">{option.hint}</span>
                              </span>
                              {joinModeBusy && active && <Loader2 size={14} className="ml-auto animate-spin text-dim" />}
                            </button>
                          );
                        })}
                      </div>

                      {joinModeError && <p className="mt-3 text-[12px] text-danger">{joinModeError}</p>}

                      <div className="mt-5 border-t border-white/[0.07] pt-5">
                        <p className="text-[15px] font-medium text-fg">Who can post</p>
                        <p className="mt-1 text-[13px] text-mut">
                          Applies to posts and comments. Level 2 is reached with 5 XP.
                        </p>

                        <div className="mt-3 space-y-2">
                          {(
                            [
                              { value: 0 as const, title: "Everyone", hint: "Any active member can post and comment." },
                              { value: 2 as const, title: "Level 2 and above", hint: "Members need 5 XP before they can post." },
                            ]
                          ).map((option) => {
                            const active = postMinLevel === option.value;
                            return (
                              <button
                                key={option.value}
                                type="button"
                                onClick={() => void savePostLevel(option.value)}
                                disabled={postLevelBusy}
                                className={`flex w-full items-start gap-3 rounded-lg border px-3 py-3 text-left transition-colors ${
                                  active ? "border-accent/60 bg-accent/10" : "border-white/10 hover:border-white/25"
                                }`}
                              >
                                <span
                                  className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                    active ? "border-accent" : "border-white/30"
                                  }`}
                                >
                                  {active && <span className="h-2 w-2 rounded-full bg-accent" />}
                                </span>
                                <span className="min-w-0">
                                  <span className="block text-[14px] font-medium text-fg">{option.title}</span>
                                  <span className="block text-[12px] text-dim">{option.hint}</span>
                                </span>
                                {postLevelBusy && active && <Loader2 size={14} className="ml-auto animate-spin text-dim" />}
                              </button>
                            );
                          })}
                        </div>

                        {postLevelError && <p className="mt-3 text-[12px] text-danger">{postLevelError}</p>}
                      </div>

                      <div className="mt-5 border-t border-white/[0.07] pt-5">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="text-[15px] font-medium text-fg">Member-to-member chat</p>
                            <p className="mt-1 text-[13px] text-mut">
                              When off, members cannot message each other. You and your admins can still message anyone.
                            </p>
                          </div>
                          <Toggle on={memberChat} onChange={(value) => void saveMemberChat(value)} />
                        </div>
                        {memberChatError && <p className="mt-2 text-[12px] text-danger">{memberChatError}</p>}
                      </div>

                      <p className="mt-4 border-t border-white/[0.07] pt-4 text-[13px] text-mut">
                        Members join from the public page; paid plans are configured under Plans.
                      </p>
                    </>
                  )}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
