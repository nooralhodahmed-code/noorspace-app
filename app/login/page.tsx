"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import Logo from "@/components/skool/Logo";
import PasswordInput from "@/components/skool/PasswordInput";
import { createClient } from "@/utils/supabase/client";

const REMEMBERED_EMAIL_KEY = "noorspace.login.email";

function safeNext(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return null;
  return value;
}

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Skool fills the email back in; we keep it until "Remember me" is turned off.
  // It has to run after mount because localStorage does not exist during prerender.
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(REMEMBERED_EMAIL_KEY);
      if (saved) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setEmail(saved);
        setRemember(true);
      }
    } catch {
      /* storage blocked — nothing to restore */
    }
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });

    if (authError) {
      setError(authError.message === "Invalid login credentials" ? "Incorrect email or password." : authError.message);
      setLoading(false);
      return;
    }

    const next = safeNext(new URLSearchParams(window.location.search).get("next"));

    try {
      if (remember) window.localStorage.setItem(REMEMBERED_EMAIL_KEY, email.trim());
      else window.localStorage.removeItem(REMEMBERED_EMAIL_KEY);
    } catch {
      /* storage blocked — the login itself already succeeded */
    }

    router.push(next ?? "/discovery");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-ink">
      <header className="flex h-14 items-center px-5">
        <Logo />
      </header>

      <main className="mx-auto w-full max-w-[400px] px-5 pb-24 pt-16 md:pt-24">
        <h1 className="text-center text-[30px] font-bold leading-tight text-white">Log in to noOrSpace</h1>

        <form onSubmit={submit} className="mt-8 space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-[13px] font-semibold text-mut">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="sk-input"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 block text-[13px] font-semibold text-mut">
              Password
            </label>
            <PasswordInput
              id="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="sk-input"
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-[14px] text-mut">
              <input
                type="checkbox"
                checked={remember}
                onChange={(event) => setRemember(event.target.checked)}
                className="h-4 w-4 rounded-[3px] border border-[#444] bg-surface accent-[#f5d97b]"
              />
              Remember me
            </label>
            <Link href="/forgot-password" className="text-[14px] text-link hover:underline">
              Forgot password?
            </Link>
          </div>

          {error && (
            <p className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-red-300">{error}</p>
          )}

          <button type="submit" disabled={loading} className="sk-btn sk-btn-accent h-12 w-full disabled:opacity-60">
            {loading && <Loader2 size={16} className="animate-spin" />}
            Log In
          </button>
        </form>

        <p className="mt-6 text-center text-[15px] text-mut">
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="text-link hover:underline">
            Sign up for free
          </Link>
        </p>
      </main>
    </div>
  );
}
