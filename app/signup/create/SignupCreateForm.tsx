"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import Logo from "@/components/skool/Logo";
import PasswordInput from "@/components/skool/PasswordInput";
import { createClient } from "@/utils/supabase/client";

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
};

export default function SignupCreateForm({ next, signedIn, userId }: Props) {
  const router = useRouter();
  const supabase = createClient();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [communityName, setCommunityName] = useState("");
  const [slug, setSlug] = useState("");
  const [error, setError] = useState("");
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [loading, setLoading] = useState(false);

  const joinMode = Boolean(next);
  // RULE 3: a session already exists, so never ask for account fields again.
  const accountStep = !signedIn;
  const loginHref = next ? `/login?next=${encodeURIComponent(next)}` : "/login";

  const onNameChange = (value: string) => {
    setCommunityName(value.slice(0, 30));
    setSlug(slugify(value));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");

    // Signed in already: the community page joins idempotently and skips re-joining.
    if (joinMode && signedIn) {
      router.push(next!);
      router.refresh();
      return;
    }

    if (joinMode) {
      if (!fullName || !email || !password) {
        setError("Please fill in every field.");
        return;
      }
      if (password.length < 6) {
        setError("Password must be at least 6 characters.");
        return;
      }

      setLoading(true);
      const redirectTo = `${window.location.origin}/auth/callback${next ? `?next=${encodeURIComponent(next)}` : ""}`;
      const { data: joinData, error: joinError } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: redirectTo, data: { full_name: fullName } },
      });

      if (joinError) {
        const alreadyRegistered = joinError.message.toLowerCase().includes("already registered");
        setError(alreadyRegistered ? "That email already has an account. Log in and we will add you to the community." : joinError.message);
        setNeedsLogin(alreadyRegistered);
        setLoading(false);
        return;
      }

      if (!joinData.session) {
        setNeedsConfirmation(true);
        setLoading(false);
        return;
      }

      router.push(next ?? "/discovery");
      router.refresh();
      return;
    }

    if (!communityName.trim() || !slug) {
      setError("Give your community a name.");
      return;
    }

    let creatorId = userId;

    if (!signedIn) {
      if (!fullName || !email || !password) {
        setError("Please fill in every field.");
        return;
      }
      if (password.length < 6) {
        setError("Password must be at least 6 characters.");
        return;
      }
    }

    setLoading(true);

    if (!signedIn) {
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: { full_name: fullName, community_name: communityName, community_slug: slug },
        },
      });

      if (authError) {
        setError(authError.message);
        setLoading(false);
        return;
      }

      if (!authData.session || !authData.user) {
        setNeedsConfirmation(true);
        setLoading(false);
        return;
      }

      creatorId = authData.user.id;
    }

    if (!creatorId) {
      setError("Please sign in again.");
      setLoading(false);
      return;
    }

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
      setError(communityError.message);
      setLoading(false);
      return;
    }

    // No membership insert here: trg_add_creator_membership creates the owner row on
    // community insert. Adding one manually duplicated it and doubled the member count.
    router.push(`/${community.slug}`);
    router.refresh();
  };

  if (needsConfirmation) {
    return (
      <div className="min-h-screen bg-ink">
        <header className="flex h-14 items-center px-5">
          <Logo />
        </header>
        <main className="mx-auto w-full max-w-[440px] px-5 pt-24 text-center">
          <h1 className="text-[28px] font-bold text-white">Confirm your email</h1>
          <p className="mt-3 text-[15px] leading-6 text-mut">
            We sent a confirmation link to <span className="text-white">{email}</span>. Confirm your email, then log in to
            {joinMode ? " finish joining the community." : " finish setting up your community."}
          </p>
          <Link href={loginHref} className="sk-btn sk-btn-accent mt-8 h-12 w-full">
            Go to log in
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ink">
      <header className="flex h-14 items-center justify-between px-5 md:px-8">
        <Logo />
        <Link href={loginHref} className="text-sm font-semibold text-white/75 hover:text-white">
          Log In
        </Link>
      </header>

      <main className="mx-auto w-full max-w-[480px] px-5 pb-24 pt-12">
        <h1 className="text-[30px] font-bold leading-tight text-white">
          {joinMode ? (signedIn ? "Join this community" : "Create your account") : "Create your community"}
        </h1>
        <p className="mt-2 text-[15px] text-mut">
          {joinMode
            ? signedIn
              ? "You are signed in, so we will add you to this community."
              : "Sign up and you will be added to the community."
            : "You can change this later."}
        </p>

        <form onSubmit={submit} className="mt-8 space-y-4">
          {accountStep && (
            <>
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-mut">Your name</label>
                <input value={fullName} onChange={(event) => setFullName(event.target.value)} className="sk-input" />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-mut">Email</label>
                <input
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="sk-input"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-mut">Password</label>
                <PasswordInput
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="sk-input"
                />
              </div>
            </>
          )}

          {!joinMode && (
            <>
              {accountStep && <div className="sk-divider my-2" />}

              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-mut">Group name</label>
                <input
                  value={communityName}
                  onChange={(event) => onNameChange(event.target.value)}
                  maxLength={30}
                  className="sk-input"
                />
                <div className="mt-1 flex items-center justify-between text-[11px] text-dim">
                  <span>You can change this later</span>
                  <span>{communityName.length} / 30</span>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-mut">Community URL</label>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-dim">noorspace.com/</span>
                  <input
                    value={slug}
                    onChange={(event) => setSlug(slugify(event.target.value))}
                    className="sk-input h-11 flex-1 text-sm"
                  />
                </div>
              </div>
            </>
          )}

          {error && (
            <p className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-red-300">{error}</p>
          )}

          {needsLogin && (
            <Link href={loginHref} className="sk-btn h-12 w-full text-[15px]">
              Log in to finish joining
            </Link>
          )}

          <button type="submit" disabled={loading} className="sk-btn sk-btn-accent h-12 w-full disabled:opacity-60">
            {loading && <Loader2 size={16} className="animate-spin" />}
            {joinMode ? (signedIn ? "Join community" : "Sign up and join") : "Create community"}
          </button>

          <p className="text-center text-[12px] text-dim">
            By continuing you agree to the terms of service and privacy policy.
          </p>
        </form>
      </main>
    </div>
  );
}
