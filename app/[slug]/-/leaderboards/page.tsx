import { getCommunityLeaderboard, getJoinedCommunity, getPublicProfile } from "@/lib/communities";
import { LEVELS, displayName, formatMembers, initialsFrom, levelForPoints } from "@/lib/format";

export default async function LeaderboardsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { community, user } = await getJoinedCommunity(slug);

  const leaderboard = await getCommunityLeaderboard(community.id);
  const viewerProfile = await getPublicProfile(user.id);
  const viewerLevel = levelForPoints(viewerProfile?.xp_total ?? 0);
  const memberCount = community.member_count ?? 0;

  const levelCounts = new Map<number, number>();
  for (const row of leaderboard) {
    const level = levelForPoints(row.points).level;
    levelCounts.set(level, (levelCounts.get(level) ?? 0) + 1);
  }

  return (
    <main className="mx-auto w-full max-w-[1109px] px-3 pb-24 pt-8">
      <div className="flex flex-col gap-6 sm:flex-row">
        <div className="flex shrink-0 flex-col items-center gap-2 sm:w-[220px]">
          <span className="flex h-[140px] w-[140px] items-center justify-center overflow-hidden text-white rounded-full bg-[#df1a1a] avatar-shell text-3xl font-bold text-fg">
            {viewerProfile?.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={viewerProfile.avatar_url} alt="" className="h-full w-full object-cover" />
            ) : (
              initialsFrom(displayName(viewerProfile))
            )}
          </span>
          <p className="text-[16px] font-bold text-fg">Level {viewerLevel.level}</p>
          <p className="text-[13px] text-mut">
            {viewerLevel.nextLevel ? `${viewerLevel.pointsToNext} points to level up` : "Max level"}
          </p>
        </div>

        <ul className="min-w-0 flex-1 space-y-2">
          {LEVELS.map((level) => {
            const percent = memberCount > 0 ? Math.round(((levelCounts.get(level.level) ?? 0) / memberCount) * 100) : 0;
            return (
              <li key={level.level} className="flex items-baseline gap-2 text-[14px] leading-5">
                <span className="font-bold text-fg">Level {level.level}</span>
                <span className="text-mut">{percent}% of members</span>
              </li>
            );
          })}
        </ul>
      </div>

      {leaderboard.length === 0 && (
        <p className="mt-8 text-[14px] text-mut">Leaderboards will be updated when there is more activity</p>
      )}

      <div className="mt-6 space-y-6">
        {["7-day", "30-day", "all-time"].map((range) => (
          <div key={range}>
            <h2 className="text-[16px] font-bold text-fg">Leaderboard ({range})</h2>
            {range === "all-time" && leaderboard.length > 0 ? (
              <div className="mt-3 space-y-2">
                {leaderboard.map((row, index) => (
                  <div key={row.member.id} className="flex h-[63px] items-center gap-3 border-b-[0.8px] border-line py-2">
                    <span className="w-5 text-[13px] text-mut">{index + 1}</span>
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden text-white rounded-full bg-[#df1a1a] avatar-shell text-[14px] font-bold text-fg">
                      {row.member.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={row.member.avatar_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        initialsFrom(displayName(row.member))
                      )}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[16px] text-fg">{displayName(row.member)}</span>
                    <span className="text-[14px] font-bold text-fg">{formatMembers(row.points)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-[14px] text-mut">No activity yet</p>
            )}
          </div>
        ))}
      </div>

      <section className="mt-10 space-y-8">
        <div>
          <h2 className="text-[16px] font-bold text-fg">Points</h2>
          <p className="mt-2 text-[14px] leading-6 text-mut">
            You earn points when other members like your posts or comments. 1 like = 1 point. This encourages users to
            produce quality content and interact with other members in their community.
          </p>
        </div>
        <div>
          <h2 className="text-[16px] font-bold text-fg">Levels</h2>
          <p className="mt-2 text-[14px] leading-6 text-mut">
            As you gain points, you level up. Your level is shown at the bottom right of your avatar. The number of points
            required to get to the next level is shown under your avatar on your profile page.
          </p>
          <ul className="mt-3 space-y-1">
            {LEVELS.map((level) => (
              <li key={level.level} className="text-[14px] leading-6 text-mut">
                Level {level.level} - {formatMembers(level.points)} points
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
