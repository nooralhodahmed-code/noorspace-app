"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

const REMEMBERED_EMAIL_KEY = "noorspace.login.email";

function safeNext(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return null;
  return value;
}

/* Log in is a popup over the landing page, with the same shell as the sign-up dialog. */
export default function LoginDialog() {
  const router = useRouter();
  const supabase = createClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Skool fills the email back in; we keep it until "Remember me" is turned off.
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

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") router.push("/");
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [router]);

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

    // Land in the user's own group: their last created community, else Discovery.
    router.push(next ?? "/home");
    router.refresh();
  };

  return (
    <div className="fixed inset-0 z-[80] flex overflow-y-auto bg-black/60 p-4">
      <div className="m-auto w-[454px] max-w-full rounded-[10px] border border-line bg-surface-3 p-8 text-fg shadow-[0_18px_50px_rgba(0,0,0,0.45)]">
        <div className="text-center text-[22px] font-extrabold tracking-tight">
          <span className="text-accent">noOr</span>
          <span className="text-fg">Space</span>
        </div>

        <p className="mt-6 text-center text-[23px] font-bold leading-[35px]">Log in to noOrSpace</p>

        <form onSubmit={submit} className="mt-6">
          <div className="space-y-3">
            <div className="relative">
              <input
                type="email"
                autoComplete="email"
                value={email}
                placeholder=" "
                onChange={(event) => setEmail(event.target.value)}
                className="peer h-[52px] w-full rounded-[6px] border border-line bg-surface-3 px-[14px] text-[16px] text-fg outline-none focus:border-mut"
              />
              <label className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 bg-surface-3 px-1 text-[16px] text-dim transition-all peer-focus:top-0 peer-focus:text-[13px] peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:text-[13px]">
                Email
              </label>
            </div>

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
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
          </div>

          <div className="mt-3 flex items-center justify-between gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-[14px] text-mut">
              <input
                type="checkbox"
                checked={remember}
                onChange={(event) => setRemember(event.target.checked)}
                className="h-4 w-4 rounded-[3px] border border-line bg-surface accent-[#f5d97b]"
              />
              Remember me
            </label>
            <Link href="/forgot-password" className="text-[14px] text-link hover:underline">
              Forgot password?
            </Link>
          </div>

          {error && <p className="mt-3 text-[13px] text-danger">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-[4px] bg-accent text-[16px] font-bold text-ink disabled:opacity-60"
          >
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
      </div>
    </div>
  );
}
