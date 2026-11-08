import Link from "next/link";

const LINKS = [
  { href: "/discovery", label: "Community" },
  { href: "/affiliates", label: "Affiliates" },
  { href: "/support", label: "Support" },
  { href: "/pricing", label: "Pricing" },
  { href: "/privacy", label: "Privacy" },
  { href: "/legal", label: "Legal" },
];

export default function SiteFooter() {
  return (
    <footer className="border-t border-white/[0.07] px-4 py-8 md:px-8">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-6 gap-y-3 text-[13px] text-dim">
        {LINKS.map((link) => (
          <Link key={link.href} href={link.href} className="hover:text-white">
            {link.label}
          </Link>
        ))}
        <span className="ml-auto">© 2026 noOrSpace</span>
      </div>
    </footer>
  );
}
