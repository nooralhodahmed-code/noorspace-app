import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

/* Removes the signed-in member's data: memberships go, their posts/comments are soft-deleted,
   their likes and follows are dropped and the profile is anonymised. The auth record itself can
   only be removed with the service-role key, so the client signs out afterwards. */
export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "You need to be signed in." }, { status: 401 });
  }

  const userId = user.id;

  const results = await Promise.all([
    supabase.from("posts").update({ is_deleted: true }).eq("author_id", userId),
    supabase.from("comments").update({ is_deleted: true }).eq("author_id", userId),
    supabase.from("memberships").delete().eq("member_id", userId),
    supabase.from("post_likes").delete().eq("user_id", userId),
    supabase.from("follows").delete().eq("follower_id", userId),
    supabase
      .from("profiles")
      .update({
        full_name: "Deleted member",
        display_name: null,
        username: null,
        bio: null,
        avatar_url: null,
        country: null,
        city: null,
        allow_dms: false,
      })
      .eq("id", userId),
  ]);

  const failure = results.find((result) => result.error);
  if (failure?.error) {
    return NextResponse.json({ error: failure.error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}
