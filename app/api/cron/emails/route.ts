import { NextResponse } from "next/server";
import { drainNotificationEmails } from "@/lib/email-queue";

export const dynamic = "force-dynamic";

/**
 * Drains queued notification emails. Call from a scheduler with the shared
 * secret. Vercel Cron sends `Authorization: Bearer $CRON_SECRET`, so both
 * `EMAIL_DRAIN_SECRET` and `CRON_SECRET` are accepted.
 */
function authorized(request: Request) {
  const secrets = [process.env.CRON_SECRET, process.env.EMAIL_DRAIN_SECRET].filter(Boolean) as string[];
  if (secrets.length === 0) return false;

  const header = request.headers.get("x-cron-secret");
  if (header && secrets.includes(header)) return true;

  const bearer = request.headers.get("authorization");
  if (bearer && bearer.startsWith("Bearer ") && secrets.includes(bearer.slice(7))) return true;

  const url = new URL(request.url);
  const query = url.searchParams.get("secret");
  return Boolean(query && secrets.includes(query));
}

async function run(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const result = await drainNotificationEmails(20);
  return NextResponse.json({ ok: true, ...result });
}

export async function POST(request: Request) {
  return run(request);
}

// Vercel Cron only issues GET requests.
export async function GET(request: Request) {
  return run(request);
}

