import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import ModerationActions from "@/components/skool/ModerationActions";
import { getCommunityBySlug, getPublicProfiles, getViewer } from "@/lib/communities";
import { displayName, relativeTime } from "@/lib/format";

type Report = {
  id: string;
  target_type: "post" | "comment";
  target_id: string;
  reason: string;
  details: string | null;
  created_at: string;
  reporter_id: string;
};

export const metadata = { title: "Reports" };

export default async function ReportsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { community } = await getCommunityBySlug(slug);
  if (!community) notFound();

  const { supabase, user } = await getViewer();
  if (!user) redirect("/login");

  const { data: membership } = await supabase
    .from("memberships")
    .select("role")
    .eq("community_id", community.id)
    .eq("member_id", user.id)
    .maybeSingle();

  const canModerate =
    community.creator_id === user.id || ["owner", "admin"].includes((membership?.role as string) ?? "");
  if (!canModerate) notFound();

  const { data: reportRows } = await supabase
    .from("content_reports")
    .select("id, target_type, target_id, reason, details, created_at, reporter_id")
    .eq("status", "open")
    .order("created_at", { ascending: false })
    .limit(50);

  const reports = (reportRows ?? []) as Report[];
  const postIds = reports.filter((r) => r.target_type === "post").map((r) => r.target_id);
  const commentIds = reports.filter((r) => r.target_type === "comment").map((r) => r.target_id);

  const [{ data: posts }, { data: comments }] = await Promise.all([
    postIds.length
      ? supabase.from("posts").select("id, title, content, author_id, community_id").in("id", postIds)
      : Promise.resolve({
          data: [] as Array<{ id: string; title: string | null; content: string; author_id: string; community_id: string }>,
        }),
    commentIds.length
      ? supabase.from("comments").select("id, content, author_id, post_id").in("id", commentIds)
      : Promise.resolve({ data: [] as Array<{ id: string; content: string; author_id: string; post_id: string }> }),
  ]);

  const postMap = new Map((posts ?? []).map((p) => [p.id, p]));
  const commentMap = new Map((comments ?? []).map((c) => [c.id, c]));

  // RLS can surface reports the viewer filed in other communities â€” keep this queue local.
  const scoped = reports.filter((report) => {
    if (report.target_type === "post") return postMap.get(report.target_id)?.community_id === community.id;
    const comment = commentMap.get(report.target_id);
    if (!comment) return false;
    return postMap.get(comment.post_id)?.community_id === community.id;
  });

  const profileIds = Array.from(
    new Set([
      ...scoped.map((r) => r.reporter_id),
      ...(posts ?? []).map((p) => p.author_id),
      ...(comments ?? []).map((c) => c.author_id),
    ])
  );
  const profiles = await getPublicProfiles(profileIds);
  const profileMap = new Map(profiles.map((p) => [p.id, p]));

  return (
    <main className="mx-auto w-full max-w-[1109px] px-3 pb-24 pt-8">
      <div className="flex items-center gap-2">
        <span className="sk-pill" data-active="true">
          Reports <span className="ml-1 text-white/50">{scoped.length}</span>
        </span>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-white/[0.07] bg-surface-2">
        {scoped.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <ShieldAlert className="mx-auto mb-2 text-dim" size={22} />
            <p className="text-[15px] text-mut">Nothing reported. You are all caught up.</p>
          </div>
        ) : (
          scoped.map((report) => {
            const post = report.target_type === "post" ? postMap.get(report.target_id) : null;
            const comment = report.target_type === "comment" ? commentMap.get(report.target_id) : null;
            const authorId = post?.author_id ?? comment?.author_id ?? null;
            const author = authorId ? profileMap.get(authorId) : null;
            const reporter = profileMap.get(report.reporter_id);
            const body = post ? post.content : comment?.content ?? "";
            const title = post?.title ?? null;

            return (
              <div key={report.id} className="border-b border-white/[0.06] p-5 last:border-b-0">
                <div className="flex flex-wrap items-center gap-2 text-[12px] text-dim">
                  <span className="rounded-full bg-danger/15 px-2 py-0.5 font-bold uppercase tracking-wide text-danger">
                    {report.reason}
                  </span>
                  <span className="text-mut">
                    {report.target_type === "post" ? "Post" : "Comment"} by{" "}
                    <span className="text-fg">{displayName(author)}</span>
                  </span>
                  <span>Â·</span>
                  <span>reported by {displayName(reporter)}</span>
                  <span>Â·</span>
                  <span>{relativeTime(report.created_at)}</span>
                </div>

                <div className="mt-3 rounded-lg border border-white/[0.07] bg-ink/40 p-3">
                  {title && <p className="text-[14px] font-bold text-white">{title}</p>}
                  <p className="mt-0.5 line-clamp-4 whitespace-pre-wrap text-[14px] leading-6 text-white/80">
                    {body || "(content removed)"}
                  </p>
                  {comment && (
                    <Link
                      href={`/${slug}/${comment.post_id}`}
                      className="mt-2 inline-block text-[12px] font-medium text-link hover:underline"
                    >
                      Open the post
                    </Link>
                  )}
                </div>

                {report.details && (
                  <p className="mt-2 text-[13px] text-mut">
                    <span className="font-bold text-fg">Reporter note:</span> {report.details}
                  </p>
                )}

                <ModerationActions
                  reportId={report.id}
                  targetType={report.target_type}
                  targetId={report.target_id}
                />
              </div>
            );
          })
        )}
      </div>
    </main>
  );
}

