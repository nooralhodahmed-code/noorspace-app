import DiscoveryView from "@/components/skool/DiscoveryView";

export const metadata = {
  title: "Discover communities · noOrSpace",
};

export default function DiscoveryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  return <DiscoveryView searchParams={searchParams} />;
}
