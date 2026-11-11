/* Notification topics, exactly as Skool labels them (skool.com/settings?t=notifications).
   Global block: four topics of the account itself.
   Per community: four member topics, and a community you own adds four admin topics on top. */

export type NotificationOption = { key: string; label: string };

export const GLOBAL_OPTIONS: NotificationOption[] = [
  { key: "email", label: "Email notifications" },
  { key: "sound", label: "Sound and blinking tab" },
  { key: "weekly", label: "Weekly digest" },
  { key: "daily", label: "Daily notifications" },
  { key: "events", label: "Event reminders" },
  { key: "mentions", label: "Mentions and replies" },
];

export const MEMBER_OPTIONS: NotificationOption[] = [
  { key: "weekly_digest", label: "Weekly digest email" },
  { key: "daily_digest", label: "Daily notifications email" },
  { key: "admin_broadcast", label: "Admin broadcast email" },
  { key: "event_reminder", label: "Event reminder email" },
];

/* The owner's four extra toggles — Skool lists them above the member topics. */
export const OWNER_OPTIONS: NotificationOption[] = [
  { key: "membership_request", label: "Membership request" },
  { key: "new_post", label: "New post" },
  { key: "new_customer", label: "New customer email" },
  { key: "reported_content", label: "Reported content" },
];

export function communityOptions(isOwner: boolean): NotificationOption[] {
  return isOwner ? [...OWNER_OPTIONS, ...MEMBER_OPTIONS] : MEMBER_OPTIONS;
}

export function allOptionKeys(): string[] {
  return [...new Set([...GLOBAL_OPTIONS, ...OWNER_OPTIONS, ...MEMBER_OPTIONS].map((option) => option.key))];
}

export function defaultPrefs(options: NotificationOption[]): Record<string, boolean> {
  return Object.fromEntries(options.map((option) => [option.key, true]));
}

/* Skool prints `Custom` beside a community only when its topics are partially switched off —
   some on, some off. All-on (default) and all-off both stay unlabelled. */
export function isCustomised(prefs: Record<string, boolean>, options: NotificationOption[]): boolean {
  const values = options.map((option) => prefs[option.key] !== false);
  return values.some(Boolean) && !values.every(Boolean);
}

export function resolvePrefs(stored: Record<string, boolean> | undefined, options: NotificationOption[]): Record<string, boolean> {
  const merged = defaultPrefs(options);
  if (stored) {
    options.forEach((option) => {
      if (typeof stored[option.key] === "boolean") merged[option.key] = stored[option.key];
    });
  }
  return merged;
}
