"use client";

import { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import Logo from "@/components/skool/Logo";

const COMMON_FEATURES = [
  "Unlimited members",
  "Unlimited courses",
  "Unlimited videos",
  "Unlimited live calls",
  "Custom URL",
  "Affiliates",
];

const PLANS = [
  {
    id: "hobby",
    name: "Hobby",
    monthly: 9,
    yearly: 90,
    fee: "10% transaction fee",
    note: null as string | null,
  },
  {
    id: "pro",
    name: "Pro",
    monthly: 99,
    yearly: 990,
    fee: "2.9% transaction fee",
    note: "Good choice!!",
  },
];

export default function PricingPage() {
  const [yearly, setYearly] = useState(false);

  return (
    <div className="min-h-screen bg-ink">
      <header className="flex h-14 items-center justify-between px-5 md:px-8">
        <Logo />
        <Link href="/login" className="text-sm font-semibold text-white/75 hover:text-white">
          Log In
        </Link>
      </header>

      <main className="mx-auto w-full max-w-[1100px] px-5 pb-24 pt-10 md:pt-14">
        <div className="text-center">
          <h1 className="text-[38px] font-bold leading-tight tracking-tight text-white md:text-[44px]">Simple pricing</h1>

          <div className="mt-6 inline-flex flex-col items-center gap-2">
            <span className="rounded-full bg-accent px-3 py-1 text-[11px] font-bold text-ink">2 months free!</span>
            <div className="flex rounded-lg border border-white/10 bg-surface-2 p-1">
              <button
                type="button"
                onClick={() => setYearly(false)}
                className={`rounded-md px-6 py-2 text-sm font-semibold transition-colors ${
                  !yearly ? "bg-white text-ink" : "text-mut hover:text-white"
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setYearly(true)}
                className={`rounded-md px-6 py-2 text-sm font-semibold transition-colors ${
                  yearly ? "bg-white text-ink" : "text-mut hover:text-white"
                }`}
              >
                Yearly
              </button>
            </div>
          </div>
        </div>

        <div className="mx-auto mt-10 grid max-w-[920px] grid-cols-1 gap-6 md:grid-cols-2">
          {PLANS.map((plan) => {
            const price = yearly ? plan.yearly : plan.monthly;
            return (
              <div
                key={plan.id}
                className={`relative flex flex-col rounded-xl border bg-surface-2 p-6 md:p-8 ${
                  plan.note ? "border-accent/60" : "border-white/[0.08]"
                }`}
              >
                {plan.note && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-accent px-3 py-1 text-[11px] font-bold text-ink">
                    {plan.note}
                  </span>
                )}

                <h2 className="text-[24px] font-bold text-white">{plan.name}</h2>

                <div className="mt-3 flex items-end gap-1">
                  <span className="text-[44px] font-bold leading-none text-white">${price}</span>
                  <span className="pb-1 text-[15px] text-mut">/{yearly ? "year" : "month"}</span>
                </div>
                {yearly && <p className="mt-1 text-[12px] text-dim">${(price / 12).toFixed(2)}/month, billed yearly</p>}

                <ul className="mt-7 space-y-3.5">
                  {COMMON_FEATURES.map((feature) => (
                    <li key={feature} className="flex items-center gap-3 text-[15px] text-white/85">
                      <Check size={16} className="shrink-0 text-accent" strokeWidth={3} />
                      {feature}
                    </li>
                  ))}
                  <li className="flex items-center gap-3 text-[15px] text-white/85">
                    <Check size={16} className="shrink-0 text-accent" strokeWidth={3} />
                    {plan.fee}
                  </li>
                </ul>

                <Link
                  href={`/signup/create?plan=${plan.id}`}
                  className={`sk-btn mt-8 h-12 w-full ${plan.note ? "sk-btn-accent" : ""}`}
                >
                  Try for free
                </Link>
              </div>
            );
          })}
        </div>

        <p className="mt-8 text-center text-[13px] text-dim">
          14-day free trial on all plans. Cancel anytime. Payment integration coming soon.
        </p>
      </main>
    </div>
  );
}
