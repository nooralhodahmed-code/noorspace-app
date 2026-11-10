"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, X } from "lucide-react";
import Cropper from "react-easy-crop";
import { createClient } from "@/utils/supabase/client";
import { COURSE_ACCESS_OPTIONS, COURSE_LEVELS, type CourseAccessMode } from "@/lib/courses";

const NAME_MAX = 50;
const DESCRIPTION_MAX = 500;
const COVER_WIDTH = 1460;
const COVER_HEIGHT = 752;

type CropArea = { x: number; y: number; width: number; height: number };

async function cropToCoverBlob(src: string, area: CropArea) {
  const image = await new Promise<HTMLImageElement | null>((resolve) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = () => resolve(null);
    element.src = src;
  });
  if (!image) return null;

  const canvas = document.createElement("canvas");
  canvas.width = COVER_WIDTH;
  canvas.height = COVER_HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, COVER_WIDTH, COVER_HEIGHT);

  return new Promise<Blob | null>((resolve) => canvas.toBlob((blob) => resolve(blob), "image/jpeg", 0.92));
}

function FloatingLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="pointer-events-none absolute left-[11px] top-0 z-10 -translate-y-1/2 bg-surface px-1 text-[13px] leading-[13px] text-mut">
      {children}
    </span>
  );
}

function SkoolField({
  label,
  value,
  onChange,
  maxLength,
  multiline,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  maxLength: number;
  multiline?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  const floated = multiline || focused || value.length > 0;

  return (
    <div>
      <div className={`relative rounded-[4px] border-[0.8px] ${focused ? "border-fg" : "border-line"}`}>
        <span
          className={`pointer-events-none absolute left-[11px] z-10 bg-surface px-1 text-mut ${
            floated ? "top-0 -translate-y-1/2 text-[13px] leading-[13px]" : "top-1/2 -translate-y-1/2 text-[16px]"
          }`}
        >
          {label}
        </span>
        {multiline ? (
          <textarea
            value={value}
            onChange={(event) => onChange(event.target.value.slice(0, maxLength))}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            aria-label={label}
            className="block h-[104px] w-full resize-none bg-transparent px-[14px] py-3 text-[16px] leading-6 text-fg outline-none"
          />
        ) : (
          <input
            value={value}
            onChange={(event) => onChange(event.target.value.slice(0, maxLength))}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            aria-label={label}
            className="h-[52px] w-full bg-transparent px-[14px] text-[16px] text-fg outline-none"
          />
        )}
      </div>
      <div className="pt-2 text-right text-[13px] leading-[19.5px] text-mut">
        {value.length} / {maxLength}
      </div>
    </div>
  );
}

function ModeField({
  label,
  value,
  onChange,
  prefix,
  min = 0,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  prefix?: string;
  min?: number;
}) {
  const [focused, setFocused] = useState(false);
  const floated = focused || value.length > 0;

  return (
    <div
      className={`relative mt-6 flex h-[52px] items-center rounded-[4px] ${
        focused ? "border-2 border-fg" : "border-[0.8px] border-line"
      }`}
    >
      <span
        className={`pointer-events-none absolute left-[11px] z-10 bg-surface px-1 text-mut ${
          floated ? "top-0 -translate-y-1/2 text-[13px] leading-[13px]" : "top-1/2 -translate-y-1/2 text-[16px]"
        }`}
      >
        {label}
      </span>
      {prefix && <span className="pl-[14px] text-[16px] text-mut">{prefix}</span>}
      <input
        aria-label={label}
        type="number"
        min={min}
        step={1}
        autoFocus
        value={value}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(event) => onChange(event.target.value.replace(/[^0-9]/g, "").slice(0, 7))}
        className={`h-full w-full bg-transparent text-[16px] text-fg outline-none ${
          prefix ? "pl-2 pr-[14px]" : "px-[14px]"
        }`}
      />
    </div>
  );
}

export type EditableCourse = {
  id: string;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  status: string | null;
  access_mode: CourseAccessMode | null;
  unlock_level: number | null;
  unlock_days: number | null;
  price_egp: number | null;
};

export default function CoursePanel({
  communityId,
  course = null,
  onClose,
}: {
  communityId: string;
  course?: EditableCourse | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(course?.title ?? "");
  const [description, setDescription] = useState(course?.description ?? "");
  const [coverUrl, setCoverUrl] = useState<string | null>(course?.thumbnail_url ?? null);
  const [published, setPublished] = useState(course ? course.status === "published" : true);
  const [mode, setMode] = useState<CourseAccessMode>(course?.access_mode ?? "open");
  const [unlockLevel, setUnlockLevel] = useState(course?.unlock_level ?? 1);
  const [unlockDays, setUnlockDays] = useState(course?.unlock_days != null ? String(course.unlock_days) : "");
  const [price, setPrice] = useState(course?.price_egp != null ? String(course.price_egp) : "");
  const [levelOpen, setLevelOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [cropArea, setCropArea] = useState<CropArea | null>(null);

  const priceValue = Number.parseInt(price, 10);
  const daysValue = Number.parseInt(unlockDays, 10);
  const modeValid =
    mode !== "buy" ? true : Number.isFinite(priceValue) && priceValue > 0;
  const daysValid = mode !== "time" ? true : Number.isFinite(daysValue) && daysValue >= 0;

  const close = () => {
    setCropSrc(null);
    onClose();
  };
  const uploadCover = async (blob: Blob) => {
    setUploading(true);
    setError("");
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setUploading(false);
      setError("You must be signed in.");
      return;
    }

    const path = `${communityId}/${user.id}/course-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
    const { error: uploadError } = await supabase.storage.from("post-images").upload(path, blob, {
      upsert: false,
      contentType: "image/jpeg",
    });
    setUploading(false);
    if (uploadError) {
      setError(`Upload failed: ${uploadError.message}`);
      return;
    }
    setCoverUrl(supabase.storage.from("post-images").getPublicUrl(path).data.publicUrl);
    setCropSrc(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCropArea(null);
  };

  const pickCover = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      setCropSrc(String(reader.result));
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setCropArea(null);
    };
    reader.readAsDataURL(file);
  };

  const cancelCrop = () => {
    setCropSrc(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCropArea(null);
  };

  useEffect(() => {
    if (!cropSrc) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setCropSrc(null);
        setCrop({ x: 0, y: 0 });
        setZoom(1);
        setCropArea(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cropSrc]);

  const saveCrop = async () => {
    if (!cropSrc || !cropArea) return;
    const blob = await cropToCoverBlob(cropSrc, cropArea);
    if (!blob) {
      setError("Could not read that image.");
      return;
    }
    await uploadCover(blob);
  };

  const submit = async () => {
    if (!title.trim() || !modeValid || !daysValid) return;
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

    const payload = {
      title: title.trim(),
      description: description.trim() || null,
      thumbnail_url: coverUrl,
      status: (published ? "published" : "draft") as "published" | "draft",
      access_mode: mode,
      unlock_level: mode === "level" ? unlockLevel : null,
      unlock_days: mode === "time" ? daysValue : null,
      price_egp: mode === "buy" ? priceValue : null,
    };

    if (course) {
      const { error: updateError } = await supabase.from("courses").update(payload).eq("id", course.id);
      setSaving(false);
      if (updateError) {
        setError(updateError.message);
        return;
      }
      router.refresh();
      onClose();
      return;
    }

    const { data: highest } = await supabase
      .from("courses")
      .select("sort_index")
      .eq("community_id", communityId)
      .eq("is_deleted", false)
      .order("sort_index", { ascending: false, nullsFirst: false })
      .limit(1)
      .maybeSingle();

    const { data, error: insertError } = await supabase
      .from("courses")
      .insert({
        ...payload,
        community_id: communityId,
        creator_id: user.id,
        sort_index: ((highest as { sort_index: number | null } | null)?.sort_index ?? -1) + 1,
      })
      .select("id")
      .single();

    setSaving(false);

    if (insertError || !data) {
      setError(insertError?.message ?? "Could not create the course.");
      return;
    }

    const id = (data as { id: string }).id;
    onClose();
    router.push(`./classroom/${id}` as never);
    router.refresh();
  };

  const canSubmit = Boolean(title.trim()) && modeValid && daysValid && !saving && !uploading;

  return (
    <>
        <div className="fixed inset-0 z-[80] overflow-y-auto bg-black/40">
          <div className="mx-auto mb-10 mt-3 w-[800px] max-w-[calc(100vw-2rem)] rounded-[10px] border-[0.8px] border-line bg-surface p-8">
            <div className="flex h-[34.5px] items-center justify-between">
              <h2 className="text-[23px] font-bold leading-[34.5px] text-fg">{course ? "Edit course" : "Add course"}</h2>
            </div>

            <div className="mt-[15.5px]">
              <div className="flex">
                <div className="w-full">
                  <SkoolField label="Course name" value={title} onChange={setTitle} maxLength={NAME_MAX} />
                </div>
              </div>

              <div className="pt-4">
                <SkoolField
                  label="Course description"
                  value={description}
                  onChange={setDescription}
                  maxLength={DESCRIPTION_MAX}
                  multiline
                />
              </div>

              <div
                role="radiogroup"
                aria-label="Course access"
                className="mt-6 flex overflow-hidden rounded-[4px] border-[0.8px] border-line"
              >
                {COURSE_ACCESS_OPTIONS.map((option) => {
                  const selected = option.mode === mode;
                  const locked = Boolean(option.comingSoon);
                  return (
                    <button
                      key={option.mode}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-disabled={locked || undefined}
                      disabled={locked}
                      onClick={() => setMode(option.mode)}
                      className={`group flex-1 basis-0 px-[10px] py-4 text-left ${
                        locked
                          ? "relative cursor-not-allowed bg-ink"
                          : selected
                            ? "cursor-pointer rounded-[4px] bg-surface"
                            : "cursor-pointer bg-ink"
                      }`}
                    >
                      {locked && (
                        <span className="absolute right-1.5 top-0 flex h-4 items-center rounded-[4px] bg-[#f8d481] px-2 text-[10px] font-bold uppercase leading-none tracking-wide text-[#202124]">
                          Coming soon
                        </span>
                      )}
                      <span className="flex h-6 items-center">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                            selected
                              ? "border-[#2e6ef5]"
                              : locked
                                ? "border-mut opacity-50"
                                : "border-mut group-hover:border-[#c6c6c6]"
                          }`}
                        >
                          <span
                            className={`block h-3 w-3 rounded-full transition-colors ${
                              selected
                                ? "bg-[#2e6ef5]"
                                : locked
                                  ? "bg-transparent"
                                  : "bg-transparent group-hover:bg-[#c6c6c6]"
                            }`}
                          />
                        </span>
                        <span className={`ml-2 truncate text-[16px] ${locked ? "text-mut" : "text-fg"}`}>
                          {option.title}
                        </span>
                      </span>
                      <span className={`mt-[13px] block text-[13px] leading-[19.5px] ${locked ? "text-mut" : "text-fg"}`}>
                        {option.description}
                      </span>
                    </button>
                  );
                })}
              </div>

              {mode === "level" && (
                <div className="relative mt-6">
                  <div className="relative h-[52px] rounded-[4px] border-[0.8px] border-line">
                    <FloatingLabel>Access starts at level</FloatingLabel>
                    <button
                      type="button"
                      onClick={() => setLevelOpen((current) => !current)}
                      aria-haspopup="listbox"
                      aria-expanded={levelOpen}
                      aria-label="Access starts at level"
                      className="flex h-full w-full cursor-pointer items-center justify-between px-[14px] text-left text-[16px] text-fg"
                    >
                      {unlockLevel}
                      <ChevronDown size={12} className="text-mut" />
                    </button>
                  </div>

                  {levelOpen && (
                    <>
                      <div className="fixed inset-0 z-20" onClick={() => setLevelOpen(false)} />
                      <div
                        role="listbox"
                        aria-label="Access starts at level"
                        className="absolute left-0 top-[56px] z-30 flex max-h-[234px] w-[367px] flex-col overflow-y-auto rounded-[10px] bg-surface py-4 shadow-[0_1px_2px_rgba(60,64,67,0.32),0_2px_6px_rgba(60,64,67,0.15),0_1px_8px_rgba(0,0,0,0.1)]"
                      >
                        {COURSE_LEVELS.map((level) => (
                          <button
                            key={level}
                            type="button"
                            role="option"
                            aria-selected={level === unlockLevel}
                            onClick={() => {
                              setUnlockLevel(level);
                              setLevelOpen(false);
                            }}
                            className={`flex h-[26px] shrink-0 cursor-pointer items-center px-[15px] text-[16px] font-bold ${
                              level === unlockLevel ? "bg-[#fae3ac] text-[#202124]" : "text-fg hover:bg-raise"
                            }`}
                          >
                            {level}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}

              {mode === "buy" && (
                <ModeField
                  label="One-time purchase price"
                  prefix="EGP"
                  value={price}
                  onChange={setPrice}
                  min={1}
                />
              )}

              {mode === "time" && (
                <ModeField label="Access starts at day" value={unlockDays} onChange={setUnlockDays} min={0} />
              )}

              {mode === "private" && (
                <p className="mt-6 text-[13px] leading-[19.5px] text-fg">
                  Members get access when you add them from the course page: open the course, then use
                  &ldquo;Members with access&rdquo;.
                </p>
              )}

              {error && <p className="mt-3 text-[13px] text-danger">{error}</p>}

              <div className="mt-6 flex gap-4">
                <div className="group relative h-[188px] w-[365px] shrink-0 overflow-hidden rounded-[10px] bg-raise">
                  {coverUrl ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={coverUrl} alt="Course cover" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setCoverUrl(null)}
                        aria-label="Remove cover"
                        className="absolute right-2 top-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition-opacity hover:bg-black/80 focus-visible:opacity-100 group-hover:opacity-100"
                      >
                        <X size={15} />
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="flex h-full w-full cursor-pointer items-center justify-center text-[16px] text-link"
                    >
                      {uploading ? "Uploading..." : "Upload"}
                    </button>
                  )}
                </div>

                <div className="w-[129.5px] shrink-0">
                  <div className="text-[16px] font-bold text-fg">Cover</div>
                  <div className="text-[13px] leading-[19.5px] text-mut">1460 x 752 px</div>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    disabled={uploading}
                    className="mt-[16.5px] flex h-12 w-[129.5px] cursor-pointer items-center justify-center rounded-[4px] border-[0.8px] border-line bg-surface text-[16px] font-bold text-mut hover:text-fg"
                  >
                    Change
                  </button>
                </div>
              </div>

              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (file) pickCover(file);
                }}
              />
            </div>

            <div className="mt-8 flex h-12 items-center justify-between">
              <button
                type="button"
                onClick={() => setPublished((current) => !current)}
                aria-pressed={published}
                className="flex h-[26px] cursor-pointer items-center gap-4"
              >
                <span
                  className={`text-[16px] font-bold transition-colors duration-200 ${published ? "text-[#009e5d]" : "text-mut"}`}
                >
                  Published
                </span>
                <span className="relative block h-[26px] w-[52px]">
                  <span
                    className={`absolute left-0 top-[3px] h-5 w-11 rounded-full transition-colors duration-200 ${
                      published ? "bg-[#009e5d]/30" : "bg-line"
                    }`}
                  />
                  <span
                    className={`absolute top-0 h-[26px] w-[26px] rounded-full transition-[left,background-color] duration-200 ease-out ${
                      published ? "left-[26px] bg-[#009e5d]" : "left-0 bg-mut"
                    }`}
                  />
                </span>
              </button>

              <div className="flex items-center">
                <button
                  type="button"
                  onClick={close}
                  className="h-12 cursor-pointer rounded-[4px] px-8 text-[16px] font-bold text-mut hover:text-fg"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => void submit()}
                  disabled={!canSubmit}
                  className={`h-12 rounded-[4px] px-8 text-[16px] font-bold ${
                    canSubmit ? "cursor-pointer bg-accent text-ink" : "cursor-not-allowed bg-line text-mut"
                  }`}
                >
                  {course ? "Save" : "Add"}
                </button>
              </div>
            </div>
          </div>
        </div>

      {cropSrc && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/65" onClick={cancelCrop} />
          <div className="relative w-[454px] max-w-full rounded-[10px] border-[0.8px] border-line bg-surface p-8">
            <button
              type="button"
              onClick={cancelCrop}
              aria-label="Close"
              className="absolute right-3 top-3 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-mut hover:bg-raise hover:text-fg"
            >
              <X size={18} />
            </button>

            <div className="text-center text-[23px] font-bold leading-[34.5px] text-fg">Crop new cover photo</div>

            <div className="relative mt-[16.5px] h-[220px] overflow-hidden rounded-[10px] bg-black">
              <Cropper
                image={cropSrc}
                crop={crop}
                zoom={zoom}
                aspect={COVER_WIDTH / COVER_HEIGHT}
                objectFit="cover"
                showGrid={false}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={(_area, areaPixels) => setCropArea(areaPixels)}
              />
            </div>

            <button
              type="button"
              onClick={() => void saveCrop()}
              disabled={uploading || !cropArea}
              className="mt-8 flex h-12 w-full cursor-pointer items-center justify-center rounded-[4px] bg-[#f8d481] px-8 text-[16px] font-bold uppercase text-[#202124] hover:bg-[#f1d07c] disabled:cursor-not-allowed"
            >
              Save
            </button>

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="mt-4 flex h-6 w-full cursor-pointer items-center justify-center text-[16px] text-fg"
            >
              Or, <span className="text-link">upload a different photo</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}

