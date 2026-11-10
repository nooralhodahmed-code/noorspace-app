"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import Logo from "./Logo";
import PasswordInput from "./PasswordInput";
import PhoneField, { countryName, guessCountry, type Country } from "./PhoneField";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { createClient } from "@/utils/supabase/client";
import { COUNTRIES } from "@/lib/countries";
import NotificationPrefsForm from "./NotificationPrefsForm";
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
  groups: CommunitySummary[];
  initialTab?: string;
  location?: { country: string | null; city: string | null } | null;
  emailReady?: boolean;
  emailFromAddress?: string;
};

function Switch({ on, onChange }: { on: boolean; onChange: (value: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      aria-pressed={on}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-accent" : "bg-white/15"}`}
    >
      <span className={`absolute top-0.5 h-5 w-5 rounded-full transition-transform ${on ? "left-[22px] bg-ink" : "left-0.5 bg-white/70"}`} />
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
  const initial = (TABS.find((tab) => tab.toLowerCase() === (initialTab ?? "").toLowerCase()) ?? "Account") as Tab;
  const [tab, setTab] = useState<Tab>(initial);

  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [displayNameValue, setDisplayNameValue] = useState(profile?.display_name ?? "");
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
      };
      setWhatsappMarketing(metadata.whatsapp_marketing === true);
      setWhatsappNotifications(metadata.whatsapp_notifications !== false);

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

  const saveProfile = async () => {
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
      return;
    }

    setProfileMessage("Profile updated.");
    router.refresh();
  };

  const changePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setAccountMessage("");
    setAccountError("");

    if (newPassword.length < 6) {
      setAccountError("Password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setAccountError("Passwords don't match.");
      return;
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      setAccountError(error.message);
      return;
    }

    setNewPassword("");
    setConfirmPassword("");
    setAccountMessage("Password updated.");
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    window.location.href = "/login";
  };

  return (
    <div className="min-h-screen bg-ink">
      <header className="flex h-14 items-center justify-between px-5 md:px-8">
        <Logo />
        <Link href="/discovery" className="text-sm font-semibold text-white/75 hover:text-white">
          Back to communities
        </Link>
      </header>

      <main className="mx-auto w-full max-w-[1100px] px-4 pb-24 pt-8 md:px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-[340px_1fr]">
          <nav className="space-y-1">
            {TABS.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setTab(item)}
                className={`block w-full rounded-lg px-4 py-3 text-left text-[19px] font-semibold transition-colors ${
                  tab === item ? "bg-accent text-ink" : "text-white/75 hover:bg-white/5 hover:text-white"
                }`}
              >
                {item}
              </button>
            ))}
          </nav>

          <section className="rounded-xl border border-white/[0.07] bg-surface-2 p-6">
            <h1 className="text-[24px] font-bold text-white">{tab}</h1>

            {tab === "Communities" && (
              <div className="mt-5 space-y-3">
                {groups.length === 0 ? (
                  <p className="text-[14px] text-mut">
                    You haven&apos;t joined any communities yet.{" "}
                    <Link href="/discovery" className="text-link hover:underline">
                      Discover communities
                    </Link>
                  </p>
                ) : (
                  groups.map((group) => (
                    <div
                      key={group.id}
                      className="flex items-center gap-3 rounded-lg border border-white/[0.07] p-3"
                    >
                      <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg bg-surface-3 text-[13px] font-bold text-white">
                        {group.avatar_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={group.avatar_url} alt="" className="h-full w-full object-cover" />
                        ) : (
                          group.name.charAt(0)
                        )}
                      </span>
                      <div className="min-w-0">
                        <Link href={`/${group.slug}`} className="block truncate text-[15px] font-semibold text-white hover:underline">
                          {group.name}
                        </Link>
                        <p className="text-[12px] text-dim">
                          {group.member_count ?? 0} members · {priceLabel(group)}
                        </p>
                      </div>
                      <Link href={`/${group.slug}`} className="sk-btn ml-auto h-9 px-3 text-[11px]">
                        Open
                      </Link>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === "Profile" && (
              <div className="mt-5 space-y-4">
                <div className="flex items-center gap-4">
                  <span className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-surface-3 text-xl font-bold text-white">
                    {avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      initialsFrom(displayName(profile))
                    )}
                  </span>
                  <label className="sk-btn h-9 cursor-pointer px-3 text-[11px]">
                    Change photo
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

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1.5 block text-[13px] font-semibold text-mut">Full name</span>
                    <input value={fullName} onChange={(event) => setFullName(event.target.value)} className="sk-input h-11 text-sm" />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-[13px] font-semibold text-mut">Display name</span>
                    <input
                      value={displayNameValue}
                      onChange={(event) => setDisplayNameValue(event.target.value)}
                      className="sk-input h-11 text-sm"
                    />
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="mb-1.5 block text-[13px] font-semibold text-mut">Username</span>
                    <input value={username} onChange={(event) => setUsername(event.target.value)} className="sk-input h-11 text-sm" />
                  </label>
                  <label className="block sm:col-span-2">
                    <span className="mb-1.5 block text-[13px] font-semibold text-mut">Bio</span>
                    <textarea
                      value={bio}
                      onChange={(event) => setBio(event.target.value.slice(0, 160))}
                      rows={3}
                      className="w-full resize-none rounded-lg border border-white/10 bg-surface p-3 text-sm text-white outline-none focus:border-white/25"
                    />
                    <span className="text-[11px] text-dim">{bio.length}/160</span>
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-[13px] font-semibold text-mut">Country</span>
                    <select
                      value={country}
                      onChange={(event) => setCountry(event.target.value)}
                      className="sk-input h-11 text-sm"
                    >
                      <option value="">Not set</option>
                      {COUNTRIES.map((item) => (
                        <option key={item.code} value={item.code}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-[13px] font-semibold text-mut">City</span>
                    <input
                      value={city}
                      onChange={(event) => setCity(event.target.value)}
                      placeholder="e.g. Cairo"
                      className="sk-input h-11 text-sm"
                    />
                  </label>
                  <p className="text-[11px] text-dim sm:col-span-2">
                    Your country is used to count members on the community map. Only totals are shown — never your exact location.
                  </p>
                </div>

                {profileError && <p className="text-[13px] text-red-300">{profileError}</p>}
                {profileMessage && <p className="text-[13px] text-ok">{profileMessage}</p>}

                <button type="button" onClick={saveProfile} disabled={savingProfile} className="sk-btn sk-btn-accent">
                  {savingProfile && <Loader2 size={14} className="animate-spin" />}
                  Update profile
                </button>
              </div>
            )}

            {tab === "Account" && (
              <div className="mt-5 space-y-6">
                <div>
                  <p className="text-[13px] font-semibold text-mut">Email</p>
                  <p className="mt-1 text-[15px] text-white">{email}</p>
                </div>

                <div className="border-t border-white/[0.07] pt-5">
                  <p className="text-[13px] font-semibold text-mut">WhatsApp</p>
                  <p className="mt-1 text-[12px] text-dim">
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
                  <div className="mt-3">
                    <PhoneField
                      value={whatsapp}
                      onChange={setWhatsapp}
                      country={whatsappCountry}
                      onCountryChange={setWhatsappCountry}
                    />
                  </div>
                  <label className="mt-3 flex cursor-pointer items-start gap-2 text-[12px] leading-[18px] text-mut">
                    <input
                      type="checkbox"
                      checked={whatsappMarketing}
                      onChange={(event) => setWhatsappMarketing(event.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded-[3px] border border-line bg-surface accent-[#f5d97b]"
                    />
                    Send me community news, product updates and event announcements on WhatsApp.
                  </label>
                  {whatsappError && <p className="mt-2 text-[13px] text-red-300">{whatsappError}</p>}
                  {whatsappMessage && <p className="mt-2 text-[13px] text-ok">{whatsappMessage}</p>}
                  <button
                    type="button"
                    onClick={() => void saveWhatsapp()}
                    disabled={whatsappSaving}
                    className="sk-btn mt-3 h-9 px-3 text-[12px]"
                  >
                    {whatsappSaving ? "Saving…" : "Save WhatsApp"}
                  </button>
                </div>

                <form onSubmit={changePassword} className="space-y-3 border-t border-white/[0.07] pt-5">
                  <p className="text-[13px] font-semibold text-mut">Change password</p>
                  <PasswordInput
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    placeholder="New password"
                    className="sk-input h-11 text-sm"
                  />
                  <PasswordInput
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Confirm new password"
                    className="sk-input h-11 text-sm"
                  />
                  {accountError && <p className="text-[13px] text-red-300">{accountError}</p>}
                  {accountMessage && <p className="text-[13px] text-ok">{accountMessage}</p>}
                  <button type="submit" className="sk-btn">
                    Change password
                  </button>
                </form>

                <div className="border-t border-white/[0.07] pt-5">
                  <p className="text-[13px] font-semibold text-mut">Log out</p>
                  <button type="button" onClick={signOut} className="sk-btn mt-2 border-danger/50 text-danger">
                    Log out of this device
                  </button>
                </div>
              </div>
            )}

            {(tab === "Notifications" || tab === "Chat") && (
              <div className="mt-5 space-y-4">
                {tab === "Notifications" ? (
                  <>
                    <NotificationPrefsForm />
                    <div className="rounded-lg border border-white/10 p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-[14px] font-semibold text-white">WhatsApp notifications</p>
                          <p className="mt-1 text-[12px] text-dim">
                            {whatsapp
                              ? "Send account notifications on WhatsApp."
                              : "Add a WhatsApp number in Account to turn this on."}
                          </p>
                        </div>
                        <Switch on={whatsappNotifications} onChange={(value) => void saveWhatsappNotifications(value)} />
                      </div>
                    </div>
                    <div className="rounded-lg border border-white/10 p-4">
                      <p className="text-[14px] font-semibold text-white">Email delivery</p>
                      <p className="mt-1 text-[12px] text-dim">
                        {emailReady ? `Connected · sending from ${emailFromAddress}` : "Not configured — add RESEND_API_KEY to .env.local."}
                      </p>
                      <button
                        type="button"
                        onClick={() => void sendTestEmail()}
                        disabled={!emailReady || testState === "sending"}
                        className="sk-btn mt-3 h-9 px-3 text-[12px]"
                      >
                        {testState === "sending" ? "Sending…" : "Send test email"}
                      </button>
                      {testState === "sent" && (
                        <p className="mt-2 text-[12px] text-ok">Test email sent to {email}. Check your inbox.</p>
                      )}
                      {testState === "error" && <p className="mt-2 text-[12px] text-danger">{testError}</p>}
                    </div>
                    <p className="text-[11px] text-dim">
                      Preferences are saved to your account. Emails are delivered through Resend when email is connected.
                    </p>
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="text-[14px] font-semibold text-white">Members can message me</p>
                        <p className="text-[12px] text-dim">Allow direct messages from members of your communities.</p>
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

            {tab === "Theme" && (
              <div className="mt-5">
                <div className="flex items-center justify-between rounded-lg border border-white/[0.07] p-4">
                  <div>
                    <p className="text-[14px] font-semibold text-white">Dark theme</p>
                    <p className="text-[12px] text-dim">Skool-style dark theme is active.</p>
                  </div>
                  <span className="rounded-full bg-accent px-3 py-1 text-[11px] font-bold text-ink">Active</span>
                </div>
                <p className="mt-3 text-[12px] text-dim">Light theme is not implemented yet.</p>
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
                <p className="mt-3 text-[12px] text-dim">Referral tracking and payouts are not enabled yet.</p>
              </div>
            )}

            {tab === "Payouts" && (
              <p className="mt-5 text-[14px] text-mut">
                Payouts are not enabled yet. Once payments are connected, your earnings and payout methods will appear
                here.
              </p>
            )}

            {(tab === "Payment methods" || tab === "Payment history") && (
              <p className="mt-5 text-[14px] text-mut">
                No payment {tab === "Payment history" ? "history" : "methods"} yet. Checkout will be connected at the
                payments stage.
              </p>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
