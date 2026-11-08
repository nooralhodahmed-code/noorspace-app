import Link from "next/link";
import Logo from "@/components/skool/Logo";
import SiteFooter from "@/components/skool/SiteFooter";
import CopyField from "@/components/skool/CopyField";
import { getViewer } from "@/lib/communities";

export const metadata = { title: "Affiliates · noOrSpace" };

const STEPS = [
  { title: "Join the programme", body: "Your unique referral link is generated automatically the first time you open this page." },
  { title: "Share noOrSpace", body: "Invite creators who want to build a community, courses, and events in one place." },
  { title: "Earn for life", body: "Earn 40% of the monthly subscription of every community owner you refer, for as long as they stay." },
];

export default async function AffiliatesPage() {
  const { supabase, user } = await getViewer();

  let code: string | null = null;
  let clicks = 0;
  let referrals = 0;

  if (user) {
    const { data: generated } = await supabase.rpc("ensure_affiliate_code");
    if (typeof generated === "string" && generated) {
      code = generated;
      const [{ data: row }, { count }] = await Promise.all([
        supabase.from("affiliate_codes").select("clicks").eq("user_id", user.id).maybeSingle(),
        supabase.from("affiliate_referrals").select("id", { count: "exact", head: true }).eq("referrer_id", user.id),
      ]);
      clicks = (row as { clicks: number } | null)?.clicks ?? 0;
      referrals = count ?? 0;
    }
  }

  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const link = code ? `${base}/r/${code}` : null;

  return (
    <div className="flex min-h-screen flex-col bg-ink">
      <header className="flex h-14 items-center justify-between px-5 md:px-8">
        <Logo />
        {user ? (
          <Link href="/settings" className="text-sm font-semibold text-white/75 hover:text-white">
            Your settings
          </Link>
        ) : (
          <Link href="/login" className="text-sm font-semibold text-white/75 hover:text-white">
            Log In
          </Link>
        )}
      </header>

      <main className="mx-auto w-full max-w-[900px] flex-1 px-5 py-14">
        <div className="text-center">
          <h1 className="text-[40px] font-bold leading-tight text-white">Earn 40% for life</h1>
          <p className="mx-auto mt-3 max-w-xl text-[16px] leading-7 text-mut">
            Refer community owners to noOrSpace and earn recurring commission on their subscription.
          </p>
          {!user && (
            <Link href="/signup" className="sk-btn sk-btn-accent mt-7 h-11 px-6">
              Start earning
            </Link>
          )}
        </div>

        {user && (
          <div className="mt-10 rounded-xl border border-white/[0.07] bg-surface-2 p-6">
            <h2 className="text-[18px] font-bold text-white">Your affiliate dashboard</h2>
            {link ? (
              <>
                <CopyField label="Your referral link" value={link} />
                <div className="mt-5 grid grid-cols-3 gap-3">
                  <div className="rounded-lg border border-white/[0.07] bg-ink p-4">
                    <p className="text-[24px] font-bold text-white">{clicks}</p>
                    <p className="mt-1 text-[12px] text-dim">Link clicks</p>
                  </div>
                  <div className="rounded-lg border border-white/[0.07] bg-ink p-4">
                    <p className="text-[24px] font-bold text-white">{referrals}</p>
                    <p className="mt-1 text-[12px] text-dim">Signups</p>
                  </div>
                  <div className="rounded-lg border border-white/[0.07] bg-ink p-4">
                    <p className="text-[24px] font-bold text-white">$0</p>
                    <p className="mt-1 text-[12px] text-dim">Earnings</p>
                  </div>
                </div>
                <p className="mt-4 text-[12px] text-dim">
                  Earnings unlock once subscription billing goes live. Clicks and signups are tracked now.
                </p>
              </>
            ) : (
              <p className="mt-3 text-[14px] text-mut">
                Your referral link could not be created right now. Refresh the page to try again.
              </p>
            )}
          </div>
        )}

        <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <div key={step.title} className="rounded-xl border border-white/[0.07] bg-surface-2 p-5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-[13px] font-bold text-ink">
                {index + 1}
              </span>
              <h2 className="mt-3 text-[16px] font-bold text-white">{step.title}</h2>
              <p className="mt-2 text-[14px] leading-6 text-mut">{step.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 rounded-xl border border-white/[0.07] bg-surface-2 p-6">
          <h2 className="text-[18px] font-bold text-white">Programme details</h2>
          <ul className="mt-3 space-y-2 text-[14px] leading-6 text-mut">
            <li>• 40% recurring commission on referred subscriptions.</li>
            <li>• Paid monthly after a 30-day holding period.</li>
            <li>• Track clicks, signups, and earnings from your dashboard.</li>
            <li>• Self-referrals and fraudulent signups are not eligible.</li>
          </ul>
          <p className="mt-4 text-[12px] text-dim">
            Affiliate payouts are not enabled yet. The programme page and referral link are live; payout processing is
            on the roadmap.
          </p>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
