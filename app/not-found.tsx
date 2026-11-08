import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink px-5 py-16">
      <div className="w-full max-w-[460px] text-center">
        <p className="text-[13px] font-semibold uppercase tracking-[1px] text-dim">404</p>
        <h1 className="mt-3 text-[26px] font-bold leading-tight text-fg">We couldn&apos;t find that page</h1>
        <p className="mt-3 text-[15px] leading-6 text-mut">
          The link may be broken, or the community, post or profile was removed.
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href="/" className="sk-btn sk-btn-accent h-11 px-6">
            Go home
          </Link>
          <Link href="/discovery" className="sk-btn h-11 px-6">
            Discover communities
          </Link>
        </div>
      </div>
    </div>
  );
}
