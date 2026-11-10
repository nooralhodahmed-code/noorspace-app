export type CommunityPref = { pinned?: boolean; inSwitcher?: boolean; pinnedAt?: number };
export type CommunityPrefs = Record<string, CommunityPref>;

const KEY = "noorspace.community-prefs";
export const COMMUNITY_PREFS_EVENT = "noorspace:community-prefs";

/* Two independent switches, like Skool's settings rows:
   - `inSwitcher` = the group is listed in the header group switcher,
   - `pinned` = the group keeps a tile in the left rail.
   Defaults follow ownership: a community you created lives in the rail and is left out of the
   switcher; a community you joined is in the switcher and not pinned. */
export function resolveGroupPref(pref: CommunityPref | undefined, owned: boolean) {
  return {
    inSwitcher: pref?.inSwitcher ?? !owned,
    pinned: pref?.pinned ?? owned,
    pinnedAt: pref?.pinnedAt ?? 0,
  };
}

/* noOrSpacors is the founding community, so it always sits at the very top of the rail and never
   takes part in the "last pinned goes first" ordering used by every other tile. */
export const MOTHER_COMMUNITY_SLUG = "noorspacors";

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
    // storage can be unavailable; the switcher and the rail then keep their defaults
  }
  window.dispatchEvent(new Event(COMMUNITY_PREFS_EVENT));
}