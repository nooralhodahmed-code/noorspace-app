"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import Logo from "@/components/skool/Logo";
import PasswordInput from "@/components/skool/PasswordInput";
import { createClient } from "@/utils/supabase/client";

export default function UpdatePasswordPage() {
  const supabase = createClient();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [checking, setChecking] = useState(true);
  const [linkInvalid, setLinkInvalid] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const linkError = params.get("error") ?? params.get("error_code");

    const check = async () => {
      if (linkError) {
        setLinkInvalid(true);
        setChecking(false);
        return;
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) setLinkInvalid(true);
      setChecking(false);
    };

    void check();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords don't match.");
      return;
    }

    setLoading(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setLoading(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setDone(true);
  };

  if (done) {
    return (
      <div className="min-h-screen bg-ink">
        <header className="flex h-14 items-center px-5">
          <Logo />
        </header>
        <main className="mx-auto w-full max-w-[400px] px-5 pb-24 pt-16 text-center md:pt-24">
          <h1 className="text-[30px] font-bold leading-tight text-white">Password updated</h1>
          <p className="mt-3 text-[15px] leading-6 text-mut">You can now log in with your new password.</p>
          <Link href="/login" className="sk-btn sk-btn-accent mt-8 h-12 w-full">
            Log in
          </Link>
        </main>
      </div>
    );
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink">
        <Loader2 size={22} className="animate-spin text-mut" />
      </div>
    );
  }

  if (linkInvalid) {
    return (
      <div className="min-h-screen bg-ink">
        <header className="flex h-14 items-center px-5">
          <Logo />
        </header>
        <main className="mx-auto w-full max-w-[400px] px-5 pb-24 pt-16 text-center md:pt-24">
          <h1 className="text-[30px] font-bold leading-tight text-white">This link has expired</h1>
          <p className="mt-3 text-[15px] leading-6 text-mut">
            Reset links can only be used once, and they expire after an hour. Request a fresh one and try again.
          </p>
          <Link href="/forgot-password" className="sk-btn sk-btn-accent mt-8 h-12 w-full">
            Send a new link
          </Link>
          <Link href="/login" className="mt-4 inline-block text-[14px] text-link hover:underline">
            Back to log in
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ink">
      <header className="flex h-14 items-center px-5">
        <Logo />
      </header>

      <main className="mx-auto w-full max-w-[400px] px-5 pb-24 pt-16 md:pt-24">
        <h1 className="text-center text-[30px] font-bold leading-tight text-white">Set a new password</h1>

        <form onSubmit={submit} className="mt-8 space-y-4">
          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-mut">New password</label>
            <PasswordInput
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="sk-input"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-mut">Confirm password</label>
            <PasswordInput
              autoComplete="new-password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              className="sk-input"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-red-300">{error}</p>
          )}

          <button type="submit" disabled={loading} className="sk-btn sk-btn-accent h-12 w-full disabled:opacity-60">
            {loading && <Loader2 size={16} className="animate-spin" />}
            Update password
          </button>
        </form>
      </main>
    </div>
  );
}
