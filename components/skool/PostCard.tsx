import Link from "next/link";
import { Download, Paperclip, Pin } from "lucide-react";
import PostActions from "./PostActions";
import PollBlock from "./PollBlock";
import RichText from "./RichText";
import { videoEmbedUrl } from "@/lib/video";
import {
  displayName,
  initialsFrom,
  levelForPoints,
  relativeTime,
  type CommunitySummary,
  type PostRow,
} from "@/lib/format";

type Props = {
  post: PostRow;
  community: CommunitySummary;
  viewerId?: string | null;
  canModerate?: boolean;
  variant?: "feed" | "detail";
};

export default function PostCard({ post, community, viewerId = null, canModerate = false, variant = "feed" }: Props) {
  const detail = variant === "detail";
  const level = levelForPoints(post.author?.xp_total ?? 0);
  const images = Array.isArray(post.image_urls) ? post.image_urls.filter(Boolean) : [];
  const embed = videoEmbedUrl(post.video_url);
  const uploadedVideo = Boolean(post.video_url && /\.(mp4|webm|mov|m4v)(\?|$)/i.test(post.video_url));
  const attachments = Array.isArray(post.attachments) ? post.attachments.filter(Boolean) : [];
  const pollOptions = post.poll?.options ?? [];
  const postHref = `/${community.slug}/${post.id}`;
  const authorHref = post.author?.username ? `/@${post.author.username}` : postHref;

  return (
    <article
      className={
        detail
          ? "overflow-hidden"
          : `overflow-hidden rounded-lg border bg-surface ${post.is_pinned ? "border-accent/50" : "border-white/[0.07]"}`
      }
    >
      <div className={detail ? "relative px-8 pb-2 pt-5" : "p-4 sm:p-5"}>
        <div className={detail ? "flex items-start gap-3 pr-24" : "flex items-start gap-3"}>
          <Link href={authorHref} className="relative shrink-0">
            <span className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-surface-3 text-sm font-medium text-white">
              {post.author?.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={post.author.avatar_url} alt="" className="h-full w-full object-cover" />
              ) : (
                initialsFrom(displayName(post.author))
              )}
            </span>
            <span className="absolute -bottom-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-surface bg-ink px-1 text-[10px] font-bold text-white">
              {level.level}
            </span>
          </Link>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <Link href={authorHref} className="text-[17px] font-medium leading-tight text-fg hover:underline">
                {displayName(post.author)}
              </Link>
              {post.is_pinned && (
                <span className="ml-auto flex items-center gap-1 text-[11px] font-semibold text-accent">
                  <Pin size={12} /> Pinned
                </span>
              )}
            </div>
            <p className="mt-0.5 flex items-center gap-1.5 text-[13px] text-dim">
              {relativeTime(post.created_at)}
              <span>•</span>
              <span className="truncate">
                {post.category?.emoji ? `${post.category.emoji} ` : ""}
                {post.category?.name ?? community.name}
              </span>
            </p>
          </div>
        </div>

        <Link href={postHref} className="mt-4 flex items-start gap-2">
          {post.unread && <span className="mt-[9px] h-2 w-2 shrink-0 rounded-full bg-link" aria-label="Unread" />}
          <span className="min-w-0 flex-1">
            {post.title && (
              <h3
                className={
                  detail
                    ? "text-[23px] font-bold leading-[34px] text-fg"
                    : "text-[21px] font-medium leading-tight text-fg"
                }
              >
                {post.title}
              </h3>
            )}
            <p className="sk-clamp-3 whitespace-pre-wrap text-[16px] leading-[26px] text-fg/90">
              <RichText text={post.content.replace(/\n{2,}/g, "\n")} />
            </p>
          </span>
        </Link>

        {images.length > 0 && (
          <Link href={postHref} className={`mt-3 grid gap-2 ${images.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
            {images.slice(0, 4).map((src, index) => (
              <span
                key={src}
                className={`block overflow-hidden rounded-lg bg-surface-3 ${images.length > 1 ? "aspect-square" : "aspect-[4/3]"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={src}
                  alt=""
                  loading={index === 0 ? "eager" : "lazy"}
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </span>
            ))}
          </Link>
        )}

        {embed && (
          <div className="mt-3 overflow-hidden rounded-lg border border-white/10 bg-black">
            <div className="aspect-video w-full">
              <iframe
                src={embed}
                title={post.title ?? "Video"}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
          </div>
        )}

        {uploadedVideo && post.video_url && (
          <div className="mt-3 aspect-video w-full overflow-hidden rounded-lg border border-white/10 bg-black">
            <video src={post.video_url} controls playsInline preload="metadata" className="h-full w-full object-contain" />
          </div>
        )}

        {!embed && !uploadedVideo && post.video_url && (
          <a
            href={post.video_url}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-[13px] text-link hover:border-white/25"
          >
            🎬 Watch video
          </a>
        )}

        {pollOptions.length > 0 && (
          <PollBlock
            postId={post.id}
            options={pollOptions}
            counts={post.pollCounts ?? {}}
            initialVote={post.myVote ?? null}
          />
        )}

        {attachments.length > 0 && (
          <div className="mt-3 space-y-1.5">
            {attachments.map((file) => (
              <a
                key={file.url}
                href={file.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-[13px] text-fg hover:border-white/25"
              >
                <Paperclip size={13} className="shrink-0 text-mut" />
                <span className="min-w-0 flex-1 truncate">{file.name}</span>
                <span className="shrink-0 text-[11px] text-dim">
                  {file.size ? `${Math.max(1, Math.round(file.size / 1024))} KB` : ""}
                </span>
                <Download size={13} className="shrink-0 text-dim" />
              </a>
            ))}
          </div>
        )}

        <PostActions
          postId={post.id}
          slug={community.slug}
          likes={post.likes_count ?? 0}
          comments={post.comments_count ?? 0}
          isAuthor={Boolean(viewerId && post.author_id === viewerId)}
          canModerate={canModerate}
          isPinned={post.is_pinned}
          content={post.content}
          title={post.title ?? null}
          images={images}
          videoUrl={post.video_url ?? null}
          poll={pollOptions}
          attachments={attachments}
          commenters={post.commenters ?? []}
          lastCommentAt={post.last_comment_at ?? null}
          variant={variant}
        />
      </div>
    </article>
  );
}
