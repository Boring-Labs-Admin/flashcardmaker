import { supabaseAdmin } from '@/lib/supabase-admin';
import { verifyUnsubscribeToken } from '@/lib/reminder-emails';

export const dynamic = 'force-dynamic';

const page = (title: string, body: string) => new Response(
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title></head>
<body style="margin:0;background:#f3f6fb;font-family:Arial,Helvetica,sans-serif;color:#00326b;">
<div style="max-width:460px;margin:12vh auto;background:#fff;border-radius:12px;padding:28px;"><h1 style="font-size:20px;margin:0 0 12px;">${title}</h1>${body}</div></body></html>`,
  { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
);

function params(req: Request) {
  const url = new URL(req.url);
  const u = url.searchParams.get('u') ?? '';
  const t = url.searchParams.get('t') ?? '';
  return { u, t, ok: /^[0-9a-f-]{36}$/i.test(u) && verifyUnsubscribeToken(u, t) };
}

// Opening the link only shows a button. Mail scanners often open links automatically, and that
// must not unsubscribe anyone by accident.
export async function GET(req: Request) {
  const { ok } = params(req);
  if (!ok) return page('Link not valid', '<p>This unsubscribe link is not valid. You can switch reminder emails off any time in Settings inside your dashboard.</p>');
  return page('Stop reminder emails?', `<p style="line-height:1.6;">Press the button and we won&rsquo;t email you study reminders.</p>
<form method="post"><button style="background:#004aad;color:#fff;border:0;border-radius:8px;padding:12px 22px;font-weight:bold;font-size:15px;cursor:pointer;">Unsubscribe</button></form>`);
}

// The button above, and email apps' own one-click unsubscribe, both land here.
export async function POST(req: Request) {
  const { u, ok } = params(req);
  if (!ok) return page('Link not valid', '<p>This unsubscribe link is not valid.</p>');
  const { data, error } = await supabaseAdmin.auth.admin.getUserById(u);
  if (data?.user) {
    const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(u, {
      user_metadata: { ...data.user.user_metadata, reminder_emails: false },
    });
    if (updateError) return page('Something went wrong', '<p>We could not unsubscribe you just now. Please try again, or email support@flashcardmaker.co.uk.</p>');
  } else if (error) {
    return page('Something went wrong', '<p>We could not unsubscribe you just now. Please try again, or email support@flashcardmaker.co.uk.</p>');
  }
  return page('You are unsubscribed', '<p style="line-height:1.6;">We won&rsquo;t send you any more study reminder emails. You can turn them back on in Settings inside your dashboard.</p>');
}
