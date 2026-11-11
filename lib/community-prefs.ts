export type CommunityPref = { pinned?: boolean; inSwitcher?: boolean; pinnedAt?: number; order?: number };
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

/* Drag-and-drop order from Settings → Communities. Every slug gets its index in one write, so the
   settings list, the left rail and the header switcher read the same sequence. */
export function writeCommunityOrder(slugs: string[]) {
  if (typeof window === "undefined") return;
  const all = readCommunityPrefs();
  slugs.forEach((slug, index) => {
    all[slug] = { ...all[slug], order: index };
  });
  /* The founding community keeps the top slot, so any order it was given before is dropped. */
  if (all[MOTHER_COMMUNITY_SLUG]) {
    const mother = { ...all[MOTHER_COMMUNITY_SLUG] };
    delete mother.order;
    all[MOTHER_COMMUNITY_SLUG] = mother;
  }
  try {
    window.localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // storage can be unavailable; the lists then keep their previous order
  }
  window.dispatchEvent(new Event(COMMUNITY_PREFS_EVENT));
}

/* Manual order wins where it exists; anything never dragged keeps its relative position after the
   ordered ones, so a brand-new community still shows up without disturbing the arrangement. */
export function sortByCommunityOrder<T extends { slug: string }>(groups: T[], prefs: CommunityPrefs): T[] {
  /* The founding community never takes part — it is always pinned to the top by its callers. */
  const orderOf = (slug: string) => (slug === MOTHER_COMMUNITY_SLUG ? undefined : prefs[slug]?.order);
  return [...groups].sort((a, b) => {
    const left = orderOf(a.slug);
    const right = orderOf(b.slug);
    if (left === undefined && right === undefined) return 0;
    if (left === undefined) return 1;
    if (right === undefined) return -1;
    return left - right;
  });
}