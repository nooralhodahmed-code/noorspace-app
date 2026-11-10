import DiscoveryView from "@/components/skool/DiscoveryView";

export const metadata = {
  title: "noOrSpace: Discover Communities or Create Your Own",
  description: "Discover communities or create your own.",
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  // Home is the discovery page for everyone, signed in or not.
  return <DiscoveryView searchParams={searchParams} />;
}
