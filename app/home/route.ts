import { NextResponse } from "next/server";
import { getDefaultCommunitySlug, getViewer } from "@/lib/communities";

/* Where a signed-in visitor belongs:
   - their last created community (or the only one they have)
   - otherwise the newest community they joined
   - otherwise Discovery (and a guest goes to log in) */
export async function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const { user } = await getViewer();

  if (!user) return NextResponse.redirect(`${origin}/login`);

  const slug = await getDefaultCommunitySlug(user.id);
  return NextResponse.redirect(`${origin}/${slug ?? "discovery"}`);
}
