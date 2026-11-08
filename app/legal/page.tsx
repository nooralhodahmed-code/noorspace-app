import Link from "next/link";
import Logo from "@/components/skool/Logo";
import SiteFooter from "@/components/skool/SiteFooter";

export const metadata = { title: "Legal · noOrSpace" };

export default function LegalPage() {
  return (
    <div className="flex min-h-screen flex-col bg-ink">
      <header className="flex h-14 items-center justify-between px-5 md:px-8">
        <Logo />
        <Link href="/login" className="text-sm font-semibold text-white/75 hover:text-white">
          Log In
        </Link>
      </header>

      <main className="mx-auto w-full max-w-[760px] flex-1 px-5 py-12">
        <h1 className="text-[36px] font-bold text-white">Legal</h1>
        <p className="mt-2 text-[14px] text-dim">Last updated: November 2026</p>

        <div className="mt-8 space-y-8 text-[15px] leading-7 text-mut">
          <section>
            <h2 className="text-[20px] font-bold text-white">1. Terms of Service</h2>
            <p className="mt-2">
              By creating an account or using noOrSpace, you agree to these terms. You are responsible for the content
              you publish and for keeping your account credentials secure. You may not use the platform to distribute
              unlawful, harmful, or infringing content.
            </p>
          </section>

          <section>
            <h2 className="text-[20px] font-bold text-white">2. Communities and memberships</h2>
            <p className="mt-2">
              Community owners set the rules and pricing for their communities. Paid memberships renew automatically
              until cancelled. Refunds are handled by the community owner unless required by law.
            </p>
          </section>

          <section>
            <h2 className="text-[20px] font-bold text-white">3. Payments</h2>
            <p className="mt-2">
              Payments are processed by third-party payment providers. noOrSpace does not store full card details.
              Platform fees are shown on the pricing page.
            </p>
          </section>

          <section>
            <h2 className="text-[20px] font-bold text-white">4. Content and conduct</h2>
            <p className="mt-2">
              You retain ownership of the content you post. You grant noOrSpace a licence to host and display it while
              your account is active. Harassment, spam, and content that violates the law are not permitted.
            </p>
          </section>

          <section>
            <h2 className="text-[20px] font-bold text-white">5. Termination</h2>
            <p className="mt-2">
              You may delete your account at any time. We may suspend accounts that violate these terms or put the
              platform at risk.
            </p>
          </section>

          <section>
            <h2 className="text-[20px] font-bold text-white">6. Contact</h2>
            <p className="mt-2">
              Questions about these terms? Visit the{" "}
              <Link href="/support" className="text-link hover:underline">
                support page
              </Link>
              .
            </p>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
