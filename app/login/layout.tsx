import { redirect } from "next/navigation";
import { getDefaultCommunitySlug, getViewer } from "@/lib/communities";

export const metadata = {
  title: "Log in · noOrSpace",
};

export default async function LoginLayout({ children }: { children: React.ReactNode }) {
  // Never show a log-in screen to someone who is already signed in.
  const { user } = await getViewer();
  if (user) {
    const slug = await getDefaultCommunitySlug(user.id);
    redirect(slug ? `/${slug}` : "/discovery");
  }

  return children;
}
