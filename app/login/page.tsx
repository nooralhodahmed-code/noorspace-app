import DiscoveryView from "@/components/skool/DiscoveryView";
import LoginDialog from "@/components/skool/LoginDialog";

export const metadata = {
  title: "Log in · noOrSpace",
};

/* Log in is a popup over the landing page, mirroring the sign-up dialog. */
export default async function LoginPage() {
  return (
    <>
      <DiscoveryView searchParams={Promise.resolve({})} />
      <LoginDialog />
    </>
  );
}
