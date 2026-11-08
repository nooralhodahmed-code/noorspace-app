import { createClient } from "@supabase/supabase-js";
import { emailConfigured, emailLayout, sendEmail } from "@/lib/email";
import { siteUrl as resolveSiteUrl } from "@/lib/site-url";

type QueueRow = {
  id: string;
  to_email: string;
  subject: string;
  title: string;
  body: string | null;
  link: string | null;
  kind: string | null;
};

let draining = false;

function siteUrl() {
  return resolveSiteUrl("http://localhost:3000");
}

function absoluteLink(link: string | null) {
  if (!link) return null;
  try {
    return new URL(link, siteUrl()).toString();
  } catch {
    return null;
  }
}

function renderBody(row: QueueRow) {
  const link = absoluteLink(row.link);
  const text = row.body ? `<p style="margin:0 0 16px">${row.body}</p>` : "";
  const button = link
    ? `<p style="margin:0"><a href="${link}" style="display:inline-block;background:#f5d97b;color:#222;text-decoration:none;font-weight:700;padding:10px 18px;border-radius:8px">Open noOrSpace</a></p>`
    : "";
  return `${text}${button}`;
}

/**
 * Drains pending notification emails from the DB queue and sends them through Resend.
 * Safe to call on every request: it exits immediately when the queue is empty.
 */
export async function drainNotificationEmails(limit = 5): Promise<{ sent: number; error?: string | null }> {
  if (!emailConfigured() || draining) return { sent: 0 };

  const secret = process.env.EMAIL_DRAIN_SECRET;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!secret || !url || !anonKey) return { sent: 0 };

  draining = true;
  try {
    const supabase = createClient(url, anonKey, { auth: { persistSession: false } });
    const { data, error } = await supabase.rpc("claim_emails_json", { p_secret: secret, p_limit: limit });
    if (error || !Array.isArray(data)) return { sent: 0, error: error?.message ?? null };

    const rows = data as QueueRow[];
    let sent = 0;

    for (const row of rows) {
      const result = await sendEmail({
        to: row.to_email,
        subject: row.subject,
        html: emailLayout(row.title, renderBody(row)),
      });

      await supabase.rpc("finish_email", {
        p_secret: secret,
        p_id: row.id,
        p_ok: result.ok,
        p_error: result.error,
      });

      if (result.ok) sent += 1;
    }

    return { sent };
  } catch (error) {
    return { sent: 0, error: error instanceof Error ? error.message : "unknown" };
  } finally {
    draining = false;
  }
}
