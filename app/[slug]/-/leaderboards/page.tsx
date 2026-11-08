import { notFound } from "next/navigation";
import { Lock, ThumbsUp } from "lucide-react";
import { getCommunityBySlug, getCommunityLeaderboard, getPublicProfile, getViewer } from "@/lib/communities";
import {
  LEVELS,
  displayName,
  formatMembers,
  initialsFrom,
  levelForPoints,
} from "@/lib/format";

export default async function LeaderboardsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { community } = await getCommunityBySlug(slug);
  if (!community) notFound();

  const [{ user }, leaderboard] = await Promise.all([getViewer(), getCommunityLeaderboard(community.id)]);
  const viewerProfile = user ? await getPublicProfile(user.id) : null;
  const viewerLevel = levelForPoints(viewerProfile?.xp_total ?? 0);
  const memberCount = community.member_count ?? 0;

  const levelCounts = new Map<number, number>();
  for (const row of leaderboard) {
    const level = levelForPoints(row.points).level;
    levelCounts.set(level, (levelCounts.get(level) ?? 0) + 1);
  }

  return (
    <main className="mx-auto w-full max-w-[1085px] px-3 pb-24 pt-[39px]">
      <div className="rounded-xl border border-white/[0.07] bg-surface-2 p-6 md:p-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[300px_1fr]">
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
            <span className="flex h-[140px] w-[140px] items-center justify-center overflow-hidden rounded-full bg-surface-3 text-3xl font-bold text-white">
              {viewerProfile?.avatar_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={viewerProfile.avatar_url} alt="" className="h-full w-full object-cover" />
              ) : (
                initialsFrom(displayName(viewerProfile))
              )}
            </span>
            <p className="mt-4 text-[24px] font-bold text-white">
              {viewerProfile ? displayName(viewerProfile) : "You"}
            </p>
            <p className="mt-1 text-[16px] font-semibold text-link">Level {viewerLevel.level}</p>
            <p className="mt-2 text-[14px] text-mut">
              {viewerLevel.nextLevel ? `${viewerLevel.pointsToNext} points to level up` : "Max level"}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
            {LEVELS.map((level) => {
              const unlocked = viewerLevel.level >= level.level;
              const percent = memberCount > 0 ? Math.round(((levelCounts.get(level.level) ?? 0) / memberCount) * 100) : 0;

              return (
                <div key={level.level} className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold ${
                      level.level === 1
                        ? "bg-accent text-ink"
                        : unlocked
                          ? "bg-white/15 text-white"
                          : "bg-surface-3 text-mut"
                    }`}
                  >
                    {level.level === 1 ? "1" : <Lock size={12} />}
                  </span>
                  <div>
                    <p className="text-[15px] font-semibold text-white">
                      Level {level.level}
                    </p>
                    <p className="text-[12px] text-dim">
                      {level.level === 2
                        ? "Unlock Post to feed"
                        : level.level === 3
                          ? "Unlock Chat with members"
                          : level.level === 1
                            ? "Everyone starts here"
                            : `Requires ${formatMembers(level.points)} points`}
                    </p>
                    <p className="text-[12px] text-link">{percent}% of members</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <p className="mt-3 text-[12px] text-dim">
        Last updated:{" "}
        {new Date().toLocaleString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "numeric",
          minute: "2-digit",
        })}
      </p>

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
        {["7-day", "30-day", "all-time"].map((range) => (
          <div key={range} className="rounded-xl border border-white/[0.07] bg-surface-2 p-5">
            <h2 className="text-[16px] font-bold text-white">Leaderboard ({range})</h2>
            {range === "all-time" && leaderboard.length > 0 ? (
              <div className="mt-3 space-y-3">
                {leaderboard.map((row, index) => (
                  <div key={row.member.id} className="flex items-center gap-3">
                    <span className="w-5 text-[13px] font-semibold text-dim">{index + 1}</span>
                    <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-surface-3 text-[11px] font-bold text-white">
                      {row.member.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={row.member.avatar_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        initialsFrom(displayName(row.member))
                      )}
                    </span>
                    <span className="truncate text-[14px] text-white/85">{displayName(row.member)}</span>
                    <span className="ml-auto text-[13px] font-semibold text-ok">+{row.points}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center py-10 text-center">
                <ThumbsUp size={22} className="text-dim" />
                <p className="mt-2 text-[13px] text-dim">No activity yet</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
