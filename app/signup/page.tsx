import Link from "next/link";
import Logo from "@/components/skool/Logo";

const SHOWCASE = [
  { title: "Your community", emoji: "💬", className: "from-[#2f4f7d] to-[#1d3557]" },
  { title: "Your classroom", emoji: "🎓", className: "from-[#4b533f] to-[#2c3425]" },
  { title: "Your calendar", emoji: "📅", className: "from-[#5b4636] to-[#33261d]" },
];

export const metadata = {
  title: "Create your community · noOrSpace",
};

export default function SignupPage() {
  return (
    <div className="min-h-screen bg-ink">
      <header className="flex h-14 items-center justify-between px-5 md:px-8">
        <Logo />
        <Link href="/login" className="text-sm font-semibold text-white/75 hover:text-white">
          Log In
        </Link>
      </header>

      <main className="mx-auto w-full max-w-[1200px] px-5 pb-24 pt-10 md:pt-16">
        <div className="text-center">
          <h1 className="mx-auto max-w-[760px] text-[38px] font-bold leading-[1.1] tracking-tight text-white md:text-[52px]">
            Build a community around your passion
          </h1>
          <p className="mt-4 text-[17px] text-mut">Get discovered by 30 million users</p>
          <p className="mt-1 text-[17px] text-mut">Join 200k communities earning $1 billion per year</p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
          {SHOWCASE.map((item) => (
            <div
              key={item.title}
              className={`relative flex aspect-[4/3] flex-col items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br ${item.className}`}
            >
              <span className="text-4xl">{item.emoji}</span>
              <p className="mt-3 text-[15px] font-semibold text-white/80">{item.title}</p>
            </div>
          ))}
        </div>

        <div className="mx-auto mt-8 flex max-w-[560px] items-center gap-4 rounded-xl border border-white/10 bg-surface-2 p-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-surface-3 text-xl">✍️</span>
          <div className="min-w-0">
            <p className="text-[15px] font-bold text-white">Calligraphy School</p>
            <p className="text-[13px] text-mut">Earns $6,237/month</p>
          </div>
          <span className="ml-auto rounded-full bg-ok/15 px-3 py-1 text-[11px] font-bold text-ok">Live</span>
        </div>

        <div className="mt-10 flex flex-col items-center gap-3">
          <Link href="/signup/create" className="sk-btn sk-btn-accent h-12 px-10 text-sm">
            Create your community
          </Link>
          <p className="text-[13px] text-dim">14-day free trial · No credit card required</p>
        </div>

        <div className="mt-16 border-t border-white/[0.07] pt-6 text-center text-[13px] text-dim">
          <Link href="/pricing" className="hover:text-white">
            Pricing
          </Link>
          <span className="px-3">·</span>
          <span>Privacy and terms</span>
        </div>
      </main>
    </div>
  );
}
