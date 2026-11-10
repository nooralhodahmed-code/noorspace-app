export type CommunityPref = { pinned?: boolean; hidden?: boolean };
export type CommunityPrefs = Record<string, CommunityPref>;

const KEY = "noorspace.community-prefs";
export const COMMUNITY_PREFS_EVENT = "noorspace:community-prefs";

export function readCommunityPrefs(): CommunityPrefs {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as CommunityPrefs) : {};
  } catch {
    return {};
  }
}

export function writeCommunityPref(slug: string, patch: CommunityPref) {
  if (typeof window === "undefined") return;
  const all = readCommunityPrefs();
  all[slug] = { ...all[slug], ...patch };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // storage can be unavailable; the sidebar still renders the default order
  }
  window.dispatchEvent(new Event(COMMUNITY_PREFS_EVENT));
}
