"use client";

import dynamic from "next/dynamic";

export type CountryCount = {
  code: string;
  count: number;
};

const MemberMapInner = dynamic(() => import("./MemberMapInner"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[#e8e2d8] text-[14px] text-[#6b6357]">
      Loading map…
    </div>
  ),
});

export default function MemberMap({ countries }: { countries: CountryCount[] }) {
  return <MemberMapInner countries={countries} />;
}
