import SignupCreateForm from "./SignupCreateForm";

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

  return <SignupCreateForm next={next} />;
}
