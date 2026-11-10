"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { EditorContent } from "@tiptap/react";
import { Editor, Node } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import { all, createLowlight } from "lowlight";
import { ChevronDown, Link2, UploadCloud, X } from "lucide-react";
import EditorIcon, { type EditorIconName } from "./EditorIcon";
import { MENU_SHADOW } from "./SkoolMenu";
import { createClient } from "@/utils/supabase/client";

/* Skool's page editor (the pencil inside a course), measured on skool.com/<group>/classroom/<course>:
   - card 725 wide, white, radius 10, `0.8px #e4e4e4`
   - toolbar **sticky** (`top: 64px`, `z-index: 2`), `padding 8`, bg `#f8f7f5`, radius `10px 10px 0 0`,
     `1px #e4e4e4` top border â†’ 56.8 tall; a 40-tall row of **40x40 radius-50% buttons** (`#909090`, hover
     ink) with **20px** filled glyphs for H1-H4/Image/Link/Add video and **24px** for the text tools, and
     **1x40 `#e4e4e4` dividers with `margin 0 7px`** after H4, after inline code and after code block
   - body `padding 24` â†’ 675.4: title `23px/700` lh 34.5 (placeholder `Title`), then the Tiptap surface at
     `16px/1.5` with `padding 16px 0 32px`
   - footer 48 tall `space-between`: `ADD` (101.2x48, radius 4, `0.8px`, `16px/700 #909090`, `0 14px`, 12px
     chevron), `Published` (16/700 `#009e5d`, 52x26 switch), `CANCEL` (`0 32px`) and `SAVE` (radius 4).
     The ADD menu opens **4px under the button, left-flush** (Popper `bottom` with flip): 186 wide,
     `padding 16px 0`, radius 10, rows 52 at `14px 15px` `16px/700`; its height is clamped to the room on
     that side and it scrolls (`max-height 205` on a 637 viewport), never pushed off-screen. The course
     page keeps **192px** of trailing space under the card (Skool measured 192 below its card), which is
     what gives the menu the room to open downward instead of flipping above the button.
   Content typography is Skool's `.skool-editor2` sheet, mirrored by `.sk-page-content` in globals.css. */

const VideoNode = Node.create({
  name: "video",
  group: "block",
  atom: true,
  addAttributes: () => ({ src: { default: null }, file: { default: false } }),
  parseHTML: () => [
    {
      tag: "div[data-video]",
      getAttrs: (element: HTMLElement) => ({
        src: element.querySelector("iframe,video")?.getAttribute("src") ?? null,
        file: Boolean(element.querySelector("video")),
      }),
    },
  ],
  renderHTML: ({ HTMLAttributes }) =>
    HTMLAttributes.file
      ? [
          "div",
          { "data-video": "", class: "sk-video" },
          ["video", { src: HTMLAttributes.src, controls: "true", playsinline: "true" }],
        ]
      : [
          "div",
          { "data-video": "", class: "sk-video" },
          [
            "iframe",
            {
              src: HTMLAttributes.src,
              frameborder: "0",
              allow: "autoplay; fullscreen; picture-in-picture",
              allowfullscreen: "true",
            },
          ],
        ],
});

const lowlight = createLowlight(all);

type HastNode = {
  type: string;
  value?: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
};

function hastToHtml(node: HastNode): string {
  if (node.type === "text") return (node.value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const children = (node.children ?? []).map(hastToHtml).join("");
  if (node.type !== "element" || !node.tagName) return children;
  const classes = node.properties?.className;
  const classAttr = classes ? ` class="${Array.isArray(classes) ? classes.join(" ") : String(classes)}"` : "";
  return `<${node.tagName}${classAttr}>${children}</${node.tagName}>`;
}

/* Tiptap keeps the lowlight result as a decoration, so the saved HTML would lose its colours.
   Re-run the highlighter over every code block before writing the page to the database. */
function withHighlightedCode(html: string) {
  if (typeof window === "undefined") return html;
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("pre code").forEach((block) => {
    const language = block.className.match(/language-([\w+-]+)/)?.[1] ?? "javascript";
    try {
      block.innerHTML = hastToHtml(lowlight.highlight(language, block.textContent ?? "") as unknown as HastNode);
      block.classList.add("hljs");
    } catch {
      block.innerHTML = hastToHtml(lowlight.highlight("javascript", block.textContent ?? "") as unknown as HastNode);
    }
  });
  return doc.body.innerHTML;
}

function embedUrl(url: string) {
  const clean = url.trim();
  if (clean.includes("youtu.be")) return `https://www.youtube.com/embed/${clean.split("/").pop()?.split("?")[0]}`;
  if (clean.includes("youtube.com")) return `https://www.youtube.com/embed/${new URL(clean).searchParams.get("v") ?? ""}`;
  if (clean.includes("vimeo.com")) return `https://player.vimeo.com/video/${clean.split("/").filter(Boolean).pop()?.split("?")[0]}`;
  if (clean.includes("loom.com")) return `https://www.loom.com/embed/${clean.split("/").filter(Boolean).pop()?.split("?")[0]}`;
  return clean;
}

/* ADD menu: four rows of 44 with `padding 12px 0` = 200 tall, so the whole list fits and never
   scrolls; the panel still clamps to the room it has on a short viewport. */
const ADD_MENU_ITEMS = ["Add resource link", "Add resource file", "Add transcript", "Pin community post"];
const ADD_MENU_H = 200;

type Props = {
  communityId: string;
  backHref: string;
  lesson: { id: string; title: string; content: string | null; status: string | null };
};

function Divider() {
  return <span className="mx-[7px] h-10 w-px shrink-0 bg-line" />;
}

function ToolButton({
  name,
  label,
  size,
  active,
  onClick,
}: {
  name: EditorIconName;
  label: string;
  size: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${
        active ? "bg-raise text-fg" : "text-mut hover:bg-raise hover:text-fg"
      }`}
    >
      <EditorIcon name={name} size={size} />
    </button>
  );
}

export default function CoursePageEditor({ communityId, backHref, lesson }: Props) {
  const router = useRouter();
  const imageRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState(lesson.title);
  const [published, setPublished] = useState(lesson.status !== "draft");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [urlPrompt, setUrlPrompt] = useState<null | "link" | "video" | "resource" | "post">(null);
  const [addOpen, setAddOpen] = useState(false);
  const [addClosing, setAddClosing] = useState(false);
  const [addBox, setAddBox] = useState<{ up: boolean; maxH: number }>({ up: false, maxH: 240 });
  const addBtnRef = useRef<HTMLButtonElement>(null);
  const addCloseTimer = useRef<number | null>(null);
  const resourceRef = useRef<HTMLInputElement>(null);
  const transcriptRef = useRef<HTMLInputElement>(null);
  const [urlValue, setUrlValue] = useState("");

  const closeAddMenu = () => {
    if (!addOpen) return;
    setAddClosing(true);
    if (addCloseTimer.current) window.clearTimeout(addCloseTimer.current);
    addCloseTimer.current = window.setTimeout(() => {
      setAddOpen(false);
      setAddClosing(false);
    }, 110);
  };

  useEffect(() => () => {
    if (addCloseTimer.current) window.clearTimeout(addCloseTimer.current);
  }, []);

  const [editor, setEditor] = useState<Editor | null>(null);

  useEffect(() => {
    const instance = new Editor({
      extensions: [
        StarterKit.configure({ heading: { levels: [1, 2, 3, 4] }, link: false, codeBlock: false }),
        CodeBlockLowlight.configure({ lowlight, defaultLanguage: "javascript" }),
        Image.configure({ inline: false, allowBase64: false }),
        Link.configure({ openOnClick: false, HTMLAttributes: { class: "link" } }),
        VideoNode,
      ],
      content: lesson.content ?? "<p></p>",
      editorProps: { attributes: { class: "skool-editor2 sk-page-content" } },
      onUpdate: () => setDirty(true),
    });
    // Tiptap's editor is a DOM-bound instance created after mount — this is the documented way to hold it.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEditor(instance);
    return () => instance.destroy();
  }, [lesson.content]);

  const uploadImage = async (file: File) => {
    if (!editor) return;
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const ext = (file.name.split(".").pop() || "png").toLowerCase();
    const path = `${communityId}/${user.id}/page-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error: uploadError } = await supabase.storage.from("post-images").upload(path, file, { upsert: false });
    if (uploadError) {
      setError(uploadError.message);
      return;
    }
    editor
      .chain()
      .focus()
      .insertContent([{ type: "image", attrs: { src: supabase.storage.from("post-images").getPublicUrl(path).data.publicUrl } }, { type: "paragraph" }])
      .run();
    setDirty(true);
  };

  const uploadVideoFile = async (file: File) => {
    if (!editor) return;
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const ext = (file.name.split(".").pop() || "mp4").toLowerCase();
    const path = `${communityId}/${user.id}/video-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error: uploadError } = await supabase.storage.from("post-images").upload(path, file, { upsert: false });
    if (uploadError) {
      setError(uploadError.message);
      return;
    }
    editor
      .chain()
      .focus()
      .insertContent([
        { type: "video", attrs: { src: supabase.storage.from("post-images").getPublicUrl(path).data.publicUrl, file: true } },
        { type: "paragraph" },
      ])
      .run();
    setUrlPrompt(null);
    setDirty(true);
  };

  const save = async () => {
    if (!editor) return;
    setSaving(true);
    setError("");
    const supabase = createClient();
    const { error: updateError } = await supabase
      .from("lessons")
      .update({
        title: title.trim() || "Untitled",
        content: withHighlightedCode(editor.getHTML()),
        status: published ? "published" : "draft",
      })
      .eq("id", lesson.id);
    setSaving(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    router.push(backHref);
    router.refresh();
  };

  const activeOf = (name: EditorIconName) => {
    if (!editor) return false;
    switch (name) {
      case "h1":
      case "h2":
      case "h3":
      case "h4":
        return editor.isActive("heading", { level: Number(name[1]) });
      case "bold":
        return editor.isActive("bold");
      case "italic":
        return editor.isActive("italic");
      case "strike":
        return editor.isActive("strike");
      case "code":
        return editor.isActive("code");
      case "bullet":
        return editor.isActive("bulletList");
      case "numbered":
        return editor.isActive("orderedList");
      case "quote":
        return editor.isActive("blockquote");
      case "codeBlock":
        return editor.isActive("codeBlock");
      case "link":
        return editor.isActive("link");
      default:
        return false;
    }
  };

  const insertResource = (href: string, label: string) => {
    if (!editor) return;
    const safeHref = href.replace(/"/g, "&quot;");
    const safeLabel = label.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    editor
      .chain()
      .focus("end")
      .insertContent(`<p><a class="link" href="${safeHref}" target="_blank" rel="noopener noreferrer nofollow">${safeLabel}</a></p>`)
      .run();
    setDirty(true);
  };

  const uploadResource = async (file: File, transcript = false) => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const ext = (file.name.split(".").pop() || "bin").toLowerCase();
    const path = `${communityId}/${user.id}/${transcript ? "transcript" : "resource"}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error: uploadError } = await supabase.storage.from("post-images").upload(path, file, { upsert: false });
    if (uploadError) {
      setError(uploadError.message);
      return;
    }
    insertResource(
      supabase.storage.from("post-images").getPublicUrl(path).data.publicUrl,
      transcript ? `Transcript — ${file.name}` : file.name
    );
  };

  const pickResource = () => resourceRef.current?.click();
  const pickTranscript = () => transcriptRef.current?.click();

  const submitUrl = () => {
    if (!editor || !urlPrompt) return;
    const value = urlValue.trim();
    if (!value) return;
    if (urlPrompt === "link") {
      editor.chain().focus().extendMarkRange("link").setLink({ href: value }).run();
    } else if (urlPrompt === "resource") {
      insertResource(value, value);
    } else if (urlPrompt === "post") {
      insertResource(value, `Pinned post — ${value}`);
    } else {
      editor.chain().focus().insertContent([{ type: "video", attrs: { src: embedUrl(value) } }, { type: "paragraph" }]).run();
    }
    setUrlPrompt(null);
    setUrlValue("");
    setDirty(true);
  };

  return (
    <div className="rounded-[10px] border-[0.8px] border-line bg-surface">
      <div className="sk-toolbar sticky top-16 z-[2] flex items-center rounded-t-[10px] border-t border-line p-2">
        <div className="flex h-10 w-full items-center overflow-x-auto">
          <ToolButton name="h1" label="Heading 1" size={20} active={activeOf("h1")} onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()} />
          <ToolButton name="h2" label="Heading 2" size={20} active={activeOf("h2")} onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()} />
          <ToolButton name="h3" label="Heading 3" size={20} active={activeOf("h3")} onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()} />
          <ToolButton name="h4" label="Heading 4" size={20} active={activeOf("h4")} onClick={() => editor?.chain().focus().toggleHeading({ level: 4 }).run()} />
          <Divider />
          <ToolButton name="bold" label="Bold" size={24} active={activeOf("bold")} onClick={() => editor?.chain().focus().toggleBold().run()} />
          <ToolButton name="italic" label="Italic" size={24} active={activeOf("italic")} onClick={() => editor?.chain().focus().toggleItalic().run()} />
          <ToolButton name="strike" label="Strikethrough" size={24} active={activeOf("strike")} onClick={() => editor?.chain().focus().toggleStrike().run()} />
          <ToolButton name="code" label="Inline code" size={24} active={activeOf("code")} onClick={() => editor?.chain().focus().toggleCode().run()} />
          <Divider />
          <ToolButton name="bullet" label="Bullet list" size={24} active={activeOf("bullet")} onClick={() => editor?.chain().focus().toggleBulletList().run()} />
          <ToolButton name="numbered" label="Numbered list" size={24} active={activeOf("numbered")} onClick={() => editor?.chain().focus().toggleOrderedList().run()} />
          <ToolButton name="quote" label="Blockquote" size={24} active={activeOf("quote")} onClick={() => editor?.chain().focus().toggleBlockquote().run()} />
          <ToolButton name="codeBlock" label="Code block" size={24} active={activeOf("codeBlock")} onClick={() => editor?.chain().focus().toggleCodeBlock().run()} />
          <Divider />
          <ToolButton name="image" label="Image" size={20} active={false} onClick={() => imageRef.current?.click()} />
          <ToolButton name="link" label="Link" size={20} active={activeOf("link")} onClick={() => setUrlPrompt("link")} />
          <ToolButton name="rule" label="Horizontal rule" size={24} active={false} onClick={() => editor?.chain().focus().setHorizontalRule().run()} />
          <ToolButton name="video" label="Add video" size={20} active={false} onClick={() => { setUrlPrompt("video"); setUrlValue(""); }} />
        </div>
        <input
          ref={imageRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void uploadImage(file);
          }}
        />
      </div>

      {(urlPrompt === "link" || urlPrompt === "resource" || urlPrompt === "post") && (
        <div className="flex items-center gap-2 border-b-[0.8px] border-line px-6 py-3">
          <input
            autoFocus
            value={urlValue}
            onChange={(event) => setUrlValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                submitUrl();
              }
              if (event.key === "Escape") {
                setUrlPrompt(null);
                setUrlValue("");
              }
            }}
            placeholder={urlPrompt === "post" ? "Community post link" : "Resource link"}
            aria-label="Link URL"
            className="h-11 flex-1 rounded-[4px] border-[0.8px] border-line bg-surface px-[14px] text-[16px] text-fg outline-none focus:border-fg"
          />
          <button
            type="button"
            onClick={() => {
              setUrlPrompt(null);
              setUrlValue("");
            }}
            className="h-11 cursor-pointer rounded-[4px] px-5 text-[16px] font-bold text-mut hover:text-fg"
          >
            Cancel
          </button>
          <button type="button" onClick={submitUrl} className="h-11 cursor-pointer rounded-[4px] bg-accent px-5 text-[16px] font-bold text-ink">
            Add
          </button>
        </div>
      )}

      {urlPrompt === "video" && (
        <div className="fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto bg-black/40 py-[231px]">
          <div className="relative w-[454px] max-w-[calc(100vw-2rem)] rounded-[10px] border-[0.8px] border-line bg-surface p-8 shadow-[0_1px_2px_rgba(60,64,67,0.32),0_2px_6px_rgba(60,64,67,0.15),0_1px_8px_rgba(0,0,0,0.1)]">
            <button
              type="button"
              aria-label="Close"
              onClick={() => setUrlPrompt(null)}
              className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full text-mut hover:text-fg"
            >
              <X size={16} />
            </button>

            <h2 className="text-[23px] font-bold leading-[34.5px] text-fg">Add a video</h2>

            <div className="mt-[15px]">
              <div className="flex h-[52px] items-center rounded-[4px] border-[0.8px] border-line pl-2 focus-within:border-fg">
                <Link2 size={17} className="shrink-0 text-mut" />
                <input
                  autoFocus
                  value={urlValue}
                  onChange={(event) => setUrlValue(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      submitUrl();
                    }
                    if (event.key === "Escape") setUrlPrompt(null);
                  }}
                  placeholder="YouTube, Loom, Vimeo, or Wistia link"
                  aria-label="Video URL"
                  className="h-full w-full bg-transparent px-2 text-[16px] text-fg outline-none placeholder:text-mut"
                />
              </div>

              <label className="mt-8 flex h-[163px] cursor-pointer flex-col items-center justify-center gap-1 rounded-[10px] border-2 border-dashed border-mut text-[16px] leading-6 text-fg">
                <UploadCloud size={40} className="text-mut" strokeWidth={1.4} />
                Drag and drop video here
                <span className="text-[#2e6ef5] underline underline-offset-2">or select file</span>
                <input
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (file) void uploadVideoFile(file);
                  }}
                />
              </label>
            </div>

            <div className="mt-8 flex h-12 items-center justify-end">
              <button type="button" onClick={() => setUrlPrompt(null)} className="h-12 cursor-pointer rounded-[4px] px-8 text-[16px] font-bold text-mut hover:text-fg">
                Cancel
              </button>
              <button
                type="button"
                onClick={submitUrl}
                disabled={!urlValue.trim()}
                className={`h-12 rounded-[4px] px-8 text-[16px] font-bold ${
                  urlValue.trim() ? "cursor-pointer bg-accent text-ink" : "cursor-not-allowed bg-line text-mut"
                }`}
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="p-6">
        <input
          value={title}
          onChange={(event) => {
            setTitle(event.target.value);
            setDirty(true);
          }}
          placeholder="Title"
          aria-label="Title"
          className="block w-full bg-transparent text-[23px] font-bold leading-[34.5px] text-fg outline-none placeholder:text-mut"
        />

        <EditorContent editor={editor} />

        {error && <p className="mt-2 text-[13px] text-danger">{error}</p>}

        <div className="mt-4 flex h-12 items-center justify-between">
          <div className="relative">
            <button
              ref={addBtnRef}
              type="button"
              aria-haspopup="menu"
              aria-expanded={addOpen}
              aria-label="Add"
              onClick={() => {
                if (addOpen) {
                  closeAddMenu();
                  return;
                }
                const rect = addBtnRef.current?.getBoundingClientRect();
                const gap = 4;
                const below = rect ? window.innerHeight - rect.bottom - gap - 8 : ADD_MENU_H;
                const above = rect ? rect.top - gap - 8 : ADD_MENU_H;
                const down = below >= ADD_MENU_H || below >= above;
                setAddBox({ up: !down, maxH: Math.max(120, Math.min(ADD_MENU_H, down ? below : above)) });
                setAddClosing(false);
                setAddOpen(true);
              }}
              className="flex h-12 items-center justify-between gap-1 rounded-[4px] border-[0.8px] border-line bg-surface px-[14px] text-[16px] font-bold text-mut hover:text-fg"
            >
              ADD
              <span className={`mx-3 flex transition-transform duration-150 ${addOpen ? "rotate-180" : ""}`}>
                <ChevronDown size={12} />
              </span>
            </button>

            {addOpen && (
              <>
                <div className="fixed inset-0 z-20" onClick={closeAddMenu} />
                <div
                  role="menu"
                  className={`absolute left-0 z-30 flex w-[186px] flex-col overflow-hidden rounded-[10px] bg-surface py-3 ${
                    addClosing ? "sk-menu-out" : "sk-menu-in"
                  }`}
                  style={{
                    boxShadow: MENU_SHADOW,
                    maxHeight: addBox.maxH,
                    top: addBox.up ? undefined : 52,
                    bottom: addBox.up ? 52 : undefined,
                    transformOrigin: `left ${addBox.up ? "bottom" : "top"}`,
                  }}
                >
                  {ADD_MENU_ITEMS.map((label) => (
                    <button
                      key={label}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        closeAddMenu();
                        setUrlValue("");
                        if (label === "Add resource link") setUrlPrompt("resource");
                        else if (label === "Add resource file") pickResource();
                        else if (label === "Add transcript") pickTranscript();
                        else setUrlPrompt("post");
                      }}
                      className="flex h-11 w-full shrink-0 items-center px-[15px] text-left text-[15px] font-bold text-fg transition-colors hover:bg-raise"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </>
            )}

            <input
              ref={resourceRef}
              type="file"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void uploadResource(file);
              }}
            />
            <input
              ref={transcriptRef}
              type="file"
              accept=".vtt,.srt,.txt"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void uploadResource(file, true);
              }}
            />
          </div>

          <div className="flex items-center">
            <button type="button" aria-pressed={published} onClick={() => setPublished((value) => !value)} className="flex h-[26px] items-center gap-4">
              <span className={`text-[16px] font-bold transition-colors duration-200 ${published ? "text-[#009e5d]" : "text-mut"}`}>
                Published
              </span>
              <span className="relative block h-[26px] w-[52px]">
                <span className={`absolute left-0 top-[3px] h-5 w-11 rounded-full transition-colors duration-200 ${published ? "bg-[#009e5d]/30" : "bg-line"}`} />
                <span className={`absolute top-0 h-[26px] w-[26px] rounded-full transition-[left,background-color] duration-200 ease-out ${published ? "left-[26px] bg-[#009e5d]" : "left-0 bg-mut"}`} />
              </span>
            </button>
            <button
              type="button"
              onClick={() => router.push(backHref)}
              className="flex h-12 items-center justify-center rounded-[4px] px-8 text-[16px] font-bold text-mut hover:text-fg"
            >
              CANCEL
            </button>
            <button
              type="button"
              onClick={() => void save()}
              disabled={saving || !dirty}
              className={`flex h-12 items-center justify-center rounded-[4px] px-8 text-[16px] font-bold ${
                saving || !dirty ? "cursor-not-allowed bg-line text-mut" : "cursor-pointer bg-accent text-ink"
              }`}
            >
              SAVE
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}











