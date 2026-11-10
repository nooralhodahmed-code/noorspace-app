import { createClient } from "@/utils/supabase/server";
import { NextResponse, after } from "next/server";
import { emailLayout, sendEmail } from "@/lib/email";
import { siteUrl } from "@/lib/site-url";

function safeNext(value: string | null) {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  return value;
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = safeNext(requestUrl.searchParams.get("next"));
  const baseUrl = siteUrl(requestUrl.origin);

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      // Password recovery and other "return somewhere specific" links.
      if (next) return NextResponse.redirect(`${baseUrl}${next}`);

      const {
        data: { user },
      } = await supabase.auth.getUser();

      const metadata = (user?.user_metadata ?? {}) as {
        community_name?: string;
        community_slug?: string;
        community_plan?: string;
        community_tags?: string[];
        flow?: string;
      };

      // Confirmed an email that came from "Create community": send them back to the group step.
      if (metadata.flow === "community") {
        return NextResponse.redirect(`${baseUrl}/signup/create`);
      }

      const slug = metadata.community_slug;
      if (user && slug) {
        const { data: existing } = await supabase
          .from("communities")
          .select("id, slug")
          .eq("slug", slug)
          .maybeSingle();

        if (existing) {
          return NextResponse.redirect(`${baseUrl}/${existing.slug}`);
        }

        const plan = metadata.community_plan === "subscription" ? "subscription" : "free";
        const { data: created } = await supabase
          .from("communities")
          .insert({
            creator_id: user.id,
            name: metadata.community_name || slug,
            slug,
            description: "",
            is_published: true,
            pricing_type: plan,
            price_amount: plan === "free" ? 0 : 9,
            price_currency: "USD",
            billing_interval: "month",
            settings: { tags: Array.isArray(metadata.community_tags) ? metadata.community_tags : [] },
          })
          .select("id, slug")
          .single();

        if (created) {
          // The trg_add_creator_membership trigger already inserted the owner row — inserting
          // it here as well used to create a duplicate and count the owner twice.
          // Greeting email for brand-new community owners. Never blocks the redirect.
          if (user.email) {
            after(async () => {
              await sendEmail({
                to: user.email!,
                subject: "Welcome to noOrSpace 🎉",
                html: emailLayout(
                  `Welcome, ${user.user_metadata?.full_name ?? user.user_metadata?.name ?? "there"}!`,
                  `<p>Your community <strong>${metadata.community_name || created.slug}</strong> is live at
                   <a href="${baseUrl}/${created.slug}" style="color:#7fa9e8">${baseUrl}/${created.slug}</a>.</p>
                   <p style="margin-top:14px">Three things to do first:</p>
                   <ol style="margin:8px 0 0;padding-left:20px">
                     <li>Post an intro in your feed</li>
                     <li>Add a course in the Classroom tab</li>
                     <li>Invite your first members</li>
                   </ol>
                   <p style="margin-top:20px">Reply to this email if you get stuck — a human reads it.</p>`
                ),
              });
            });
          }

          return NextResponse.redirect(`${baseUrl}/${created.slug}`);
        }
      }

      return NextResponse.redirect(`${baseUrl}/`);
    }
  }

  return NextResponse.redirect(`${baseUrl}/login?error=auth_failed`);
}
