import { createClient } from "@/utils/supabase/server";

/**
 * Best-effort client IP for public endpoints. Behind Vercel/Cloudflare the
 * first `x-forwarded-for` entry is the client.
 */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}

/**
 * Fixed-window limiter backed by Postgres (`hit_rate_limit` RPC) so it works
 * across serverless instances. Fails *open*: a database hiccup must never take
 * a public page down with it.
 */
export async function allowRequest(key: string, max: number, windowSeconds: number): Promise<boolean> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("hit_rate_limit", {
      p_key: key,
      p_max: max,
      p_window_seconds: windowSeconds,
    });
    if (error) return true;
    return data === true;
  } catch {
    return true;
  }
}

export function tooManyRequests() {
  return Response.json({ error: "Too many requests. Please try again later." }, { status: 429 });
}
