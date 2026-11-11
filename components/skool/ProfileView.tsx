import { notFound } from "next/navigation";
import Link from "next/link";
import { Info } from "lucide-react";
import PostCard from "./PostCard";
import FollowButton from "./FollowButton";
import { createClient } from "@/utils/supabase/server";
import { getViewer } from "@/lib/communities";
import {
  LEVELS,
  displayName,
  formatMembers,
  initialsFrom,
  levelForPoints,
  nowMs,
  priceLabel,
  type CommunitySummary,
  type PostRow,
} from "@/lib/format";

const MEMBER_COMMUNITY_COLUMNS =
  "id, slug, name, description, avatar_url, cover_url, category, language, member_count, pricing_type, price_amount, price_currency, billing_interval, is_published, creator_id, created_at, settings";

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAY_LABELS = ["Mon", "", "Wed", "", "Fri", "", "Sun"];
/* Skool paints the level ring and badge in the level's own colour; we only mirror level 1. */
const LEVEL_COLOUR = "#4357AD";
const HEAT = ["rgba(0,143,83,0.3)", "rgba(0,143,83,0.5)", "rgba(0,143,83,0.7)", "rgb(0,143,83)"];
const CELL = 11;
const GAP = 2;

type DayCell = { date: string; count: number };

export default async function ProfileView({ handle }: { handle: string }) {
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("public_profiles")
    .select("id, username, full_name, display_name, avatar_url, bio, role, xp_total")
    .ilike("username", handle)
    .maybeSingle();

  if (!profile) notFound();

  const yearAgo = new Date();
  yearAgo.setDate(yearAgo.getDate() - 363);

  const [{ data: memberships }, { data: postRows }, { data: activityRows }, { data: meta }] = await Promise.all([
    supabase.from("memberships").select("community_id").eq("member_id", profile.id).eq("status", "active"),
    supabase
      .from("posts")
      .select(
        "id, community_id, author_id, title, content, image_urls, type, is_pinned, likes_count, comments_count, created_at"
      )
      .eq("author_id", profile.id)
      .eq("is_deleted", false)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("posts")
      .select("created_at")
      .eq("author_id", profile.id)
      .eq("is_deleted", false)
      .gte("created_at", yearAgo.toISOString())
      .limit(2000),
    supabase.from("profiles").select("created_at, last_seen_at").eq("id", profile.id).maybeSingle(),
  ]);

  const communityIds = Array.from(
    new Set([
      ...((memberships ?? []) as Array<{ community_id: string }>).map((row) => row.community_id),
      ...((postRows ?? []) as Array<{ community_id: string }>).map((row) => row.community_id),
    ])
  );

  const { data: communityRows } = communityIds.length
    ? await supabase.from("communities").select(MEMBER_COMMUNITY_COLUMNS).in("id", communityIds)
    : { data: [] as unknown[] };

  const communities = (communityRows ?? []) as unknown as CommunitySummary[];
  const communityMap = new Map(communities.map((community) => [community.id, community]));
  const posts = (postRows ?? []) as unknown as PostRow[];

  const { user: viewer } = await getViewer();
  const isOwner = viewer?.id === profile.id;

  const [{ count: postCount }, { count: followerCount }, { count: followingCount }] = await Promise.all([
    supabase.from("posts").select("id", { count: "exact", head: true }).eq("author_id", profile.id).eq("is_deleted", false),
    supabase.from("follows").select("follower_id", { count: "exact", head: true }).eq("following_id", profile.id),
    supabase.from("follows").select("follower_id", { count: "exact", head: true }).eq("follower_id", profile.id),
  ]);

  const counts = new Map<string, number>();
  for (const row of (activityRows ?? []) as Array<{ created_at: string }>) {
    const key = new Date(row.created_at).toISOString().slice(0, 10);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const days: DayCell[] = [];
  const today = new Date();
  for (let i = 363; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    const key = date.toISOString().slice(0, 10);
    days.push({ date: key, count: counts.get(key) ?? 0 });
  }
  const weeks = buildWeeks(days);

  const name = displayName(profile);
  const firstName = name.split(" ")[0] || name;
  const xp = profile.xp_total ?? 0;
  const level = levelForPoints(xp);
  const currentFloor = LEVELS.find((entry) => entry.level === level.level)?.points ?? 0;
  const nextFloor = LEVELS.find((entry) => entry.level === level.nextLevel)?.points ?? currentFloor;
  const levelProgress = nextFloor > currentFloor ? Math.min(1, Math.max(0, (xp - currentFloor) / (nextFloor - currentFloor))) : 1;

  const owned = communities.filter((community) => community.creator_id === profile.id);
  const joinedAt = meta?.created_at ? new Date(meta.created_at) : null;
  const lastSeen = meta?.last_seen_at ? new Date(meta.last_seen_at) : null;
  const online = lastSeen ? nowMs() - lastSeen.getTime() < 5 * 60 * 1000 : false;
  const contributions = postCount ?? 0;

  return (
    <main className="mx-auto w-full max-w-[1109px] px-3 pb-24 pt-8">
      <div className="flex flex-col gap-6 md:flex-row md:items-start md:gap-[42px]">
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Activity ---------------------------------------------------------------- */}
          <h2 className="text-[16px] font-medium leading-6 text-fg">Activity</h2>
          <ActivityCard weeks={weeks} />

          {/* Owned communities ------------------------------------------------------- */}
          {owned.length > 0 && (
            <>
              <h3 className="mt-8 text-[16px] font-medium leading-6 text-fg">Owned by {firstName}</h3>
              <div className="mt-4 rounded-[10px] border-[0.8px] border-line bg-surface px-6 pt-6">
                {owned.map((community) => (
                  <div key={community.id} className="flex items-center gap-4 pb-6">
                    <Link href={`/${community.slug}/about`} className="shrink-0">
                      <span className="flex h-[60px] w-[60px] items-center justify-center overflow-hidden rounded-[10px] bg-[#df1a1a] avatar-shell text-[18px] font-medium text-[#ffffff]">
                        {community.avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={community.avatar_url} alt="" className="h-full w-full object-cover" />
                        ) : (
                          initialsFrom(community.name)
                        )}
                      </span>
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link href={`/${community.slug}/about`} className="block truncate text-[16px] font-medium text-fg hover:underline">
                        {community.name}
                      </Link>
                      <div className="mt-1 flex items-center gap-3 text-[14px] leading-[19.5px]">
                        <span className="flex items-center gap-1.5 text-fg">
                          <MemberGlyph />
                          {formatMembers(community.member_count ?? 0)}
                        </span>
                        <span className="text-mut">{priceLabel(community)}</span>
                      </div>
                    </div>
                    <Link
                      href={`/${community.slug}/about`}
                      className="flex h-12 shrink-0 items-center justify-center rounded-[4px] bg-orange px-8 text-[16px] font-bold text-[#202124] hover:bg-orange-hover"
                    >
                      View
                    </Link>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Memberships ------------------------------------------------------------- */}
          <h3 className="mt-8 text-[16px] font-medium leading-6 text-fg">Memberships</h3>
          {communities.length === 0 ? (
            <p className="mt-4 rounded-[10px] border-[0.8px] border-line bg-surface px-6 py-6 text-[14px] text-mut">
              Not a member of any community yet.
            </p>
          ) : (
            <div className="mt-4 rounded-[10px] border-[0.8px] border-line bg-surface p-6">
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                {communities.map((community) => (
                  <Link
                    key={community.id}
                    href={`/${community.slug}/about`}
                    className="flex h-10 w-[215px] max-w-full items-center gap-2"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-[#df1a1a] avatar-shell text-[18px] font-medium text-[#ffffff]">
                      {community.avatar_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={community.avatar_url} alt="" className="h-full w-full object-cover" />
                      ) : (
                        community.name.charAt(0)
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-bold leading-[19.5px] text-fg">{community.name}</span>
                      <span className="flex items-center gap-3 text-[14px] leading-[19.5px]">
                        <span className="flex items-center gap-1.5 text-fg">
                          <MemberGlyph />
                          {formatMembers(community.member_count ?? 0)}
                        </span>
                        <span className="text-mut">{priceLabel(community)}</span>
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Contributions ----------------------------------------------------------- */}
          <div className="mt-8 flex min-h-10 items-center">
            <p className="text-[16px] font-medium leading-6 text-fg">
              {contributions} contribution{contributions === 1 ? "" : "s"}
            </p>
          </div>
          {posts.length === 0 ? (
            <p className="mt-8 text-[16px] leading-6 text-mut">{firstName} hasn&apos;t contributed yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {posts.map((post) => {
                const community = communityMap.get(post.community_id);
                if (!community) return null;
                return (
                  <PostCard
                    key={post.id}
                    post={{ ...post, author: profile }}
                    community={community}
                    viewerId={isOwner ? profile.id : null}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* Profile card ------------------------------------------------------------- */}
        <aside className="w-full shrink-0 md:w-[273px]">
          <div className="rounded-[10px] border-[0.8px] border-line bg-surface p-4">
            <div className="relative mx-auto mt-2 h-[224px] w-[224px]">
              <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
                <circle cx="50" cy="50" r="48.8" fill="none" stroke="var(--color-line)" strokeWidth="2.2" />
                <circle
                  cx="50"
                  cy="50"
                  r="48.8"
                  fill="none"
                  stroke={LEVEL_COLOUR}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeDasharray={`${(levelProgress * 306.6).toFixed(1)} 306.6`}
                />
              </svg>
              <span className="absolute inset-[7px] flex items-center justify-center overflow-hidden rounded-full bg-[#df1a1a] avatar-shell text-[48px] font-medium text-[#ffffff]">
                {profile.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profile.avatar_url}
                    alt={name}
                    loading="eager"
                    fetchPriority="high"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initialsFrom(name)
                )}
              </span>
              <span
                className="absolute bottom-0 right-0 flex h-12 w-12 items-center justify-center rounded-full text-[23px] font-semibold text-[#ffffff] ring-2 ring-surface"
                style={{ backgroundColor: LEVEL_COLOUR }}
              >
                {level.level}
              </span>
            </div>

            <div className="mt-2 text-center">
              <span className="text-[16px] font-medium text-fg">Level {level.level}</span>
            </div>
            <div className="mt-0.5 flex items-center justify-center gap-1 text-[14px] leading-[19.5px] text-mut">
              {level.pointsToNext > 0 ? `${level.pointsToNext} points to level up` : "Top level reached"}
              <Info size={14} aria-hidden="true" />
            </div>

            <h1 className="mt-2 truncate text-[23px] font-bold leading-[34.5px] text-fg">{name}</h1>
            <p className="truncate text-[14px] font-bold leading-[21px] text-mut">@{profile.username ?? handle}</p>
            <p className="mt-2 text-[16px] leading-6 text-fg">{profile.bio?.trim() || roleLabel(profile.role)}</p>

            <div className="mt-4 flex flex-col gap-2 border-t border-line pt-4 text-[16px] leading-6 text-fg">
              {online && (
                <span className="flex items-center gap-4">
                  <span className="h-2 w-2 rounded-full bg-ok" />
                  Online now
                </span>
              )}
              {joinedAt && (
                <span className="flex items-center gap-4">
                  <CalendarGlyph />
                  Joined {formatJoined(joinedAt)}
                </span>
              )}
            </div>

            <div className="mt-4 flex items-stretch justify-between border-y-[0.8px] border-line py-2 text-center">
              <Stat value={contributions} label="Contributions" />
              <span className="my-auto h-12 w-px bg-line" />
              <Stat value={followerCount ?? 0} label="Followers" />
              <span className="my-auto h-12 w-px bg-line" />
              <Stat value={followingCount ?? 0} label="Following" />
            </div>

            {isOwner ? (
              <Link
                href="/settings?t=Profile"
                className="mt-4 flex h-12 items-center justify-center rounded-[4px] border-[0.8px] border-line bg-surface text-[16px] font-bold text-mut hover:text-fg"
              >
                Edit Profile
              </Link>
            ) : viewer ? (
              <div className="mt-4 flex justify-center">
                <FollowButton targetId={profile.id} />
              </div>
            ) : null}
          </div>

          <p className="mt-4 flex items-center justify-center gap-[6px] text-[14px] text-[#909090]">
            <Link href="/" className="flex items-center gap-[6px] hover:underline">
              powered by
              <span className="text-[14px] font-bold text-fg">
                noOr<span className="text-accent">Space</span>
              </span>
            </Link>
          </p>
        </aside>
      </div>
    </main>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <span className="flex-1">
      <span className="block text-[18px] font-medium leading-[27px] text-fg">{value}</span>
      <span className="block text-[13px] leading-[19.5px] text-mut">{label}</span>
    </span>
  );
}

function ActivityCard({ weeks }: { weeks: Array<Array<DayCell | null>> }) {
  const gridWidth = weeks.length * (CELL + GAP) - GAP;
  const gridHeight = 7 * (CELL + GAP) - GAP;
  const markers: Array<{ col: number; label: string }> = [];
  let previousMonth = -1;
  weeks.forEach((week, index) => {
    const first = week.find((day): day is DayCell => day !== null);
    if (!first) return;
    const month = new Date(`${first.date}T00:00:00`).getMonth();
    if (month !== previousMonth) {
      previousMonth = month;
      if (index > 0 || month !== new Date(`${weeks[0].find((d): d is DayCell => d !== null)?.date}T00:00:00`).getMonth()) {
        markers.push({ col: index, label: MONTH_LABELS[month] });
      }
    }
  });

  return (
    <div className="mt-4 rounded-[10px] border-[0.8px] border-line bg-surface p-4">
      <div className="flex gap-2">
        <div className="relative w-[34px] shrink-0" style={{ height: gridHeight }}>
          {WEEKDAY_LABELS.map((label, row) =>
            label ? (
              <span
                key={row}
                className="absolute left-0 text-[13px] leading-[19.5px] text-mut"
                style={{ top: row * (CELL + GAP) - 4 }}
              >
                {label}
              </span>
            ) : null
          )}
        </div>
        <div className="min-w-0">
          <div className="relative mb-2 h-[19.5px]" style={{ width: gridWidth }}>
            {markers.map((marker) => (
              <span
                key={`${marker.label}-${marker.col}`}
                className="absolute top-0 whitespace-nowrap text-[13px] leading-[19.5px] text-mut"
                style={{ left: marker.col * (CELL + GAP) }}
              >
                {marker.label}
              </span>
            ))}
          </div>
          <div
            className="grid"
            style={{
              gridAutoFlow: "column",
              gridTemplateRows: `repeat(7, ${CELL}px)`,
              gridAutoColumns: `${CELL}px`,
              gap: GAP,
            }}
          >
            {weeks.map((week, columnIndex) =>
              week.map((day, rowIndex) => (
                <span
                  key={`${columnIndex}-${rowIndex}`}
                  title={day ? `${day.date}: ${day.count} post${day.count === 1 ? "" : "s"}` : undefined}
                  className={`rounded-[2px] ${day && day.count > 0 ? "" : "bg-raise"}`}
                  style={day && day.count > 0 ? { backgroundColor: heatColour(day.count) } : undefined}
                />
              ))
            )}
          </div>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between pl-[42px]">
        <span className="text-[13px] leading-[19.5px] text-mut">What is this?</span>
        <span className="flex items-center gap-2 text-[13px] leading-[19.5px] text-mut">
          Less
          <span className="flex items-center gap-[2px]">
            <span className="h-[11px] w-[11px] rounded-[2px] bg-raise" />
            {HEAT.map((colour) => (
              <span key={colour} className="h-[11px] w-[11px] rounded-[2px]" style={{ backgroundColor: colour }} />
            ))}
          </span>
          More
        </span>
      </div>
    </div>
  );
}

function MemberGlyph() {
  return (
    <svg viewBox="0 0 11 13" width={11} height={13} fill="currentColor" aria-hidden="true">
      <path d="M0 12.0633C0 12.3208 0.0879942 12.5437 0.263983 12.7318C0.439971 12.92 0.659956 13.0092 0.923938 12.9993H10.09C10.3344 12.9993 10.5495 12.9101 10.7353 12.7318C10.921 12.5536 11.009 12.3307 10.9993 12.0633C10.9993 11.6176 10.8966 11.167 10.6913 10.7114C10.486 10.2558 10.2171 9.84972 9.88467 9.49317C9.55225 9.13662 9.17094 8.80483 8.74075 8.4978C8.31056 8.19077 7.87059 7.95802 7.42084 7.79955C7.95858 7.46281 8.38389 7.01217 8.69675 6.44763C9.00962 5.88309 9.16606 5.27894 9.16606 4.63516V3.71407C9.16606 2.68404 8.80919 1.80752 8.09546 1.08451C7.38173 0.361503 6.51645 0 5.49963 0C4.48281 0 3.61754 0.361503 2.90381 1.08451C2.19008 1.80752 1.83321 2.68404 1.83321 3.71407V4.63516C1.83321 5.28884 1.98965 5.893 2.30251 6.44763C2.61538 7.00227 3.04069 7.45291 3.57843 7.79955C3.1189 7.96793 2.67893 8.20067 2.25852 8.4978C1.8381 8.79493 1.45679 9.12672 1.11459 9.49317C0.772393 9.85963 0.503522 10.2657 0.307979 10.7114C0.112437 11.1571 0.00977713 11.6077 0 12.0633Z" />
    </svg>
  );
}

function CalendarGlyph() {
  return (
    <svg viewBox="0 0 16 16" width={16} height={16} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12.6667 2.66675H3.33333C2.59695 2.66675 2 3.2637 2 4.00008V13.3334C2 14.0698 2.59695 14.6667 3.33333 14.6667H12.6667C13.403 14.6667 14 14.0698 14 13.3334V4.00008C14 3.2637 13.403 2.66675 12.6667 2.66675Z" />
      <path d="M10.666 1.33325V3.99992" />
      <path d="M5.33398 1.33325V3.99992" />
      <path d="M2 6.66675H14" />
    </svg>
  );
}

function roleLabel(role?: string | null) {
  if (!role || role === "member") return "Learner";
  return role.charAt(0).toUpperCase() + role.slice(1);
}

function formatJoined(date: Date) {
  return `${MONTH_LABELS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

function heatColour(count: number) {
  if (count === 1) return HEAT[0];
  if (count === 2) return HEAT[1];
  if (count <= 4) return HEAT[2];
  return HEAT[3];
}

function buildWeeks(days: DayCell[]) {
  const weeks: Array<Array<DayCell | null>> = [];
  let week: Array<DayCell | null> = [];
  const firstDow = (new Date(`${days[0].date}T00:00:00`).getDay() + 6) % 7;
  for (let i = 0; i < firstDow; i++) week.push(null);
  for (const day of days) {
    week.push(day);
    if (week.length === 7) {
      weeks.push(week);
      week = [];
    }
  }
  if (week.length) {
    while (week.length < 7) week.push(null);
    weeks.push(week);
  }
  return weeks;
}