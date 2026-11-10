import SignupCreateForm from "./SignupCreateForm";
import DiscoveryView from "@/components/skool/DiscoveryView";
import { getViewer } from "@/lib/communities";

export const metadata = {
  title: "Create your community · noOrSpace",
};

export default async function CreateCommunityPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const query = await searchParams;
  const raw = typeof query.next === "string" ? query.next : null;
  const next = raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : null;

  const { user } = await getViewer();

  // The dialog opens over the landing page, exactly like Skool keeps its page visible behind it.
  return (
    <>
      <DiscoveryView searchParams={Promise.resolve({})} />
      <SignupCreateForm next={next} signedIn={Boolean(user)} userId={user?.id ?? null} />
    </>
  );
}
