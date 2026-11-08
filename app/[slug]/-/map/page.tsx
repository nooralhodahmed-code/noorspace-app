import { notFound } from "next/navigation";
import Link from "next/link";
import { Globe2, Info } from "lucide-react";
import MemberMap, { type CountryCount } from "@/components/skool/MemberMap";
import { createClient } from "@/utils/supabase/server";
import { getCommunityBySlug } from "@/lib/communities";
import { COUNTRY_BY_CODE } from "@/lib/countries";

export default async function MapPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { community } = await getCommunityBySlug(slug);
  if (!community) notFound();

  const supabase = await createClient();
  const { data } = await supabase.rpc("community_country_counts", { p_community: community.id });

  const rows = (data ?? []) as Array<{ country: string; members: number }>;
  const countries: CountryCount[] = rows.map((row) => ({ code: row.country, count: row.members }));
  const located = rows.reduce((sum, row) => sum + row.members, 0);
  const known = countries.filter((row) => COUNTRY_BY_CODE.has(row.code));

  return (
    <main className="relative h-[calc(100vh-105px)] w-full overflow-hidden bg-ink-2">
      <MemberMap countries={known} />

      <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 rounded-lg border border-black/10 bg-white px-3 py-2 text-[13px] font-medium text-black shadow-lg">
        <Globe2 size={14} />
        {located} member{located === 1 ? "" : "s"} in {rows.length} countr{rows.length === 1 ? "y" : "ies"}
      </div>

      {known.length === 0 && (
        <div className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center px-4">
          <div className="max-w-[420px] rounded-lg border border-black/10 bg-white p-5 text-center shadow-xl">
            <p className="text-[16px] font-semibold text-black">No locations yet</p>
            <p className="mt-1 text-[13px] leading-5 text-[#55606b]">
              Members appear on this map as a count per country. Add your country in your profile to be counted.
            </p>
            <Link href="/settings?t=Profile" className="sk-btn sk-btn-accent mt-4 inline-flex h-9 px-4 text-[13px]">
              Set my country
            </Link>
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute bottom-4 left-4 flex items-center gap-2 rounded-lg border border-black/10 bg-white px-3 py-2 text-[12px] font-medium text-black shadow-lg">
        <Info size={14} />
        Only counts are shown — no individual member locations
      </div>
    </main>
  );
}
