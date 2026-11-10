"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, X } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { initialsFrom } from "@/lib/format";
import NotificationPrefsForm from "./NotificationPrefsForm";

/* Skool's group admin (measured on skool.com/<group> → Settings):
   overlay dialog 1074×772, #333, radius 10, border 1px #444; header 72px with the group icon,
   its name and a close X; left nav 240px wide with 48px items (16px/700, active item #f8d481
   with #222 text); content column 778px with 52px outlined fields, 13px floating labels and
   right-aligned /30 and /150 counters. */

export type AdminTab = "Dashboard" | "Discovery" | "Invite" | "General" | "Media" | "Affiliates" | "Community" | "Notifications";

type AdminCommunity = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  category: string | null;
  avatar_url: string | null;
  cover_url: string | null;
  is_published: boolean;
  creator_id: string;
  media_urls?: string[] | null;
  settings?: { support_email?: string; private?: boolean; discovery_listed?: boolean } | null;
};

type SetupState = {
  coverDone: boolean;
  aboutDone: boolean;
  invitesDone: number;
  postDone: boolean;
};

const NAV: Array<{ key: AdminTab; label: string; badge?: string }> = [
  { key: "Dashboard", label: "Dashboard" },
  { key: "Discovery", label: "Discovery", badge: "UNLISTED" },
  { key: "Invite", label: "Invite" },
  { key: "General", label: "General" },
  { key: "Media", label: "Media" },
  { key: "Affiliates", label: "Affiliates" },
  { key: "Community", label: "Community" },
  { key: "Notifications", label: "Notifications" },
];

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

function Switch({ on, onChange, label }: { on: boolean; onChange: (value: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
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

function Field({
  label,
  value,
  onChange,
  onBlur,
  max,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  max: number;
  placeholder?: string;
}) {
  return (
    <div>
      <div className="relative">
        <label className="pointer-events-none absolute -top-2 left-3 bg-surface-3 px-1 text-[13px] text-fg">{label}</label>
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          placeholder={placeholder}
          className="h-[52px] w-full rounded-[6px] border border-[#444] bg-surface-3 px-4 text-[16px] text-fg outline-none placeholder:text-[#8b8b8b] focus:border-[#777]"
        />
      </div>
      <p className="mt-1 text-right text-[13px] text-[#909090]">
        {value.length} / {max}
      </p>
    </div>
  );
}

export default function AdminView({
  community,
  viewerEmail,
  initialTab = "General",
  setup,
  memberCount,
  postCount,
}: {
  community: AdminCommunity;
  viewerEmail: string | null;
  initialTab?: AdminTab;
  setup: SetupState;
  memberCount: number;
  postCount: number;
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const close = () => router.push(`/${community.slug}`);

  const [tab, setTab] = useState<AdminTab>(initialTab);
  const [name, setName] = useState(community.name);
  const [description, setDescription] = useState(community.description ?? "");
  const [avatarUrl, setAvatarUrl] = useState(community.avatar_url ?? "");
  const [coverUrl, setCoverUrl] = useState(community.cover_url ?? "");
  const [isPublic, setIsPublic] = useState(!community.settings?.private);
  const [isListed, setIsListed] = useState(community.settings?.discovery_listed !== false);
  const [settings, setSettings] = useState<Record<string, unknown>>({ ...(community.settings ?? {}) });
  const [category, setCategory] = useState(community.category ?? "Other");
  const [supportEmail, setSupportEmail] = useState(
    community.settings?.support_email || viewerEmail || ""
  );
  const [editingEmail, setEditingEmail] = useState(false);
  const [editingUrl, setEditingUrl] = useState(false);
  const [slug, setSlug] = useState(community.slug);
  const [media, setMedia] = useState<string[]>(community.media_urls ?? []);
  const [affiliate, setAffiliate] = useState<{ code: string; clicks: number; referrals: number } | null>(null);
  const [busy, setBusy] = useState("");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const [categories, setCategories] = useState<Array<{ id: string; name: string; emoji: string | null; position: number }>>([]);  const [categoryName, setCategoryName] = useState("");
  const [categoryEmoji, setCategoryEmoji] = useState("");
  const [categoryBusy, setCategoryBusy] = useState(false);

  const loginUrl = typeof window === "undefined" ? `/${community.slug}` : `${window.location.origin}/${community.slug}`;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    if (tab !== "Affiliates") return;
    void (async () => {
      const { data: code } = await supabase.rpc("ensure_affiliate_code");
      if (!code) return;
      const [codeRow, referrals] = await Promise.all([
        supabase.from("affiliate_codes").select("clicks").eq("user_id", community.creator_id).maybeSingle(),
        supabase.from("affiliate_referrals").select("id", { count: "exact", head: true }).eq("referrer_id", community.creator_id),
      ]);
      setAffiliate({
        code: String(code),
        clicks: (codeRow.data as { clicks?: number } | null)?.clicks ?? 0,
        referrals: referrals.count ?? 0,
      });
    })();
  }, [tab, community.creator_id, supabase]);

  useEffect(() => {
    if (tab !== "Community") return;    void (async () => {
      const { data } = await supabase
        .from("community_categories")
        .select("id, name, emoji, position")
        .eq("community_id", community.id)
        .order("position", { ascending: true });
      setCategories((data ?? []) as Array<{ id: string; name: string; emoji: string | null; position: number }>);
    })();
  }, [tab, community.id, supabase]);

  const flash = (message: string) => {
    setStatus(message);
    window.setTimeout(() => setStatus(""), 2400);
  };

  const patch = async (values: Record<string, unknown>, message = "Saved") => {
    setError("");
    const { error: updateError } = await supabase.from("communities").update(values).eq("id", community.id);
    if (updateError) {
      setError(updateError.message);
      return false;
    }
    flash(message);
    router.refresh();
    return true;
  };

  const saveName = () => {
    const next = name.trim().slice(0, 30);
    if (!next || next === community.name) return;
    void patch({ name: next });
  };

  const saveDescription = () => {
    const next = description.trim().slice(0, 150);
    if (next === (community.description ?? "")) return;
    void patch({ description: next || null });
  };

  const upload = async (file: File, kind: "icon" | "cover") => {
    setBusy(kind);
    setError("");
    const extension = file.name.split(".").pop() ?? "png";
    const path = `${community.id}/${kind}-${Date.now()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from("community-assets").upload(path, file, { upsert: true });

    if (uploadError) {
      setBusy("");
      setError(`Upload failed: ${uploadError.message}`);
      return;
    }

    const { data } = supabase.storage.from("community-assets").getPublicUrl(path);
    const column = kind === "icon" ? "avatar_url" : "cover_url";
    if (kind === "icon") setAvatarUrl(data.publicUrl);
    else setCoverUrl(data.publicUrl);
    await patch({ [column]: data.publicUrl }, kind === "icon" ? "Icon updated" : "Cover updated");
    setBusy("");
  };

  const isVideoUrl = (url: string) => /\.(mp4|webm|mov|m4v)(\?|$)/i.test(url);

  // The About media strip lives in the public community-media bucket; owners may upload there
  // under their community's folder, so the same rule as the settings drawer applies.
  const uploadMedia = async (files: File[]) => {
    if (files.length === 0) return;
    setBusy("media");
    setError("");
    const uploaded: string[] = [];

    for (const file of files) {
      const extension = file.name.split(".").pop() ?? "bin";
      const path = `${community.id}/media-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${extension}`;
      const { error: uploadError } = await supabase.storage.from("community-media").upload(path, file, { upsert: false });
      if (uploadError) {
        setError(`Upload failed: ${uploadError.message}`);
        break;
      }
      uploaded.push(supabase.storage.from("community-media").getPublicUrl(path).data.publicUrl);
    }

    setBusy("");
    if (uploaded.length === 0) return;
    const next = [...media, ...uploaded].slice(0, 8);
    setMedia(next);
    await patch({ media_urls: next }, "Media updated");
  };

  const removeMedia = async (url: string) => {
    const next = media.filter((item) => item !== url);
    setMedia(next);
    const path = url.split("/community-media/")[1];
    if (path) await supabase.storage.from("community-media").remove([decodeURIComponent(path)]);
    await patch({ media_urls: next }, "Media removed");
  };

  const saveSlug = async () => {    const next = slug.trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]{1,47}$/.test(next)) {
      setError("Use lowercase letters, numbers and dashes only.");
      return;
    }
    if (next === community.slug) {
      setEditingUrl(false);
      return;
    }
    setBusy("slug");
    setError("");
    const { error: updateError } = await supabase.from("communities").update({ slug: next }).eq("id", community.id);
    setBusy("");
    if (updateError) {
      setError(updateError.code === "23505" ? "That URL is already taken." : updateError.message);
      return;
    }
    setEditingUrl(false);
    router.push(`/${next}?sm=adminGeneral`);
    router.refresh();
  };

  const saveSupportEmail = async () => {
    const next = supportEmail.trim();
    const merged = { ...settings, support_email: next };
    setSettings(merged);
    const ok = await patch({ settings: merged }, "Support email updated");
    if (ok) setEditingEmail(false);
  };

  const saveSettings = async (values: Record<string, unknown>, message: string) => {
    const merged = { ...settings, ...values };
    setSettings(merged);
    await patch({ settings: merged }, message);
  };

  const addCategory = async () => {
    const label = categoryName.trim();
    if (!label || categoryBusy) return;
    setCategoryBusy(true);
    setError("");
    const position = categories.length > 0 ? Math.max(...categories.map((item) => item.position)) + 1 : 0;
    const { data, error: insertError } = await supabase
      .from("community_categories")
      .insert({ community_id: community.id, name: label, emoji: categoryEmoji.trim() || null, position })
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

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const discoveryChecks = [
    { label: "Set your cover image", done: setup.coverDone },
    { label: "Add group description", done: setup.aboutDone },
    { label: "Complete your about page", done: setup.aboutDone },
    { label: "Write your first post", done: setup.postDone },
    { label: "Get 3 friends to join", done: setup.invitesDone >= 3 },
  ];

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60" onClick={close} />

      <div className="relative flex h-[772px] max-h-[calc(100vh-32px)] w-[1074px] max-w-[calc(100vw-32px)] overflow-hidden rounded-[10px] border border-[#444] bg-surface-3">
        <div className="flex w-[240px] shrink-0 flex-col border-r border-[#444] py-[17px] pl-[17px] pr-4">
          <div className="mb-4 flex items-center gap-3 pl-1">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-accent text-[14px] font-bold text-ink">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                initialsFrom(name)
              )}
            </span>
            <span className="truncate text-[16px] font-medium text-fg">{name || "Group"}</span>
          </div>

          <nav className="flex flex-col">
            {NAV.map((item) => {
              const active = tab === item.key;
              const showBadge = item.key === "Discovery" && !isListed;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  className={`flex h-12 items-center justify-between rounded-[10px] px-4 text-left text-[16px] font-bold ${
                    active ? "bg-[#fae3ac] text-[#202124]" : "text-fg hover:bg-white/[0.05]"
                  }`}
                >
                  <span>{item.label}</span>
                  {showBadge && (
                    <span className="rounded-[4px] bg-[#e74c3c] px-2 py-1 text-[13px] font-normal text-fg">UNLISTED</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-[72px] shrink-0 items-center justify-end px-6">
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="flex h-9 w-9 items-center justify-center rounded-md text-[#909090] hover:bg-white/[0.06] hover:text-fg"
            >
              <X size={22} />
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-8">
            <div className="mx-auto w-full max-w-[778px]">
              {tab === "General" && (
                <div className="space-y-7">
                  <div className="flex items-start gap-6">
                    <div>
                      <p className="text-[16px] font-bold text-fg">Icon</p>
                      <p className="mt-1 text-[13px] leading-[20px] text-[#909090]">Recommended:</p>
                      <p className="text-[13px] leading-[20px] text-[#909090]">128x128</p>
                      <label className="mt-3 flex h-[100px] w-[100px] cursor-pointer items-center justify-center overflow-hidden rounded-[10px] bg-[#3d3d3d] text-[16px] text-[#93b3f3]">
                        {busy === "icon" ? (
                          <Loader2 size={18} className="animate-spin" />
                        ) : avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
                        ) : (
                          "Upload"
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) void upload(file, "icon");
                          }}
                        />
                      </label>
                      <label className="mt-3 flex h-10 w-[132px] cursor-pointer items-center justify-center rounded-[6px] border border-[#444] text-[14px] font-bold uppercase text-fg hover:border-[#666]">
                        Change
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) void upload(file, "icon");
                          }}
                        />
                      </label>
                    </div>

                    <div>
                      <p className="text-[16px] font-bold text-fg">Cover</p>
                      <p className="mt-1 text-[13px] leading-[20px] text-[#909090]">Recommended:</p>
                      <p className="text-[13px] leading-[20px] text-[#909090]">1084x576</p>
                      <label className="mt-3 flex h-[156px] w-[274px] cursor-pointer items-center justify-center overflow-hidden rounded-[10px] bg-[#3d3d3d] text-[16px] text-[#93b3f3]">
                        {busy === "cover" ? (
                          <Loader2 size={18} className="animate-spin" />
                        ) : coverUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={coverUrl} alt="" className="h-full w-full object-cover" />
                        ) : (
                          "Upload"
                        )}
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
                      <label className="mt-3 flex h-10 w-[132px] cursor-pointer items-center justify-center rounded-[6px] border border-[#444] text-[14px] font-bold uppercase text-fg hover:border-[#666]">
                        Change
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

                  <Field label="Group name" value={name} onChange={(value) => setName(value.slice(0, 30))} onBlur={saveName} max={30} />
                  <Field
                    label="Group description"
                    value={description}
                    onChange={(value) => setDescription(value.slice(0, 150))}
                    onBlur={saveDescription}
                    max={150}
                    placeholder="Group description"
                  />

                  <div className="flex items-center gap-4 rounded-[8px] bg-surface px-5 py-4">
                    <span className="text-[26px] leading-none">✨</span>
                    <div className="min-w-0 flex-1">
                      {editingUrl ? (
                        <input
                          value={slug}
                          onChange={(event) => setSlug(event.target.value.toLowerCase())}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") void saveSlug();
                          }}
                          autoFocus
                          className="h-10 w-full rounded-[6px] border border-[#444] bg-surface-3 px-3 text-[16px] text-fg outline-none focus:border-[#777]"
                        />
                      ) : (
                        <>
                          <p className="text-[20px] font-bold text-fg">Stand out with a custom URL</p>
                          <p className="mt-1 text-[16px] text-[#909090]">noorspace.com/{community.slug}</p>
                        </>
                      )}
                    </div>
                    {editingUrl ? (
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingUrl(false);
                            setSlug(community.slug);
                            setError("");
                          }}
                          className="flex h-12 items-center rounded-[6px] border border-[#444] px-4 text-[14px] font-bold uppercase text-fg"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => void saveSlug()}
                          disabled={busy === "slug"}
                          className="flex h-12 items-center gap-2 rounded-[6px] bg-accent px-6 text-[14px] font-bold uppercase text-ink"
                        >
                          {busy === "slug" && <Loader2 size={14} className="animate-spin" />}
                          Save
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setEditingUrl(true)}
                        className="flex h-12 shrink-0 items-center rounded-[6px] bg-accent px-6 text-[14px] font-bold uppercase text-ink"
                      >
                        Change URL
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={() => {
                        setIsPublic(false);
                        setIsListed(false);
                        void saveSettings({ private: true, discovery_listed: false }, "Group is now private");
                      }}
                      className="rounded-[6px] border border-[#444] p-4 text-left hover:border-[#666]"
                    >
                      <span className="flex items-center gap-2 text-[16px] text-fg">
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                            !isPublic ? "border-[#3b82f6]" : "border-[#909090]"
                          }`}
                        >
                          {!isPublic && <span className="h-2.5 w-2.5 rounded-full bg-[#3b82f6]" />}
                        </span>
                        <span aria-hidden="true">🔒</span>
                        Private
                      </span>
                      <span className="mt-3 block text-[13px] leading-[20px] text-[#909090]">
                        Only members can see what&apos;s inside.
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsPublic(true);
                        void saveSettings({ private: false }, "Group is now public");
                      }}
                      className="rounded-[6px] border border-[#444] p-4 text-left hover:border-[#666]"
                    >
                      <span className="flex items-center gap-2 text-[16px] text-fg">
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                            isPublic ? "border-[#3b82f6]" : "border-[#909090]"
                          }`}
                        >
                          {isPublic && <span className="h-2.5 w-2.5 rounded-full bg-[#3b82f6]" />}
                        </span>
                        <span aria-hidden="true">🌍</span>
                        Public
                      </span>
                      <span className="mt-3 block text-[13px] leading-[20px] text-[#909090]">
                        Anyone can see what&apos;s inside. Only members can post.
                      </span>
                    </button>
                  </div>

                  <div className="text-[16px] text-fg">
                    {editingEmail ? (
                      <div className="flex items-center gap-2">
                        <span className="font-bold">Support email:</span>
                        <input
                          type="email"
                          value={supportEmail}
                          onChange={(event) => setSupportEmail(event.target.value)}
                          autoFocus
                          className="h-10 min-w-0 flex-1 rounded-[6px] border border-[#444] bg-surface-3 px-3 text-[16px] text-fg outline-none focus:border-[#777]"
                        />
                        <button
                          type="button"
                          onClick={() => void saveSupportEmail()}
                          className="h-10 rounded-[6px] bg-accent px-4 text-[14px] font-bold uppercase text-ink"
                        >
                          Save
                        </button>
                      </div>
                    ) : (
                      <>
                        <span className="font-bold">Support email:</span> {supportEmail || "Not set"}{" "}
                        <button
                          type="button"
                          onClick={() => setEditingEmail(true)}
                          className="text-[#93b3f3] hover:underline"
                        >
                          (change)
                        </button>
                      </>
                    )}
                  </div>

                  <div className="flex items-baseline gap-3 border-t border-[#444] pt-4">
                    <span className="text-[13px] text-[#909090]">Category</span>
                    <select
                      value={category}
                      onChange={(event) => {
                        setCategory(event.target.value);
                        void patch({ category: event.target.value }, "Category updated");
                      }}
                      className="rounded-[6px] border border-[#444] bg-surface-3 px-2 py-1 text-[14px] text-fg outline-none"
                    >
                      {CATEGORIES.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {tab === "Discovery" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-[23px] font-bold text-fg">Discovery</h2>
                    <p className="mt-2 text-[13px] font-bold uppercase text-[#909090]">
                      {isListed ? "Showing in Discovery" : "Not showing in Discovery"}
                    </p>
                  </div>

                  <p className="text-[16px] leading-6 text-fg">
                    Get discovered by people looking for communities like yours. Listing your group in Discovery puts it
                    in search and in the suggestions members see.
                  </p>

                  <div>
                    <p className="text-[16px] text-fg">⚠️ Complete these steps to show in Discovery</p>
                    <div className="mt-3 flex flex-col gap-3">
                      {discoveryChecks.map((check) => (
                        <div key={check.label} className="flex h-6 items-center gap-3">
                          {check.done ? (
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#009e5d] text-white">
                              <Check size={13} strokeWidth={3} />
                            </span>
                          ) : (
                            <span className="h-6 w-6 rounded-full border-2 border-[#909090]" />
                          )}
                          <span className="text-[16px] text-fg">{check.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#444] pt-5">
                    <div>
                      <p className="text-[16px] font-bold text-fg">Show in Discovery</p>
                      <p className="mt-1 text-[13px] text-[#909090]">
                        {isListed
                          ? "Your group is listed in Discover and suggestions."
                          : "Your group is hidden from Discover and suggestions."}
                      </p>
                    </div>
                    <Switch
                      on={isListed}
                      label="Show in Discovery"
                      onChange={(next) => {
                        setIsListed(next);
                        void saveSettings(
                          { discovery_listed: next },
                          next ? "Listed in Discovery" : "Removed from Discovery"
                        );
                      }}
                    />
                  </div>
                </div>
              )}

              {tab === "Invite" && (
                <div className="space-y-6">
                  <h2 className="text-[23px] font-bold text-fg">Invite</h2>

                  <div>
                    <p className="text-[16px] font-bold text-fg">Share your noorspace link</p>
                    <p className="mt-1 text-[16px] leading-6 text-mut">
                      This is your landing page/checkout for your group. Share it everywhere!
                    </p>

                    <div className="mt-4 flex items-center gap-3">
                      <div className="flex h-12 min-w-0 flex-1 items-center rounded-[6px] border border-[#444] px-3">
                        <span className="truncate text-[16px] text-fg">{loginUrl}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void copy(loginUrl)}
                        className="flex h-12 items-center gap-2 rounded-[6px] bg-accent px-6 text-[14px] font-bold uppercase text-ink"
                      >
                        {copied ? <Check size={15} /> : null}
                        Copy
                      </button>
                    </div>
                  </div>

                  <ol className="space-y-3 border-t border-[#444] pt-5 text-[16px] leading-6 text-fg">
                    <li>Step #1 — Put your link in your bio on all your social profiles</li>
                    <li>Step #2 — People visit your about page and sign up</li>
                    <li>Step #3 — See where your members come from on your dashboard</li>
                  </ol>

                  <p className="border-t border-[#444] pt-5 text-[16px] text-[#909090]">
                    {setup.invitesDone} of 3 people joined through your invite links.
                  </p>
                </div>
              )}

              {tab === "Media" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-[23px] font-bold text-fg">Media</h2>
                    <p className="mt-2 text-[16px] leading-6 text-[#909090]">
                      These show as the 90×90 strip under the cover on your About page.
                    </p>
                  </div>

                  <label className="flex min-h-[160px] cursor-pointer flex-col items-center justify-center gap-3 rounded-[10px] border-[2.8px] border-dotted border-line bg-ink px-4 py-6 text-center transition-colors hover:border-[#909090]">
                    <span className="text-[16px] font-bold uppercase text-[#909090]">
                      {busy === "media" ? "Uploading…" : "Upload images / videos"}
                    </span>
                    <span className="text-[14px] text-[#909090]">PNG, JPG, GIF, MP4 · up to 8 files</span>
                    <input
                      type="file"
                      accept="image/*,video/*"
                      multiple
                      className="hidden"
                      onChange={(event) => {
                        const files = Array.from(event.target.files ?? []);
                        event.target.value = "";
                        void uploadMedia(files);
                      }}
                    />
                  </label>

                  {media.length > 0 ? (
                    <div className="grid grid-cols-4 gap-2">
                      {media.map((url) => (
                        <div key={url} className="group relative aspect-square overflow-hidden rounded-[10px] bg-surface-3">
                          {isVideoUrl(url) ? (
                            <video src={url} className="h-full w-full object-cover" muted playsInline />
                          ) : (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={url} alt="" className="h-full w-full object-cover" />
                          )}
                          <button
                            type="button"
                            onClick={() => void removeMedia(url)}
                            aria-label="Remove media"
                            className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[16px] text-[#909090]">No media yet.</p>
                  )}
                </div>
              )}

              {tab === "Affiliates" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-[23px] font-bold text-fg">Affiliates</h2>
                    <p className="mt-2 text-[16px] leading-6 text-[#909090]">
                      Share your link. Anyone who joins through it is credited to you.
                    </p>
                  </div>

                  {affiliate ? (
                    <>
                      <div className="flex items-center gap-2 rounded-[6px] border border-[#444] bg-surface-3 px-4 py-3">
                        <span className="min-w-0 flex-1 truncate text-[16px] text-fg">{loginUrl}/r/{affiliate.code}</span>
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard.writeText(`${window.location.origin}/r/${affiliate.code}`);
                            flash("Link copied");
                          }}
                          className="shrink-0 rounded-[4px] border border-[#444] px-3 py-1.5 text-[14px] font-bold text-fg hover:border-[#666]"
                        >
                          Copy
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="rounded-[10px] border border-[#444] p-5">
                          <p className="text-[28px] font-bold text-fg">{affiliate.clicks}</p>
                          <p className="mt-1 text-[14px] text-[#909090]">Clicks</p>
                        </div>
                        <div className="rounded-[10px] border border-[#444] p-5">
                          <p className="text-[28px] font-bold text-fg">{affiliate.referrals}</p>
                          <p className="mt-1 text-[14px] text-[#909090]">Signups</p>
                        </div>
                      </div>
                    </>
                  ) : (
                    <p className="text-[16px] text-[#909090]">Loading…</p>
                  )}
                </div>
              )}

              {tab === "Community" && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-[23px] font-bold text-fg">Community</h2>
                  </div>

                  <section>
                    <p className="text-[16px] font-bold text-fg">Categories</p>
                    <p className="mt-1 text-[16px] text-mut">
                      Organize posts with categories. They become the pills above the feed.
                    </p>

                    <div className="mt-4 flex items-end gap-2">
                      <div className="w-16">
                        <p className="mb-1 text-[13px] text-[#909090]">Emoji</p>
                        <input
                          value={categoryEmoji}
                          onChange={(event) => setCategoryEmoji(event.target.value.slice(0, 4))}
                          placeholder="📢"
                          className="h-10 w-full rounded-[6px] border border-[#444] bg-surface-3 text-center text-[14px] text-fg outline-none focus:border-[#777]"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="mb-1 text-[13px] text-[#909090]">Name</p>
                        <input
                          value={categoryName}
                          onChange={(event) => setCategoryName(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") void addCategory();
                          }}
                          className="h-10 w-full rounded-[6px] border border-[#444] bg-surface-3 px-3 text-[14px] text-fg outline-none focus:border-[#777]"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => void addCategory()}
                        disabled={categoryBusy || !categoryName.trim()}
                        className="flex h-10 shrink-0 items-center rounded-[6px] bg-accent px-4 text-[13px] font-bold uppercase text-ink disabled:opacity-50"
                      >
                        Add
                      </button>
                    </div>

                    <div className="mt-4 divide-y divide-[#444] rounded-[6px] border border-[#444]">
                      {categories.length === 0 ? (
                        <p className="px-4 py-6 text-center text-[14px] text-[#909090]">No categories yet.</p>
                      ) : (
                        categories.map((item) => (
                          <div key={item.id} className="flex items-center gap-3 px-4 py-3">
                            <span className="w-6 text-center text-[16px]">{item.emoji ?? "•"}</span>
                            <span className="min-w-0 flex-1 truncate text-[16px] text-fg">{item.name}</span>
                            <button
                              type="button"
                              onClick={() => void removeCategory(item.id)}
                              className="text-[13px] text-[#909090] hover:text-danger"
                            >
                              Delete
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </section>

                  <section className="border-t border-[#444] pt-6">
                    <p className="text-[16px] font-bold text-fg">Rules</p>
                    <p className="mt-1 text-[16px] text-mut">Set guidelines for discussion.</p>
                  </section>
                </div>
              )}

              {tab === "Notifications" && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-[23px] font-bold text-fg">Notifications</h2>
                    <p className="mt-1 text-[16px] text-mut">Your notification settings for this group</p>
                  </div>
                  <NotificationPrefsForm communityId={community.id} isOwner />
                </div>
              )}

              {tab === "Dashboard" && (
                <div className="space-y-8">
                  <div>
                    <h2 className="text-[23px] font-bold text-fg">Overview</h2>
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      {[
                        { value: String(memberCount), label: "Member" },
                        { value: String(postCount), label: "Post" },
                        { value: `${setup.coverDone ? 1 : 0}/1`, label: "Cover" },
                        { value: `${Math.min(setup.invitesDone, 3)}/3`, label: "Invited" },
                      ].map((stat) => (
                        <div key={stat.label} className="rounded-[8px] border border-[#444] px-5 py-4">
                          <p className="text-[23px] font-bold text-fg">{stat.value}</p>
                          <p className="text-[13px] text-[#909090]">{stat.label}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-[#444] pt-6">
                    <p className="text-[16px] font-bold text-fg">Share your noorspace link</p>
                    <div className="mt-3 flex items-center gap-3">
                      <div className="flex h-12 min-w-0 flex-1 items-center rounded-[6px] border border-[#444] px-3">
                        <span className="truncate text-[16px] text-fg">{loginUrl}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void copy(loginUrl)}
                        className="flex h-12 items-center gap-2 rounded-[6px] bg-accent px-6 text-[14px] font-bold uppercase text-ink"
                      >
                        {copied ? <Check size={15} /> : null}
                        Copy
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {(error || status) && (
                <p className={`mt-6 text-[13px] ${error ? "text-danger" : "text-ok"}`}>{error || status}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
