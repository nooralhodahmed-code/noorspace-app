import Link from "next/link";
import Logo from "@/components/skool/Logo";
import SiteFooter from "@/components/skool/SiteFooter";

export const metadata = { title: "Privacy · noOrSpace" };

const SECTIONS = [
  {
    title: "What we collect",
    body: "Account details (name, email), profile information you add, content you post, and the communities you join. Payment details are handled by our payment provider, not stored by us.",
  },
  {
    title: "How we use it",
    body: "To run your account, show your communities and posts, send notifications you request, prevent abuse, and improve the product.",
  },
  {
    title: "What we share",
    body: "Your public profile, posts, and community memberships are visible to other members. We do not sell personal data.",
  },
  {
    title: "Your choices",
    body: "You can edit or delete your profile data, leave communities, and request account deletion from settings.",
  },
  {
    title: "Cookies",
    body: "We use essential cookies to keep you signed in and to remember your preferences.",
  },
  {
    title: "Contact",
    body: "For privacy requests, contact us through the support page.",
  },
];

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-ink">
      <header className="flex h-14 items-center justify-between px-5 md:px-8">
        <Logo />
        <Link href="/login" className="text-sm font-semibold text-white/75 hover:text-white">
          Log In
        </Link>
      </header>

      <main className="mx-auto w-full max-w-[760px] flex-1 px-5 py-12">
        <h1 className="text-[36px] font-bold text-white">Privacy Policy</h1>
        <p className="mt-2 text-[14px] text-dim">Last updated: November 2026</p>

        <div className="mt-8 space-y-8 text-[15px] leading-7 text-mut">
          {SECTIONS.map((section) => (
            <section key={section.title}>
              <h2 className="text-[20px] font-bold text-white">{section.title}</h2>
              <p className="mt-2">{section.body}</p>
            </section>
          ))}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
