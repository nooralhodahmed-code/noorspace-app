import { redirect } from "next/navigation";
import DiscoveryView from "@/components/skool/DiscoveryView";
import SignupCreateForm from "./create/SignupCreateForm";
import { getViewer } from "@/lib/communities";

export const metadata = {
  title: "Sign up · noOrSpace",
};

/* Sign up is a popup over the landing page (the Discovery page), not a page of its own.
   It only creates an account — joining and creating groups are separate actions. */
export default async function SignupPage() {
  const { user } = await getViewer();
  if (user) redirect("/");

  return (
    <>
      <DiscoveryView searchParams={Promise.resolve({})} />
      <SignupCreateForm mode="account" next={null} signedIn={false} userId={null} />
    </>
  );
}
