"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import Logo from "@/components/skool/Logo";
import { createClient } from "@/utils/supabase/client";

export default function ForgotPasswordPage() {
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!email) {
      setError("Enter your email address.");
      return;
    }
    setLoading(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/update-password`,
    });
    setLoading(false);

    if (resetError) {
      setError(resetError.message);
      return;
    }
    setSent(true);
  };

  return (
    <div className="min-h-screen bg-ink">
      <header className="flex h-14 items-center px-5">
        <Logo />
      </header>

      <main className="mx-auto w-full max-w-[400px] px-5 pb-24 pt-16 md:pt-24">
        <h1 className="text-center text-[30px] font-bold leading-tight text-white">Reset your password</h1>

        {sent ? (
          <div className="mt-8 text-center">
            <p className="text-[15px] leading-6 text-mut">
              If an account exists for <span className="text-white">{email}</span>, we sent a password reset link.
            </p>
            <Link href="/login" className="sk-btn mt-6 w-full">
              Back to log in
            </Link>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-8 space-y-4">
            <p className="text-center text-[15px] leading-6 text-mut">
              Enter your email and we&apos;ll send you a reset link.
            </p>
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

            {error && (
              <p className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-red-300">{error}</p>
            )}

            <button type="submit" disabled={loading} className="sk-btn sk-btn-accent h-12 w-full disabled:opacity-60">
              {loading && <Loader2 size={16} className="animate-spin" />}
              Send reset link
            </button>

            <p className="text-center text-[14px] text-mut">
              <Link href="/login" className="text-link hover:underline">
                Back to log in
              </Link>
            </p>
          </form>
        )}
      </main>
    </div>
  );
}
