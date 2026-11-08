import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { getCommunityBySlug, getViewer, isCommunityMember } from "@/lib/communities";
import { priceLabel } from "@/lib/format";

export default async function PlansPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { community } = await getCommunityBySlug(slug);
  if (!community) notFound();

  const { user } = await getViewer();
  const isMember = user ? await isCommunityMember(community.id, user.id) : false;

  return (
    <main className="mx-auto w-full max-w-[640px] px-4 pb-24 pt-12 md:px-6">
      <h1 className="text-center text-[32px] font-bold text-white">Change your plan</h1>

      <div className="mt-8 rounded-xl border border-white/10 bg-surface-2 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[28px] font-bold leading-none text-white">{priceLabel(community)}</p>
            <p className="mt-2 text-[15px] font-semibold text-white/80">Standard</p>
          </div>
          <button type="button" disabled className="sk-btn h-10 cursor-default opacity-60">
            {isMember ? "Current plan" : "Selected"}
          </button>
        </div>

        <ul className="mt-6 space-y-3 border-t border-white/[0.07] pt-5">
          {["Full access to the community", "Access to the classroom", "Attend events", "Member chat"].map((feature) => (
            <li key={feature} className="flex items-center gap-3 text-[15px] text-white/85">
              <Check size={16} className="text-accent" strokeWidth={3} />
              {feature}
            </li>
          ))}
        </ul>
      </div>

      <p className="mt-4 text-center text-[13px] text-dim">
        {isMember ? `You're currently paying ${priceLabel(community)}.` : "Payment integration coming soon."}
      </p>
    </main>
  );
}
