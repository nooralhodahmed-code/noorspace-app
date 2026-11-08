import { Resend } from "resend";

const apiKey = process.env.RESEND_API_KEY;
const from = process.env.RESEND_FROM_EMAIL ?? "noOrSpace <noorspace@noorcode.xyz>";

export function emailConfigured() {
  return Boolean(apiKey);
}

export function emailFrom() {
  return from;
}

export function emailLayout(title: string, body: string) {
  return `<!doctype html>
<html><body style="margin:0;background:#222;padding:32px 16px;font-family:Roboto,Helvetica,Arial,sans-serif;color:#e4e4e4">
  <div style="max-width:560px;margin:0 auto;background:#2b2b2b;border-radius:10px;padding:28px">
    <p style="margin:0 0 18px;font-size:20px;font-weight:700;color:#fff">noOr<span>Space</span></p>
    <h1 style="margin:0 0 12px;font-size:22px;color:#fff">${title}</h1>
    <div style="font-size:15px;line-height:24px;color:#d6d6d6">${body}</div>
    <p style="margin:24px 0 0;font-size:12px;color:#8b8b8b">You are receiving this because you have a noOrSpace account.</p>
  </div>
</body></html>`;
}

export async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ ok: boolean; error: string | null }> {
  if (!apiKey) return { ok: false, error: "Email is not configured (RESEND_API_KEY missing)." };

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({ from, to, subject, html });
    if (error) return { ok: false, error: error.message };
    return { ok: true, error: null };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Unknown email error" };
  }
}
