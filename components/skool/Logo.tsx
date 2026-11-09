import Link from "next/link";

export default function Logo({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="noOrSpace home"
      dir="ltr"
      className={`inline-flex shrink-0 items-center text-[22px] font-extrabold tracking-tight text-white ${className}`}
    >
      noOr<span className="text-white">Space</span>
    </Link>
  );
}
