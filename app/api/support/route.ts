import { Resend } from 'resend';
import { NextResponse } from 'next/server';
import { allowRequest, clientIp, tooManyRequests } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

const resend = new Resend(process.env.RESEND_API_KEY);

const MAX_BODY_BYTES = 8_000;

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function clean(value: unknown, max: number) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .trim()
    .slice(0, max);
}

export async function POST(request: Request) {
  // Optional shared secret: set SUPPORT_WEBHOOK_SECRET here *and* on the
  // Supabase database webhook that calls this route.
  const expectedSecret = process.env.SUPPORT_WEBHOOK_SECRET;
  if (expectedSecret && request.headers.get('x-webhook-secret') !== expectedSecret) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const allowed = await allowRequest(`support:${clientIp(request)}`, 5, 60 * 60);
  if (!allowed) return tooManyRequests();

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: 'payload too large' }, { status: 413 });
  }

  let body: { record?: Record<string, unknown> } | null = null;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: 'invalid payload' }, { status: 400 });
  }

  const record = body?.record;
  const name = clean(record?.name, 80);
  const contact = clean(record?.whatsapp, 60);
  const message = clean(record?.subject, 2000);

  if (!name || !contact || !message) {
    return NextResponse.json({ error: 'missing fields' }, { status: 400 });
  }

  const from = process.env.RESEND_FROM_EMAIL ?? 'noOrSpace <noorspace@noorcode.xyz>';
  const inbox = process.env.SUPPORT_INBOX_EMAIL ?? 'nooralhodahmed@gmail.com';

  try {
    await resend.emails.send({
      from,
      to: inbox,
      replyTo: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact) ? contact : undefined,
      subject: `Support request from ${name}`,
      html: `
        <div style="font-family: sans-serif; direction: rtl; text-align: right;">
          <h2 style="color:#1A1F2B;margin:0 0 12px;">طلب دعم جديد</h2>
          <p><strong>الاسم:</strong> ${escapeHtml(name)}</p>
          <p><strong>رقم الواتساب:</strong> ${escapeHtml(contact)}</p>
          <p><strong>الموضوع:</strong></p>
          <p style="white-space:pre-wrap;">${escapeHtml(message)}</p>
        </div>
      `,
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Support email failed:', error);
    return NextResponse.json({ error: 'Failed to send email alert' }, { status: 500 });
  }
}
