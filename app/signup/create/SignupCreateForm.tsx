"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import Logo from "@/components/skool/Logo";
import { createClient } from "@/utils/supabase/client";

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export default function SignupCreateForm({ next }: { next: string | null }) {
  const router = useRouter();
  const supabase = createClient();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [communityName, setCommunityName] = useState("");
  const [slug, setSlug] = useState("");
  const [tags, setTags] = useState("");
  const [plan, setPlan] = useState<"free" | "subscription">("free");
  const [error, setError] = useState("");
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [loading, setLoading] = useState(false);

  const joinMode = Boolean(next);

  const onNameChange = (value: string) => {
    setCommunityName(value);
    setSlug(slugify(value));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");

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
        setError(joinError.message);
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

    if (!fullName || !email || !password || !communityName || !slug) {
      setError("Please fill in every field.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);

    const tagList = tags
      .split(",")
      .map((tag) => tag.trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 8);

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        data: {
          full_name: fullName,
          community_name: communityName,
          community_slug: slug,
          community_plan: plan,
          community_tags: tagList,
        },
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

    const { data: community, error: communityError } = await supabase
      .from("communities")
      .insert({
        creator_id: authData.user.id,
        name: communityName,
        slug,
        description: "",
        is_published: true,
        pricing_type: plan,
        price_amount: plan === "free" ? 0 : 9,
        price_currency: "USD",
        billing_interval: "month",
        settings: { tags: tagList },
      })
      .select("id, slug")
      .single();

    if (communityError) {
      setError(communityError.message);
      setLoading(false);
      return;
    }

    await supabase.from("memberships").insert({
      community_id: community.id,
      member_id: authData.user.id,
      status: "active",
    });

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
          <Link href="/login" className="sk-btn sk-btn-accent mt-8 h-12 w-full">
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
        <Link href="/login" className="text-sm font-semibold text-white/75 hover:text-white">
          Log In
        </Link>
      </header>

      <main className="mx-auto w-full max-w-[480px] px-5 pb-24 pt-12">
        <h1 className="text-[30px] font-bold leading-tight text-white">
          {joinMode ? "Create your account" : "Create your community"}
        </h1>
        <p className="mt-2 text-[15px] text-mut">
          {joinMode ? "Sign up and you will be added to the community." : "Set up your account and your first community."}
        </p>

        <form onSubmit={submit} className="mt-8 space-y-4">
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
            <input
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="sk-input"
            />
          </div>

          {!joinMode && (
            <>
              <div className="sk-divider my-2" />

              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-mut">Community name</label>
                <input value={communityName} onChange={(event) => onNameChange(event.target.value)} className="sk-input" />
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

              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-mut">Tags</label>
                <input
                  value={tags}
                  onChange={(event) => setTags(event.target.value)}
                  placeholder="ai, automation, marketing"
                  className="sk-input h-11 text-sm"
                />
                <p className="mt-1 text-[11px] text-dim">Comma separated. Used by discovery filters.</p>
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-mut">Pricing</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPlan("free")}
                    className={`rounded-lg border px-4 py-3 text-sm font-semibold ${
                      plan === "free" ? "border-accent bg-accent/10 text-white" : "border-white/10 text-mut"
                    }`}
                  >
                    Free
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlan("subscription")}
                    className={`rounded-lg border px-4 py-3 text-sm font-semibold ${
                      plan === "subscription" ? "border-accent bg-accent/10 text-white" : "border-white/10 text-mut"
                    }`}
                  >
                    $9/month
                  </button>
                </div>
              </div>
            </>
          )}

          {error && (
            <p className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-red-300">{error}</p>
          )}

          <button type="submit" disabled={loading} className="sk-btn sk-btn-accent h-12 w-full disabled:opacity-60">
            {loading && <Loader2 size={16} className="animate-spin" />}
            {joinMode ? "Sign up and join" : "Create community"}
          </button>

          <p className="text-center text-[12px] text-dim">
            By continuing you agree to the terms of service and privacy policy.
          </p>
        </form>
      </main>
    </div>
  );
}
