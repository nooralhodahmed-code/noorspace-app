import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { emailConfigured, emailFrom, emailLayout, sendEmail } from "@/lib/email";
import { allowRequest, tooManyRequests } from "@/lib/rate-limit";

export async function POST() {
  if (!emailConfigured()) {
    return NextResponse.json({ ok: false, error: "Email is not configured on the server." }, { status: 503 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    return NextResponse.json({ ok: false, error: "You must be signed in." }, { status: 401 });
  }

  const allowed = await allowRequest(`email-test:${user.id}`, 3, 60 * 60);
  if (!allowed) return tooManyRequests();

  const result = await sendEmail({
    to: user.email,
    subject: "Your noOrSpace email is working",
    html: emailLayout(
      "Email is connected",
      `<p>This is a test message from noOrSpace.</p><p style="margin-top:12px">Sending from <strong>${emailFrom()}</strong>. If you can read this, notifications and receipts will reach your inbox.</p>`
    ),
  });

  return NextResponse.json(result, { status: result.ok ? 200 : 502 });
}
