import { Info } from "lucide-react";
import MemberMap, { type CountryCount } from "@/components/skool/MemberMap";
import { createClient } from "@/utils/supabase/server";
import { getJoinedCommunity } from "@/lib/communities";
import { COUNTRY_BY_CODE } from "@/lib/countries";

export default async function MapPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { community } = await getJoinedCommunity(slug);

  const supabase = await createClient();
  const { data } = await supabase.rpc("community_country_counts", { p_community: community.id });

  const rows = (data ?? []) as Array<{ country: string; members: number }>;
  const countries: CountryCount[] = rows.map((row) => ({ code: row.country, count: row.members }));
  const known = countries.filter((row) => COUNTRY_BY_CODE.has(row.code));

  return (
    <main className="relative h-[calc(100vh-112px)] w-full overflow-hidden bg-ink-2">
      <MemberMap countries={known} />

      <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
        <div className="pointer-events-auto flex items-center gap-2 rounded-[25px] border-[0.8px] border-black/10 bg-white py-2 pl-4 pr-2 text-[14px] text-[#202124] shadow-lg">
          Country bubbles only — we never store a member&rsquo;s exact location
          <span className="flex h-6 w-6 items-center justify-center rounded-full text-[#909090]">
            <Info size={15} />
          </span>
        </div>
      </div>
    </main>
  );
}
