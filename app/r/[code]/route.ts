import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const clean = (code ?? "").trim().toLowerCase().slice(0, 40);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && anonKey && clean) {
    const supabase = createClient(url, anonKey, { auth: { persistSession: false } });
    await supabase.rpc("register_affiliate_click", { p_code: clean });
  }

  const target = new URL(`/signup?ref=${encodeURIComponent(clean)}`, request.url);
  const response = NextResponse.redirect(target);

  if (clean) {
    response.cookies.set("ns_ref", clean, {
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
      sameSite: "lax",
    });
  }

  return response;
}
