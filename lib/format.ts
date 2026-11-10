export type CommunitySummary = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  avatar_url: string | null;
  cover_url: string | null;
  media_urls?: string[] | null;
  landing_video_url?: string | null;
  category: string | null;
  language: string | null;
  member_count: number | null;
  pricing_type: string | null;
  price_amount: number | null;
  price_currency: string | null;
  billing_interval: string | null;
  is_published: boolean;
  creator_id: string;
  created_at: string;
  join_mode?: string | null;
  post_min_level?: number | null;
  allow_member_chat?: boolean | null;
  settings?: { tags?: unknown; private?: unknown; discovery_listed?: unknown; support_email?: unknown } | null;
  rating_avg?: number | null;
  rating_count?: number | null;
};

export type PublicProfile = {
  id: string;
  username: string | null;
  full_name: string | null;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  role: string | null;
  xp_total: number | null;
  country?: string | null;
  city?: string | null;
  allow_dms?: boolean | null;
};

export type PostRow = {
  id: string;
  community_id: string;
  author_id: string;
  title?: string | null;
  content: string;
  image_urls: string[] | null;
  type: string | null;
  is_pinned: boolean;
  likes_count: number;
  comments_count: number;
  created_at: string;
  category_id?: string | null;
  video_url?: string | null;
  attachments?: Array<{ name: string; url: string; size?: number }> | null;
  unread?: boolean;
  poll?: { options?: Array<{ id: string; label: string }> } | null;
  pollCounts?: Record<string, number>;
  myVote?: string | null;
  author?: PublicProfile | null;
  category?: CommunityCategory | null;
  commenters?: PublicProfile[];
  last_comment_at?: string | null;
};

export type CommunityCategory = {
  id: string;
  community_id: string;
  name: string;
  emoji: string | null;
  position: number;
};

export type CourseRow = {
  id: string;
  title: string;
  description: string | null;
  thumbnail_url: string | null;
  status: string | null;
};

export type EventRow = {
  id: string;
  title: string;
  description?: string | null;
  starts_at: string;
  ends_at: string | null;
  type: string | null;
  join_url: string | null;
  rsvp_count: number;
  cover_url: string | null;
};

export type MemberRow = {
  member_id: string;
  joined_at: string;
  profile?: PublicProfile | null;
};

export const TABS = [
  { key: "community", label: "Community", href: "" },
  { key: "classroom", label: "Classroom", href: "/classroom" },
  { key: "calendar", label: "Calendar", href: "/calendar" },
  { key: "members", label: "Members", href: "/-/members" },
  { key: "map", label: "Map", href: "/-/map" },
  { key: "leaderboards", label: "Leaderboards", href: "/-/leaderboards" },
  { key: "about", label: "About", href: "/about" },
] as const;

export type TabKey = (typeof TABS)[number]["key"];

export const LEVELS = [
  { level: 1, points: 0 },
  { level: 2, points: 5 },
  { level: 3, points: 20 },
  { level: 4, points: 65 },
  { level: 5, points: 155 },
  { level: 6, points: 515 },
  { level: 7, points: 2015 },
  { level: 8, points: 8015 },
  { level: 9, points: 33015 },
];

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: "$",
  EGP: "E£",
  SAR: "SAR",
  AED: "AED",
  GBP: "£",
  EUR: "€",
};

/* Render-time clock read kept in a helper: React's purity lint rejects Date.now() inside a
   component body, and these are server components that only need "now" once per request. */
export function nowMs() {
  return Date.now();
}

export function formatMembers(count?: number | null) {
  const value = count ?? 0;
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}m`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(value);
}

export function priceLabel(
  community: Pick<CommunitySummary, "pricing_type" | "price_amount" | "price_currency" | "billing_interval">
) {
  const type = community.pricing_type ?? "free";
  if (type === "free") return "Free";

  const symbol = CURRENCY_SYMBOLS[(community.price_currency ?? "USD").toUpperCase()] ?? community.price_currency ?? "";
  const amount = Number(community.price_amount ?? 0);
  const formatted = amount % 1 === 0 ? String(amount) : amount.toFixed(2);

  if (type === "one_time") return `${symbol}${formatted}`;
  if (type === "tiers") return "Multiple plans";
  if (type === "freemium") return "Free + paid";

  const interval = community.billing_interval === "year" || community.billing_interval === "yearly" ? "year" : "month";
  return `${symbol}${formatted}/${interval}`;
}

export function categoryLabel(category?: string | null) {
  if (!category) return "General";
  return category.charAt(0).toUpperCase() + category.slice(1);
}

/* Skool's community CTA carries the price, it is never a generic label:
   free group -> "JOIN FOR FREE", monthly -> "JOIN $9/month", one-time -> "JOIN $97". */
export function joinLabel(
  community: Pick<CommunitySummary, "pricing_type" | "price_amount" | "price_currency" | "billing_interval">
) {
  const type = community.pricing_type ?? "free";
  if (type === "free" || type === "freemium") return "JOIN FOR FREE";
  if (type === "tiers") return "JOIN";
  return `JOIN ${priceLabel(community)}`;
}

export function initialsFrom(name?: string | null) {
  const clean = (name ?? "").trim();
  if (!clean) return "N";
  return clean
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("");
}

export function displayName(profile?: PublicProfile | null, fallback = "Member") {
  if (!profile) return fallback;
  return profile.display_name || profile.full_name || profile.username || fallback;
}

export function communityTags(community: CommunitySummary) {
  const raw = community.settings?.tags;
  if (Array.isArray(raw) && raw.length > 0) {
    return raw.map((tag) => String(tag)).filter(Boolean);
  }

  const words = `${community.name} ${community.description ?? ""}`.toLowerCase();
  const derived: string[] = [];
  if (community.category) derived.push(community.category);

  for (const tag of ["ai", "automation", "marketing", "design", "business", "tech", "finance", "fitness", "startup", "community"]) {
    if (words.includes(tag)) derived.push(tag);
  }

  return Array.from(new Set(derived));
}

export function levelForPoints(points?: number | null) {
  const value = points ?? 0;
  let current = LEVELS[0];
  for (const level of LEVELS) {
    if (value >= level.points) current = level;
  }
  const next = LEVELS.find((level) => level.level === current.level + 1);
  return {
    level: current.level,
    pointsToNext: next ? Math.max(0, next.points - value) : 0,
    nextLevel: next?.level ?? null,
  };
}

export function relativeTime(iso: string) {
  const date = new Date(iso);
  const diff = Date.now() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo`;
  return `${Math.floor(months / 12)}y`;
}
