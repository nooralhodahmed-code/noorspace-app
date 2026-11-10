import { redirect } from "next/navigation";
import SettingsView from "@/components/skool/SettingsView";
import { getPublicProfile, getSettingsCommunities, getViewer } from "@/lib/communities";
import { createClient } from "@/utils/supabase/server";
import { emailConfigured, emailFrom } from "@/lib/email";

export const metadata = { title: "Settings Â· noOrSpace" };

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ t?: string }>;
}) {
  const { user } = await getViewer();
  if (!user) redirect("/login");

  const supabase = await createClient();
  const [profile, groups, params, locationRow] = await Promise.all([
    getPublicProfile(user.id),
    getSettingsCommunities(user.id),
    searchParams,
    supabase.from("profiles").select("country, city").eq("id", user.id).maybeSingle(),
  ]);

  const location = (locationRow.data ?? null) as { country: string | null; city: string | null } | null;

  return (
    <SettingsView
      userId={user.id}
      email={user.email ?? ""}
      profile={profile}
      groups={groups}
      initialTab={params.t}
      location={location}
      emailReady={emailConfigured()}
      emailFromAddress={emailFrom()}
    />
  );
}
