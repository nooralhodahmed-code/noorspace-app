"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import PhoneField, { guessCountry, type Country } from "@/components/skool/PhoneField";
import { useLocale } from "@/components/skool/LocaleProvider";
import { createClient } from "@/utils/supabase/client";

/* Skool opens onboarding as a dialog over the landing page, not as a page of its own.
   The dialog follows the app theme (dark by default, light when the toggle says so).
   Step 1 (guest only): First name / Last name / Email / WhatsApp / Password → Sign Up.
   Step 2 (or immediately, for a signed-in visitor): the group name, then the group is created.
   Sign Up only creates the account; the group is created from "Create community". */

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

type Props = {
  next: string | null;
  signedIn: boolean;
  userId: string | null;
  mode?: "account" | "community";
};

function FloatingInput({
  label,
  type = "text",
  value,
  onChange,
  autoComplete,
  autoFocus,
  onBlur,
}: {
  label: string;
  type?: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
  autoFocus?: boolean;
  onBlur?: () => void;
}) {
  return (
    <div className="relative">
      <input
        type={type}
        value={value}
        autoComplete={autoComplete}
        autoFocus={autoFocus}
        placeholder=" "
        onBlur={onBlur}
        onChange={(event) => onChange(event.target.value)}
        className="peer h-[52px] w-full rounded-[6px] border border-line bg-surface-3 px-[14px] text-[16px] text-fg outline-none focus:border-mut"
      />
      <label className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 bg-surface-3 px-1 text-[16px] text-dim transition-all peer-focus:top-0 peer-focus:text-[13px] peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:text-[13px]">
        {label}
      </label>
    </div>
  );
}

export default function SignupCreateForm({ next, signedIn, userId, mode = "community" }: Props) {
  const router = useRouter();
  const supabase = createClient();
  const { locale } = useLocale();

  // The server already resolved the session; the client check below only corrects a stale render.
  const [sessionUser, setSessionUser] = useState<{ id: string; email?: string } | null>(
    signedIn && userId ? { id: userId } : null
  );
  const [authChecked, setAuthChecked] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const { data } = await supabase.auth.getUser();
      if (cancelled) return;
      if (data.user) {
        setSessionUser({ id: data.user.id, email: data.user.email ?? undefined });
        if (mode === "account") router.push("/");
      }
      setAuthChecked(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [supabase, mode, router]);

  const joinMode = Boolean(next);
  const isSignedIn = Boolean(sessionUser);

  const [step, setStep] = useState<"account" | "group">("account");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [whatsappMarketing, setWhatsappMarketing] = useState(false);
  const [country, setCountry] = useState<Country>(() => guessCountry(locale));
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [communityName, setCommunityName] = useState("");
  const [slug, setSlug] = useState("");
  const [error, setError] = useState("");
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [loading, setLoading] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [phoneTouched, setPhoneTouched] = useState(false);

  const effectiveStep = mode === "account" ? "account" : isSignedIn ? "group" : step;

  // Every field has to be filled and valid before Sign Up does anything. The WhatsApp number is
  // checked against the selected country's real numbering plan, not a fixed digit count.
  const phoneDigits = whatsapp.replace(/\D/g, "");
  const phoneValid = phoneDigits.length > 0 && Boolean(parsePhoneNumberFromString(phoneDigits, country.iso)?.isValid());
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
  const passwordsMatch = password.length >= 6 && password === confirmPassword;
  const accountValid =
    Boolean(firstName.trim()) && Boolean(lastName.trim()) && emailValid && phoneValid && passwordsMatch;
  const groupValid = Boolean(communityName.trim()) && Boolean(slug);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") router.push("/");
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [router, isSignedIn]);

  const createAccount = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");

    const name = `${firstName.trim()} ${lastName.trim()}`.trim();
    const digits = whatsapp.replace(/\D/g, "");

    if (!accountValid) {
      setError("Please fill in every field correctly.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const phone = `${country.dial}${digits}`;
    setLoading(true);

    if (joinMode) {
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next!)}`;
      const { data, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: redirectTo, data: { full_name: name, whatsapp: phone } },
      });

      if (authError) {
        const alreadyRegistered = authError.message.toLowerCase().includes("already registered");
        setError(
          alreadyRegistered
            ? "That email already has an account. Log in and we will add you to the community."
            : authError.message
        );
        setLoading(false);
        return;
      }

      if (!data.session) {
        setNeedsConfirmation(true);
        setLoading(false);
        return;
      }

      router.push(next!);
      router.refresh();
      return;
    }

    const { data, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: { full_name: name, whatsapp: phone, whatsapp_marketing: whatsappMarketing, flow: mode },
      },
    });

    if (authError) {
      const alreadyRegistered = authError.message.toLowerCase().includes("already registered");
      setError(alreadyRegistered ? "That email already has an account. Log in to continue." : authError.message);
      setLoading(false);
      return;
    }

    if (!data.session || !data.user) {
      setNeedsConfirmation(true);
      setLoading(false);
      return;
    }

    if (mode === "account") {
      // Sign Up only creates the account; it always lands on the home page.
      router.push("/");
      router.refresh();
      return;
    }

    setSessionUser({ id: data.user.id, email: data.user.email ?? undefined });
    setStep("group");
    setLoading(false);
  };

  const createCommunity = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");

    if (!communityName.trim() || !slug) {
      setError("Give your community a name.");
      return;
    }

    const creatorId = sessionUser?.id ?? null;
    if (!creatorId) {
      setError("Please sign in again.");
      return;
    }

    setLoading(true);

    const { data: community, error: communityError } = await supabase
      .from("communities")
      .insert({
        creator_id: creatorId,
        name: communityName.trim(),
        slug,
        description: "",
        is_published: true,
      })
      .select("id, slug")
      .single();

    if (communityError) {
      setError(communityError.code === "23505" ? "That URL is already taken." : communityError.message);
      setLoading(false);
      return;
    }

    // No membership insert here: trg_add_creator_membership creates the owner row on insert.
    router.push(`/${community.slug}`);
    router.refresh();
  };

  if (!authChecked) {
    return (
      <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4">
        <div className="flex h-24 w-[454px] items-center justify-center rounded-[10px] bg-surface-3">
          <Loader2 size={18} className="animate-spin text-dim" />
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[80] flex overflow-y-auto bg-black/60 p-4">
      <div className="m-auto w-[454px] max-w-full rounded-[10px] border border-line bg-surface-3 p-8 text-fg shadow-[0_18px_50px_rgba(0,0,0,0.45)]">
        <div className="text-center text-[22px] font-extrabold tracking-tight">
          <span className="text-accent">noOr</span>
          <span className="text-fg">Space</span>
        </div>

        {needsConfirmation ? (
          <div className="mt-6 text-center">
            <p className="text-[23px] font-bold leading-[35px]">Confirm your email</p>
            <p className="mt-3 text-[14px] leading-6 text-mut">
              We sent a confirmation link to <span className="font-semibold text-fg">{email}</span>. Confirm it, then log
              in to{" "}
              {joinMode
                ? "finish joining the community."
                : mode === "account"
                  ? "continue."
                  : "finish setting up your community."}
            </p>
            <Link
              href={joinMode ? `/login?next=${encodeURIComponent(next!)}` : "/login"}
              className="mt-6 flex h-12 w-full items-center justify-center rounded-[4px] bg-accent text-[16px] font-bold text-ink"
            >
              Go to log in
            </Link>
          </div>
        ) : effectiveStep === "account" ? (
          <form onSubmit={createAccount}>
            <p className="mt-6 text-center text-[23px] font-bold leading-[35px]">Create your noOrSpace account</p>

            <div className="mt-6 space-y-3">
              <FloatingInput label="First name" value={firstName} onChange={setFirstName} autoComplete="given-name" autoFocus />
              <FloatingInput label="Last name" value={lastName} onChange={setLastName} autoComplete="family-name" />
              <FloatingInput
                label="Email"
                type="email"
                value={email}
                onChange={setEmail}
                autoComplete="email"
                onBlur={() => setEmailTouched(true)}
              />
              {emailTouched && email.trim().length > 0 && !emailValid && (
                <p className="px-1 text-[12px] text-danger">Enter a valid email address.</p>
              )}
              <PhoneField
                value={whatsapp}
                onChange={setWhatsapp}
                country={country}
                onCountryChange={setCountry}
                onBlur={() => setPhoneTouched(true)}
              />
              {phoneTouched && phoneDigits.length > 0 && !phoneValid && (
                <p className="px-1 text-[12px] text-danger">Enter a valid number for {country.name}.</p>
              )}
              <div className="px-1">
                <p className="text-[12px] leading-[18px] text-dim">
                  We use your WhatsApp number to contact you about your account. See our{" "}
                  <Link href="/legal?t=terms" className="text-link hover:underline">
                    terms
                  </Link>{" "}
                  and{" "}
                  <Link href="/legal?t=privacy" className="text-link hover:underline">
                    privacy policy
                  </Link>
                  .
                </p>
                <label className="mt-2 flex cursor-pointer items-start gap-2 text-[12px] leading-[18px] text-mut">
                  <input
                    type="checkbox"
                    checked={whatsappMarketing}
                    onChange={(event) => setWhatsappMarketing(event.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded-[3px] border border-line bg-surface accent-[#f5d97b]"
                  />
                  Send me community news, product updates and event announcements on WhatsApp.
                </label>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  autoComplete="new-password"
                  placeholder=" "
                  onChange={(event) => setPassword(event.target.value)}
                  className="peer h-[52px] w-full rounded-[6px] border border-line bg-surface-3 pl-[14px] pr-11 text-[16px] text-fg outline-none focus:border-mut"
                />
                <label className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 bg-surface-3 px-1 text-[16px] text-dim transition-all peer-focus:top-0 peer-focus:text-[13px] peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:text-[13px]">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-dim hover:text-fg"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>

              <div className="relative">
                <input
                  type={showConfirm ? "text" : "password"}
                  value={confirmPassword}
                  autoComplete="new-password"
                  placeholder=" "
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className="peer h-[52px] w-full rounded-[6px] border border-line bg-surface-3 pl-[14px] pr-11 text-[16px] text-fg outline-none focus:border-mut"
                />
                <label className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 bg-surface-3 px-1 text-[16px] text-dim transition-all peer-focus:top-0 peer-focus:text-[13px] peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:text-[13px]">
                  Confirm password
                </label>
                <button
                  type="button"
                  onClick={() => setShowConfirm((value) => !value)}
                  aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                  className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-dim hover:text-fg"
                >
                  {showConfirm ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {confirmPassword.length > 0 && password !== confirmPassword && (
                <p className="px-1 text-[12px] text-danger">Passwords do not match.</p>
              )}
              {password.length > 0 && password.length < 6 && (
                <p className="px-1 text-[12px] text-danger">Password must be at least 6 characters.</p>
              )}
            </div>

            {error && <p className="mt-3 text-[13px] text-danger">{error}</p>}

            <button
              type="submit"
              disabled={loading || !accountValid}
              className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-[4px] bg-accent text-[16px] font-bold text-ink transition-colors disabled:cursor-not-allowed disabled:bg-line disabled:text-dim"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              Sign Up
            </button>

            <p className="mt-4 text-center text-[12px] leading-5 text-dim">
              By signing up, you accept our{" "}
              <Link href="/legal?t=terms" className="text-link hover:underline">
                terms
              </Link>{" "}
              and{" "}
              <Link href="/legal?t=privacy" className="text-link hover:underline">
                privacy policy
              </Link>
              .
            </p>

            <div className="mt-6 text-center text-[16px] text-fg">
              Already have an account?{" "}
              <Link
                href={joinMode ? `/login?next=${encodeURIComponent(next!)}` : "/login"}
                className="text-link hover:underline"
              >
                Log in
              </Link>
            </div>
          </form>
        ) : joinMode ? (
          <div className="mt-6 text-center">
            <p className="text-[23px] font-bold leading-[35px]">Join this community</p>
            <p className="mt-2 text-[14px] text-mut">
              You are signed in as <span className="font-semibold text-fg">{sessionUser?.email}</span>.
            </p>
            <Link
              href={next!}
              className="mt-6 flex h-12 w-full items-center justify-center rounded-[4px] bg-accent text-[16px] font-bold text-ink"
            >
              Join community
            </Link>
          </div>
        ) : (
          <form onSubmit={createCommunity}>
            <p className="mt-6 text-center text-[23px] font-bold leading-[35px]">Create your community</p>
            <p className="mt-2 text-center text-[14px] text-mut">You can change this later.</p>

            <div className="mt-6 space-y-3">
              <FloatingInput
                label="Group name"
                value={communityName}
                onChange={(value) => {
                  setCommunityName(value.slice(0, 30));
                  setSlug(slugify(value));
                }}
                autoFocus
              />
              <div className="flex h-[52px] items-center rounded-[6px] border border-line bg-surface-3 pl-[14px]">
                <span className="shrink-0 text-[16px] text-dim">noorspace.com/</span>
                <input
                  value={slug}
                  onChange={(event) => setSlug(slugify(event.target.value))}
                  className="h-full min-w-0 flex-1 bg-transparent pr-[14px] text-[16px] text-fg outline-none"
                />
              </div>
            </div>

            {error && <p className="mt-3 text-[13px] text-danger">{error}</p>}

            <button
              type="submit"
              disabled={loading || !groupValid}
              className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-[4px] bg-accent text-[16px] font-bold text-ink transition-colors disabled:cursor-not-allowed disabled:bg-line disabled:text-dim"
            >
              {loading && <Loader2 size={16} className="animate-spin" />}
              Create community
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
