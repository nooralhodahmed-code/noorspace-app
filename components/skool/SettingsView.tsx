"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Eye, EyeOff, MapPin, Pin } from "lucide-react";
import TopBar from "./TopBar";
import GroupRail from "./GroupRail";
import PasswordInput from "./PasswordInput";
import PhoneField, { countryName, guessCountry, type Country } from "./PhoneField";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { createClient } from "@/utils/supabase/client";
import CountrySelect from "./CountrySelect";
import LanguageField from "./LanguageField";
import NotificationPrefsForm from "./NotificationPrefsForm";
import { useLocale } from "./LocaleProvider";
import { COMMUNITY_PREFS_EVENT, MOTHER_COMMUNITY_SLUG, readCommunityPrefs, resolveGroupPref, writeCommunityPref, type CommunityPrefs } from "@/lib/community-prefs";
import { displayName, initialsFrom, priceLabel, type CommunitySummary, type PublicProfile } from "@/lib/format";

const TABS = [
  "Communities",
  "Profile",
  "Affiliates",
  "Payouts",
  "Account",
  "Notifications",
  "Chat",
  "Payment methods",
  "Payment history",
  "Theme",
] as const;

type Tab = (typeof TABS)[number];

type Props = {
  userId: string;
  email: string;
  profile: PublicProfile | null;
  groups: Array<CommunitySummary & { membership_status?: string }>;
  initialTab?: string;
  location?: { country: string | null; city: string | null } | null;
  emailReady?: boolean;
  emailFromAddress?: string;
};

const CARD_BUTTON =
  "flex h-10 shrink-0 items-center justify-center rounded-[4px] border-[0.8px] border-line px-8 text-[14px] font-bold text-fg transition-colors hover:bg-raise disabled:cursor-not-allowed disabled:opacity-50";
const FIELD =
  "h-[52px] w-full rounded-[4px] border-[0.8px] border-line bg-surface px-3.5 text-[16px] text-fg outline-none focus:border-accent";
/* Skool's outlined field: a 52-tall box with the label sitting on the top border (13px, surface
   background behind it) — first/last name, URL, location and country all use it. */
const OUTLINED = "relative block h-[52px] w-full rounded-[4px] border-[0.8px] border-line";
const OUTLINED_LABEL =
  "pointer-events-none absolute -top-[9px] left-3 bg-surface px-[5px] text-[13px] leading-[19.5px] text-mut";
const OUTLINED_INPUT = "h-full w-full bg-transparent px-3.5 text-[16px] leading-6 text-fg outline-none";

function Switch({ on, onChange }: { on: boolean; onChange: (value: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      aria-pressed={on}
      className={`relative h-[26px] w-[52px] shrink-0 rounded-full transition-colors ${on ? "bg-accent" : "bg-white/15"}`}
    >
      <span className={`absolute top-[3px] h-5 w-5 rounded-full transition-transform ${on ? "left-[28px] bg-ink" : "left-[3px] bg-white/70"}`} />
    </button>
  );
}

export default function SettingsView({
  userId,
  email,
  profile,
  groups,
  initialTab,
  location,
  emailReady = false,
  emailFromAddress = "",
}: Props) {
  const router = useRouter();
  const supabase = createClient();
  const { locale, setLocale } = useLocale();
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [passwordLength, setPasswordLength] = useState(8);
  const [emailOpen, setEmailOpen] = useState(false);
  const [emailValue, setEmailValue] = useState(email);
  const [deleting, setDeleting] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [prefs, setPrefs] = useState<CommunityPrefs>({});
  useEffect(() => {
    const sync = () => setPrefs(readCommunityPrefs());
    sync();
    window.addEventListener(COMMUNITY_PREFS_EVENT, sync);
    return () => window.removeEventListener(COMMUNITY_PREFS_EVENT, sync);
  }, []);
  const initial = (TABS.find((tab) => tab.toLowerCase() === (initialTab ?? "").toLowerCase()) ?? "Communities") as Tab;
  const [tab, setTab] = useState<Tab>(initial);

  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [displayNameValue] = useState(profile?.display_name ?? "");
  const [firstName, ...lastNameParts] = (fullName ?? "").split(/\s+/);
  const lastName = lastNameParts.join(" ");
  const [username, setUsername] = useState(profile?.username ?? "");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url ?? "");
  const [country, setCountry] = useState(location?.country ?? "");
  const [city, setCity] = useState(location?.city ?? "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");
  const [profileError, setProfileError] = useState("");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [accountMessage, setAccountMessage] = useState("");
  const [accountError, setAccountError] = useState("");
  const [testState, setTestState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [testError, setTestError] = useState("");

  const sendTestEmail = async () => {
    setTestState("sending");
    setTestError("");
    try {
      const response = await fetch("/api/email/test", { method: "POST" });
      const payload = (await response.json()) as { ok?: boolean; error?: string | null };
      if (response.ok && payload.ok) {
        setTestState("sent");
        return;
      }
      setTestError(payload.error ?? "Could not send the test email.");
      setTestState("error");
    } catch {
      setTestError("Could not reach the email service.");
      setTestState("error");
    }
  };

  // "Members can message me" is a real account setting (profiles.allow_dms), not a local toggle.
  const [allowDms, setAllowDms] = useState(true);
  const [allowDmsSaving, setAllowDmsSaving] = useState(false);

  // WhatsApp contact + marketing consent live on the auth user's metadata (set at signup).
  const [whatsapp, setWhatsapp] = useState("");
  const [whatsappCountry, setWhatsappCountry] = useState<Country>(() => guessCountry("en"));
  const [whatsappMarketing, setWhatsappMarketing] = useState(false);
  const [whatsappNotifications, setWhatsappNotifications] = useState(true);
  const [whatsappSaving, setWhatsappSaving] = useState(false);
  const [whatsappMessage, setWhatsappMessage] = useState("");
  const [whatsappError, setWhatsappError] = useState("");

  useEffect(() => {
    void (async () => {
      const { data } = await supabase.auth.getUser();
      const metadata = (data.user?.user_metadata ?? {}) as {
        whatsapp?: string;
        whatsapp_marketing?: boolean;
        whatsapp_notifications?: boolean;
        password_length?: number;
      };
      setWhatsappMarketing(metadata.whatsapp_marketing === true);
      setWhatsappNotifications(metadata.whatsapp_notifications !== false);
      if (typeof metadata.password_length === "number" && metadata.password_length > 0) {
        setPasswordLength(metadata.password_length);
      }

      const stored = metadata.whatsapp;
      if (!stored) return;
      const parsed = parsePhoneNumberFromString(stored);
      if (parsed?.country) {
        setWhatsappCountry({
          iso: parsed.country,
          name: countryName(parsed.country, "en"),
          dial: `+${parsed.countryCallingCode}`,
        });
        setWhatsapp(parsed.nationalNumber);
      } else {
        setWhatsapp(stored);
      }
    })();
  }, [supabase]);

  const saveWhatsapp = async () => {
    setWhatsappError("");
    setWhatsappMessage("");
    const digits = whatsapp.replace(/\D/g, "");

    if (digits.length < 7) {
      setWhatsappError("Enter a valid WhatsApp number.");
      return;
    }

    setWhatsappSaving(true);
    const { error } = await supabase.auth.updateUser({
      data: { whatsapp: `${whatsappCountry.dial}${digits}`, whatsapp_marketing: whatsappMarketing },
    });
    setWhatsappSaving(false);

    if (error) {
      setWhatsappError(error.message);
      return;
    }

    setWhatsappMessage("WhatsApp preferences saved.");
  };

  const saveWhatsappNotifications = async (value: boolean) => {
    setWhatsappNotifications(value);
    const { error } = await supabase.auth.updateUser({ data: { whatsapp_notifications: value } });
    if (error) setWhatsappNotifications(!value);
  };

  useEffect(() => {
    if (!userId) return;
    void (async () => {
      const { data } = await supabase.from("profiles").select("allow_dms").eq("id", userId).maybeSingle();
      if (data) setAllowDms((data as { allow_dms: boolean | null }).allow_dms !== false);
    })();
  }, [userId, supabase]);

  const toggleAllowDms = async (value: boolean) => {
    if (!userId || allowDmsSaving) return;
    setAllowDms(value);
    setAllowDmsSaving(true);
    const { error } = await supabase.from("profiles").update({ allow_dms: value }).eq("id", userId);
    setAllowDmsSaving(false);
    if (error) setAllowDms(!value);
  };

  const uploadAvatar = async (file: File) => {
    setProfileError("");
    const extension = file.name.split(".").pop() ?? "png";
    const path = `${userId}-avatar.${extension}`;
    const { error } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });

    if (error) {
      setProfileError(`Avatar upload failed: ${error.message}`);
      return;
    }

    const { data } = supabase.storage.from("avatars").getPublicUrl(path);
    setAvatarUrl(`${data.publicUrl}?t=${Date.now()}`);
  };

  const [dirty, setDirty] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const initialProfile = useRef({
    fullName: profile?.full_name ?? "",
    username: profile?.username ?? "",
    bio: profile?.bio ?? "",
    avatarUrl: profile?.avatar_url ?? "",
    country: location?.country ?? "",
    city: location?.city ?? "",
  });

  useEffect(() => {
    const start = initialProfile.current;
    setDirty(
      fullName !== start.fullName ||
        username !== start.username ||
        bio !== start.bio ||
        avatarUrl !== start.avatarUrl ||
        country !== start.country ||
        city !== start.city
    );
  }, [fullName, username, bio, avatarUrl, country, city]);

  const resetProfile = () => {
    const start = initialProfile.current;
    setFullName(start.fullName);
    setUsername(start.username);
    setBio(start.bio);
    setAvatarUrl(start.avatarUrl);
    setCountry(start.country);
    setCity(start.city);
    setDirty(false);
  };

  const saveProfile = async (options?: { refresh?: boolean }) => {
    setSavingProfile(true);
    setProfileError("");
    setProfileMessage("");

    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: fullName.trim() || null,
        display_name: displayNameValue.trim() || null,
        username: username.trim() || null,
        bio: bio.trim() || null,
        avatar_url: avatarUrl.trim() || null,
        country: country || null,
        city: city.trim() || null,
      })
      .eq("id", userId);

    setSavingProfile(false);

    if (error) {
      setProfileError(error.message);
      return false;
    }

    initialProfile.current = {
      fullName,
      username,
      bio,
      avatarUrl,
      country,
      city,
    };
    setDirty(false);
    setProfileMessage("Profile updated.");
    if (options?.refresh !== false) router.refresh();
    return true;
  };

  /* Anything that leaves the profile form while it has unsaved edits asks first. */
  const guard = (action: () => void) => {
    if (!dirty) {
      action();
      return;
    }
    setPendingAction(() => action);
  };

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const onClick = (event: MouseEvent) => {
      if (pendingAction) return;
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      event.preventDefault();
      event.stopPropagation();
      guard(() => router.push(`${url.pathname}${url.search}${url.hash}` as never));
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty, pendingAction]);

  /* One "Update account" action commits both the WhatsApp contact and a typed password. */
  const applyPassword = async () => {
    setAccountMessage("");
    setAccountError("");
    if (!newPassword && !confirmPassword) return true;
    if (newPassword.length < 6) {
      setAccountError("Password must be at least 6 characters.");
      return false;
    }
    if (newPassword !== confirmPassword) {
      setAccountError("Passwords don't match.");
      return false;
    }
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
      data: { password_length: newPassword.length },
    });
    if (error) {
      setAccountError(error.message);
      return false;
    }
    setPasswordLength(newPassword.length);
    setNewPassword("");
    setConfirmPassword("");
    return true;
  };

  const updateAccount = async () => {
    setAccountMessage("");
    setAccountError("");

    const nextEmail = emailValue.trim();
    if (emailOpen && nextEmail && nextEmail !== email) {
      if (!/^\S+@\S+\.\S+$/.test(nextEmail)) {
        setAccountError("Enter a valid email address.");
        return;
      }
      const { error } = await supabase.auth.updateUser({ email: nextEmail });
      if (error) {
        setAccountError(error.message);
        return;
      }
    }

    const passwordOk = await applyPassword();
    if (!passwordOk) return;
    await saveWhatsapp();
    setAccountMessage(
      emailOpen && nextEmail && nextEmail !== email
        ? "Check your inbox to confirm the new email. Other changes are saved."
        : "Account updated."
    );
  };

  const signOut = async () => {
    await supabase.auth.signOut({ scope: "global" });
    window.location.href = "/login";
  };

  const deleteAccount = async () => {
    setDeleting(true);
    setDeleteError("");
    try {
      const response = await fetch("/api/account/delete", { method: "POST" });
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { error?: string };
        setDeleteError(payload.error ?? "Could not delete the account.");
        setDeleting(false);
        return;
      }
      await supabase.auth.signOut({ scope: "global" });
      window.location.href = "/";
    } catch {
      setDeleteError("Could not reach the server.");
      setDeleting(false);
    }
  };

  const [theme, setTheme] = useState<"dark" | "light">("dark");
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const saveTheme = () => {
    if (theme === "light") document.documentElement.dataset.theme = "light";
    else delete document.documentElement.dataset.theme;
    try {
      localStorage.setItem("noorspace.theme", theme);
    } catch {
      // storage can be unavailable; the theme still applies for this session
    }
  };

  const prefOf = (group: CommunitySummary & { membership_status?: string }) =>
    resolveGroupPref(prefs[group.slug], group.creator_id === userId || group.slug === MOTHER_COMMUNITY_SLUG);
  /* Settings list: the founding community first, then pinned ones (newest pin first), then the rest. */
  const listedGroups = [...groups].sort((a, b) => {
    const mother = Number(b.slug === MOTHER_COMMUNITY_SLUG) - Number(a.slug === MOTHER_COMMUNITY_SLUG);
    if (mother !== 0) return mother;
    const pin = Number(prefOf(b).pinned) - Number(prefOf(a).pinned);
    if (pin !== 0) return pin;
    return prefOf(b).pinnedAt - prefOf(a).pinnedAt;
  });
  const switcherGroups = groups.filter((group) => prefOf(group).inSwitcher);
  const activeGroups = groups.filter((group) => group.membership_status !== "pending");

  return (
    <div className="min-h-screen bg-ink">
      <TopBar
        isLoggedIn
        showTabs={false}
        groups={switcherGroups
          .filter((group) => group.membership_status !== "pending")
          .map(({ slug, name, avatar_url }) => ({ slug, name, avatar_url }))}
        viewer={{
          name: displayName(profile),
          avatar_url: profile?.avatar_url ?? null,
          username: profile?.username ?? null,
          email,
        }}
      />
      <GroupRail groups={activeGroups} currentSlug="" viewerId={userId} />

      <main className="mx-auto w-full max-w-[1085px] px-3 pb-24 pt-8 md:px-0">
        <div className="flex flex-col gap-8 md:flex-row">
          <nav className="w-full shrink-0 md:w-[273px]">
            {TABS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => guard(() => setTab(item))}
                className={`flex h-12 w-full items-center rounded-[10px] px-4 text-left text-[16px] font-bold leading-6 transition-colors ${
                  tab === item ? "bg-[#fae3ac] text-[#202124]" : "text-fg hover:bg-raise"
                }`}
              >
                {item}
              </button>
            ))}
          </nav>

          <section className="min-w-0 flex-1 self-start rounded-[10px] border-[0.8px] border-line bg-surface p-8">
            <h1 className="text-[20px] font-bold leading-[30px] text-fg">{tab}</h1>
            {tab === "Communities" && (
              <div>
                <p className="text-[16px] leading-6 text-mut">Drag and drop to reorder, pin to sidebar, or hide.</p>
                <div className="mt-8 flex flex-col gap-6">
                  {groups.length === 0 ? (
                    <p className="text-[14px] text-mut">
                      You haven&apos;t joined any communities yet.{" "}
                      <Link href="/discovery" className="text-link hover:underline">
                        Discover communities
                      </Link>
                    </p>
                  ) : (
                    listedGroups.map((group) => {
                      const owned = group.creator_id === userId;
                      const pending = group.membership_status === "pending";
                      const state = resolveGroupPref(prefs[group.slug], owned || group.slug === MOTHER_COMMUNITY_SLUG);
                      return (
                        <div key={group.id} className="flex h-[41px] items-center gap-x-3">
                          <Link href={`/${group.slug}`} className="shrink-0">
                            <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-[10px] bg-[#df1a1a] text-[14px] font-bold text-white">
                              {group.avatar_url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={group.avatar_url} alt="" className="h-full w-full object-cover" />
                              ) : (
                                group.name.charAt(0)
                              )}
                            </span>
                          </Link>
                          <div className="min-w-0 flex-1">
                            <Link href={`/${group.slug}`} className="block truncate text-[14px] font-bold leading-[21px] text-fg">
                              {group.name}
                            </Link>
                            <p className="truncate text-[13px] leading-[19.5px] text-mut">
                              {group.member_count ?? 0} member{(group.member_count ?? 0) === 1 ? "" : "s"} &bull;{" "}
                              {pending ? "Pending" : priceLabel(group)}
                            </p>
                          </div>
                          <div className="flex h-10 shrink-0 items-center gap-2">
                            <Link
                              href={`/${group.slug}`}
                              className="mr-2 flex h-10 w-[132px] shrink-0 items-center justify-center rounded-[4px] border-[0.8px] border-line text-[14px] font-bold text-mut transition-colors hover:text-fg"
                            >
                              Settings
                            </Link>
                            <button
                              type="button"
                              title={state.inSwitcher ? "Hide from group switcher" : "Show in group switcher"}
                              aria-pressed={state.inSwitcher}
                              onClick={() => writeCommunityPref(group.slug, { inSwitcher: !state.inSwitcher })}
                              className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-raise ${
                                state.inSwitcher ? "text-fg" : "text-[#6f6f6f] hover:text-mut"
                              }`}
                            >
                              {state.inSwitcher ? (
                                <Eye size={20} strokeWidth={2.5} />
                              ) : (
                                <EyeOff size={20} strokeWidth={1.75} />
                              )}
                            </button>
                            <button
                              type="button"
                              title={
                                pending
                                  ? "You can pin this once you're approved"
                                  : state.pinned
                                    ? "Unpin from sidebar"
                                    : "Pin to sidebar"
                              }
                              aria-pressed={state.pinned}
                              disabled={pending}
                              onClick={() => writeCommunityPref(group.slug, { pinned: !state.pinned, pinnedAt: state.pinned ? 0 : Date.now() })}
                              className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-raise disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent ${
                                state.pinned ? "text-fg" : "text-[#6f6f6f] hover:text-mut"
                              }`}
                            >
                              <Pin size={20} fill={state.pinned ? "currentColor" : "none"} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {tab === "Profile" && (
              <div className="mt-8 flex flex-col gap-8">
                <div className="flex items-center gap-6">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#df1a1a] text-[15px] font-bold text-white">
                    {avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      initialsFrom(displayName(profile))
                    )}
                  </span>
                  <label className="cursor-pointer text-[14px] leading-[21px] text-fg hover:underline">
                    Change profile photo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) void uploadAvatar(file);
                      }}
                    />
                  </label>
                </div>

                <div className="flex flex-col gap-4">
                  <div className="flex gap-4">
                    <label className={OUTLINED}>
                      <span className={OUTLINED_LABEL}>First Name</span>
                      <input
                        value={firstName}
                        onChange={(event) => setFullName(`${event.target.value} ${lastName}`.trim())}
                        className={OUTLINED_INPUT}
                      />
                    </label>
                    <label className={OUTLINED}>
                      <span className={OUTLINED_LABEL}>Last Name</span>
                      <input
                        value={lastName}
                        onChange={(event) => setFullName(`${firstName} ${event.target.value}`.trim())}
                        className={OUTLINED_INPUT}
                      />
                    </label>
                  </div>

                  <label className={OUTLINED}>
                    <span className={OUTLINED_LABEL}>URL</span>
                    <span className="flex h-full items-center px-3.5 text-[16px] leading-6 text-mut">
                      noorspace.com/@
                      <input
                        value={username}
                        onChange={(event) => setUsername(event.target.value.replace(/\s+/g, "-"))}
                        className="min-w-0 flex-1 bg-transparent text-fg outline-none"
                      />
                    </span>
                  </label>

                  <div>
                    <label className={`${OUTLINED} h-auto min-h-[66px]`}>
                      <span className={OUTLINED_LABEL}>Bio</span>
                      <textarea
                        value={bio}
                        onChange={(event) => setBio(event.target.value.slice(0, 150))}
                        rows={2}
                        className="block w-full resize-none bg-transparent px-3.5 pb-3 pt-[22px] text-[16px] leading-6 text-fg outline-none"
                      />
                    </label>
                    <p className="mt-1 text-right text-[13px] leading-[19.5px] text-mut">{bio.length} / 150</p>
                  </div>

                  <div className="flex gap-4">
                    <div className="flex-1">
                      <CountrySelect value={country} onChange={setCountry} />
                    </div>
                    <label className={`${OUTLINED} flex-1`}>
                      <span className={OUTLINED_LABEL}>City</span>
                      <input
                        value={city}
                        onChange={(event) => setCity(event.target.value)}
                        className={OUTLINED_INPUT}
                      />
                    </label>
                  </div>

                  <p className="flex items-center gap-2 text-[13px] leading-[19.5px] text-mut">
                    <MapPin size={16} />
                    Your country counts you on the community map. Only totals are shown.
                  </p>
                </div>

                {profileError && <p className="text-[13px] text-danger">{profileError}</p>}
                {profileMessage && <p className="text-[13px] text-ok">{profileMessage}</p>}

                <button
                  type="button"
                  onClick={() => void saveProfile()}
                  disabled={!dirty || savingProfile}
                  className={`flex h-12 w-[190px] items-center justify-center gap-2 rounded-[4px] text-[16px] font-bold uppercase transition-colors ${
                    dirty && !savingProfile
                      ? "bg-[#f5d97b] text-[#202124] hover:bg-[#f7e3a1]"
                      : "cursor-not-allowed bg-[#e4e4e4] text-[#909090]"
                  }`}
                >
                  {savingProfile && <Loader2 size={14} className="animate-spin" />}
                  Update profile
                </button>
              </div>
            )}

            {tab === "Account" && (
              <div className="mt-8 flex flex-col gap-8">
                <div>
                  <h3 className="text-[16px] font-bold leading-6 text-fg">Email</h3>
                  <div className="mt-1 flex items-center justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      {emailOpen ? (
                        <input
                          value={emailValue}
                          onChange={(event) => setEmailValue(event.target.value)}
                          type="email"
                          autoComplete="email"
                          className={FIELD}
                        />
                      ) : (
                        <p className="text-[14px] leading-[21px] text-fg">{email}</p>
                      )}
                    </div>
                    <button type="button" onClick={() => setEmailOpen(!emailOpen)} className={CARD_BUTTON}>
                      Change email
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className="text-[16px] font-bold leading-6 text-fg">Password</h3>
                  <div className="mt-1 flex items-center justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] leading-[21px] tracking-[0.12em] text-fg">
                        {"*".repeat(Math.min(Math.max(passwordLength, 6), 40))}
                      </p>
                    </div>
                    <button type="button" onClick={() => setPasswordOpen(!passwordOpen)} className={CARD_BUTTON}>
                      Change password
                    </button>
                  </div>

                  {passwordOpen && (
                    <div className="mt-4 flex flex-col gap-3">
                      <PasswordInput
                        value={newPassword}
                        onChange={(event) => setNewPassword(event.target.value)}
                        placeholder="New password"
                        className={FIELD}
                      />
                      <PasswordInput
                        value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                        placeholder="Confirm new password"
                        className={FIELD}
                      />
                    </div>
                  )}
                </div>

                <div>
                  <h3 className="text-[16px] font-bold leading-6 text-fg">WhatsApp</h3>
                  <div className="mt-3">
                    <PhoneField
                      value={whatsapp}
                      onChange={setWhatsapp}
                      country={whatsappCountry}
                      onCountryChange={setWhatsappCountry}
                    />
                  </div>
                  <p className="mt-2 text-[14px] leading-[21px] text-mut">
                    Used to contact you about your account. See our{" "}
                    <Link href="/legal?t=terms" className="text-link hover:underline">
                      terms
                    </Link>{" "}
                    and{" "}
                    <Link href="/legal?t=privacy" className="text-link hover:underline">
                      privacy policy
                    </Link>
                    .
                  </p>
                  <label className="mt-3 flex cursor-pointer items-start gap-2 text-[13px] leading-[19px] text-mut">
                    <input
                      type="checkbox"
                      checked={whatsappMarketing}
                      onChange={(event) => setWhatsappMarketing(event.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded-[3px] border border-line bg-surface accent-[#f5d97b]"
                    />
                    Send me community news, product updates and event announcements on WhatsApp.
                  </label>
                </div>

                <div>
                  <p className="text-[16px] font-bold leading-6 text-fg">Language</p>
                  <LanguageField value={locale} onChange={(next) => setLocale(next)} />
                </div>

                {whatsappError && <p className="text-[13px] text-danger">{whatsappError}</p>}
                {whatsappMessage && <p className="text-[13px] text-ok">{whatsappMessage}</p>}

                {accountError && <p className="text-[13px] text-danger">{accountError}</p>}
                {accountMessage && <p className="text-[13px] text-ok">{accountMessage}</p>}

                <button
                  type="button"
                  onClick={() => void updateAccount()}
                  disabled={whatsappSaving}
                  className="flex h-12 w-[190px] items-center justify-center gap-2 rounded-[4px] bg-[#f5d97b] text-[16px] font-bold uppercase text-[#202124] transition-colors hover:bg-[#f7e3a1] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {whatsappSaving && <Loader2 size={14} className="animate-spin" />}
                  Update account
                </button>

                <div className="flex items-start justify-between gap-4 border-t border-line pt-8">
                  <div className="min-w-0">
                    <h3 className="text-[16px] font-bold leading-6 text-fg">Log out of all devices</h3>
                    <p className="text-[14px] leading-[21px] text-fg">Log out of all active sessions on all devices.</p>
                  </div>
                  <button type="button" onClick={() => void signOut()} className={CARD_BUTTON}>
                    Log out everywhere
                  </button>
                </div>

                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="text-[16px] font-bold leading-6 text-fg">Delete account</h3>
                    <p className="text-[14px] leading-[21px] text-mut">
                      Removes your profile, posts and memberships, then signs you out everywhere. This cannot be undone.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteOpen(true)}
                    className="flex h-10 shrink-0 items-center rounded-[4px] border-[0.8px] border-[#f3c9c9] bg-[#fdecec] px-8 text-[14px] font-bold text-[#c0392b] transition-colors hover:bg-[#fbe0e0]"
                  >
                    Delete account
                  </button>
                </div>
              </div>
            )}

            {(tab === "Notifications" || tab === "Chat") && (
              <div className="mt-8 flex flex-col gap-8">
                {tab === "Notifications" ? (
                  <>
                    <NotificationPrefsForm />
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-[16px] font-bold leading-6 text-fg">WhatsApp notifications</p>
                        <p className="text-[14px] leading-[21px] text-mut">
                          {whatsapp
                            ? "Send account notifications on WhatsApp."
                            : "Add a WhatsApp number in Account to turn this on."}
                        </p>
                      </div>
                      <Switch on={whatsappNotifications} onChange={(value) => void saveWhatsappNotifications(value)} />
                    </div>
                    <div>
                      <p className="text-[16px] font-bold leading-6 text-fg">Email delivery</p>
                      <p className="text-[14px] leading-[21px] text-mut">
                        {emailReady ? `Connected Â· sending from ${emailFromAddress}` : "Not configured â€” add RESEND_API_KEY to .env.local."}
                      </p>
                      <button
                        type="button"
                        onClick={() => void sendTestEmail()}
                        disabled={!emailReady || testState === "sending"}
                        className={`${CARD_BUTTON} mt-3`}
                      >
                        {testState === "sending" ? "Sendingâ€¦" : "Send test email"}
                      </button>
                      {testState === "sent" && (
                        <p className="mt-2 text-[13px] text-ok">Test email sent to {email}. Check your inbox.</p>
                      )}
                      {testState === "error" && <p className="mt-2 text-[13px] text-danger">{testError}</p>}
                    </div>
                    <p className="text-[13px] leading-[19px] text-mut">
                      Preferences are saved to your account. Emails are delivered through Resend when email is connected.
                    </p>
                  </>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-[16px] font-bold leading-6 text-fg">Members can message me</p>
                        <p className="text-[14px] leading-[21px] text-mut">Allow direct messages from members of your communities.</p>
                      </div>
                      <Switch on={allowDms} onChange={(value) => void toggleAllowDms(value)} />
                    </div>
                    <p className="text-[11px] leading-5 text-dim">
                      Community owners and admins can always message you, even when this is off.
                    </p>
                  </>
                )}
              </div>
            )}

            {tab === "Affiliates" && (
              <div className="mt-5">
                <p className="text-[14px] leading-6 text-mut">
                  Earn 40% recurring commission for every community owner you refer.
                </p>
                <Link href="/affiliates" className="sk-btn mt-4">
                  View affiliate programme
                </Link>
              </div>
            )}

            {tab === "Payouts" && (
              <p className="mt-5 text-[16px] leading-6 text-mut">Payouts for community and affiliate earnings.</p>
            )}

            {tab === "Payment methods" && <div className="mt-5" />}

            {tab === "Payment history" && (
              <p className="mt-5 text-[16px] leading-6 text-mut">You have no payments.</p>
            )}

            {tab === "Theme" && (
              <div className="mt-5">
                <label className="block">
                  <span className="mb-1.5 block text-[13px] font-bold text-mut">Theme</span>
                  <select
                    value={theme}
                    onChange={(event) => setTheme(event.target.value as "dark" | "light")}
                    className="h-[52px] w-full rounded-[10px] border-[0.8px] border-line bg-surface px-4 text-[16px] text-fg outline-none focus:border-accent"
                  >
                    <option value="dark">Dark (default)</option>
                    <option value="light">Light</option>
                  </select>
                </label>
                <button
                  type="button"
                  onClick={saveTheme}
                  className="mt-6 h-12 w-full rounded-[4px] bg-accent text-[16px] font-bold text-[#202124] transition-opacity hover:opacity-90"
                >
                  SAVE
                </button>
              </div>
            )}
          </section>
        </div>
      </main>

      {deleteOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 px-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-[380px] rounded-[10px] border-[0.8px] border-line bg-surface p-6">
            <p className="text-[18px] font-bold leading-[27px] text-fg">Delete your account?</p>
            <p className="mt-1 text-[14px] leading-[21px] text-mut">
              Your profile, posts and memberships are removed and every session is signed out. This cannot be undone.
            </p>
            {deleteError && <p className="mt-3 text-[13px] text-danger">{deleteError}</p>}
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setDeleteOpen(false);
                  setDeleteError("");
                }}
                className="flex h-10 items-center rounded-[4px] border-[0.8px] border-line px-4 text-[14px] font-bold text-fg hover:bg-raise"
              >
                Keep account
              </button>
              <button
                type="button"
                onClick={() => void deleteAccount()}
                disabled={deleting}
                className="flex h-10 items-center gap-2 rounded-[4px] border-[0.8px] border-[#f3c9c9] bg-[#fdecec] px-4 text-[14px] font-bold text-[#c0392b] hover:bg-[#fbe0e0] disabled:opacity-60"
              >
                {deleting && <Loader2 size={13} className="animate-spin" />}
                Delete account
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingAction && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/50 px-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-[360px] rounded-[10px] border-[0.8px] border-line bg-surface p-6">
            <p className="text-[18px] font-bold leading-[27px] text-fg">Save your changes?</p>
            <p className="mt-1 text-[14px] leading-[21px] text-mut">
              You have unsaved profile changes. Save them before you leave?
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  resetProfile();
                  const action = pendingAction;
                  setPendingAction(null);
                  action();
                }}
                className="flex h-10 items-center rounded-[4px] border-[0.8px] border-line px-4 text-[14px] font-bold text-fg hover:bg-raise"
              >
                Discard
              </button>
              <button
                type="button"
                onClick={async () => {
                  const ok = await saveProfile({ refresh: false });
                  if (!ok) return;
                  const action = pendingAction;
                  setPendingAction(null);
                  action();
                }}
                disabled={savingProfile}
                className="flex h-10 items-center gap-2 rounded-[4px] bg-[#f5d97b] px-4 text-[14px] font-bold text-[#202124] hover:bg-[#f7e3a1] disabled:opacity-60"
              >
                {savingProfile && <Loader2 size={13} className="animate-spin" />}
                Save changes
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
