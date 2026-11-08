"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, Loader2, Search } from "lucide-react";
import Logo from "@/components/skool/Logo";
import SiteFooter from "@/components/skool/SiteFooter";
import { createClient } from "@/utils/supabase/client";

const FAQS = [
  {
    q: "How do I create a community?",
    a: "Go to Create your community, choose a name and URL, then pick Free or $9/month. You can change the plan later.",
  },
  {
    q: "How do I join a community?",
    a: "Open any community and select Join group. Free communities join instantly; paid communities require checkout.",
  },
  {
    q: "How do levels and points work?",
    a: "You earn 1 point each time another member likes your post or comment. Points unlock levels and level-gated features such as posting and chat.",
  },
  {
    q: "How do I cancel a paid membership?",
    a: "Open the community, select Settings, then Membership, and choose Leave group. Paid billing cancellation is coming with the payment integration.",
  },
  {
    q: "Can I change my community URL?",
    a: "Community URLs are set at creation. Contact support if you need to change one.",
  },
  {
    q: "How do I report a member or a post?",
    a: "Use the report option on the post or profile, or contact support with a link to the content.",
  },
];

export default function SupportPage() {
  const supabase = createClient();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return FAQS;
    return FAQS.filter((faq) => `${faq.q} ${faq.a}`.toLowerCase().includes(needle));
  }, [query]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!name || !contact || !message) {
      setError("Please fill in every field.");
      return;
    }

    setSending(true);
    const { error: insertError } = await supabase.from("support_requests").insert({
      name,
      whatsapp: contact,
      subject: message,
    });
    setSending(false);

    if (insertError) {
      setError(`Could not send your request: ${insertError.message}`);
      return;
    }

    setSent(true);
    setName("");
    setContact("");
    setMessage("");
  };

  return (
    <div className="flex min-h-screen flex-col bg-ink">
      <header className="flex h-14 items-center justify-between px-5 md:px-8">
        <Logo />
        <Link href="/login" className="text-sm font-semibold text-white/75 hover:text-white">
          Log In
        </Link>
      </header>

      <main className="mx-auto w-full max-w-[900px] flex-1 px-5 py-12">
        <div className="text-center">
          <h1 className="text-[38px] font-bold text-white">How can we help?</h1>
          <div className="relative mx-auto mt-6 max-w-[560px]">
            <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/35" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search the help center"
              className="h-12 w-full rounded-xl border border-white/10 bg-surface-2 pl-11 pr-4 text-[15px] text-white outline-none placeholder:text-white/30 focus:border-white/25"
            />
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
          <div className="divide-y divide-white/[0.07] overflow-hidden rounded-xl border border-white/[0.07] bg-surface-2">
            {filtered.length === 0 ? (
              <p className="p-6 text-[14px] text-mut">No articles match “{query}”.</p>
            ) : (
              filtered.map((faq) => {
                const isOpen = open === faq.q;
                return (
                  <div key={faq.q}>
                    <button
                      type="button"
                      onClick={() => setOpen(isOpen ? null : faq.q)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                    >
                      <span className="text-[15px] font-semibold text-white">{faq.q}</span>
                      <ChevronDown size={16} className={`shrink-0 text-dim transition-transform ${isOpen ? "rotate-180" : ""}`} />
                    </button>
                    {isOpen && <p className="px-5 pb-5 text-[14px] leading-6 text-mut">{faq.a}</p>}
                  </div>
                );
              })
            )}
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-surface-2 p-5">
            <h2 className="text-[18px] font-bold text-white">Contact support</h2>
            <p className="mt-1 text-[13px] text-mut">We usually reply within one business day.</p>

            {sent ? (
              <div className="mt-5 rounded-lg border border-ok/30 bg-ok/10 px-4 py-3 text-[14px] text-ok">
                Request received. We&apos;ll get back to you soon.
                <button type="button" onClick={() => setSent(false)} className="ml-2 underline">
                  Send another
                </button>
              </div>
            ) : (
              <form onSubmit={submit} className="mt-4 space-y-3">
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Your name"
                  className="sk-input h-11 text-sm"
                />
                <input
                  value={contact}
                  onChange={(event) => setContact(event.target.value)}
                  placeholder="Email or phone"
                  className="sk-input h-11 text-sm"
                />
                <textarea
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  rows={4}
                  placeholder="How can we help?"
                  className="w-full resize-none rounded-lg border border-white/10 bg-surface p-3 text-sm text-white outline-none placeholder:text-dim focus:border-white/25"
                />
                {error && <p className="text-[12px] text-red-300">{error}</p>}
                <button type="submit" disabled={sending} className="sk-btn sk-btn-accent w-full">
                  {sending && <Loader2 size={14} className="animate-spin" />}
                  Send message
                </button>
              </form>
            )}
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
