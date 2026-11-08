import DiscoveryView from "@/components/skool/DiscoveryView";

export const metadata = {
  title: "noOrSpace: Discover Communities or Create Your Own",
  description: "Discover communities or create your own.",
};

export default function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  return <DiscoveryView searchParams={searchParams} />;
}
