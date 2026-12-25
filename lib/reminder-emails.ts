// Study reminder emails: sending, the unsubscribe link and the email itself.
// Server-side only. People only get these if they said yes (user_metadata.reminder_emails === true).
import { createHmac, timingSafeEqual } from 'node:crypto';

export const SITE_URL = 'https://flashcardmaker.co.uk';
const FROM = process.env.EMAIL_FROM || 'Flashcard Maker <support@flashcardmaker.co.uk>';
const REPLY_TO = 'support@flashcardmaker.co.uk';

// The unsubscribe link carries a signature so nobody can unsubscribe someone else by guessing ids.
function sign(userId: string): string {
  const secret = process.env.CRON_SECRET;
  if (!secret) throw new Error('CRON_SECRET is not set');
  return createHmac('sha256', `unsubscribe:${secret}`).update(userId).digest('hex');
}

export function verifyUnsubscribeToken(userId: string, token: string): boolean {
  try {
    const expected = Buffer.from(sign(userId), 'hex');
    const given = Buffer.from(token, 'hex');
    return expected.length === given.length && timingSafeEqual(expected, given);
  } catch {
    return false;
  }
}

export function unsubscribeUrl(userId: string): string {
  return `${SITE_URL}/api/unsubscribe?u=${encodeURIComponent(userId)}&t=${sign(userId)}`;
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function winBackEmail(opts: { name?: string; deckCount: number; userId: string }) {
  const first = (opts.name || '').trim().split(/\s+/)[0];
  const greeting = first ? `Hi ${escapeHtml(first)},` : 'Hi,';
  const decks = opts.deckCount === 1 ? '1 deck' : `${opts.deckCount} decks`;
  const link = `${SITE_URL}/dashboard`;
  const unsubscribe = unsubscribeUrl(opts.userId);

  const text = [
    greeting.replace(/&amp;/g, '&'),
    '',
    `It's been a couple of weeks since you last studied on Flashcard Maker, and your ${decks} ${opts.deckCount === 1 ? 'is' : 'are'} still saved.`,
    'A few minutes of review now is the quickest way to make it stick.',
    '',
    `Pick up where you left off: ${link}`,
    '',
    "You're getting this because you asked for study reminders. We'll only send it once.",
    `Unsubscribe: ${unsubscribe}`,
    '',
    'Flashcard Maker, by Boring Labs - flashcardmaker.co.uk',
  ].join('\n');

  const html = `<!doctype html><html><body style="margin:0;background:#f3f6fb;padding:24px;font-family:Arial,Helvetica,sans-serif;color:#00326b;">
<div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:12px;padding:28px;">
<p style="font-size:16px;line-height:1.6;margin:0 0 14px;">${greeting}</p>
<p style="font-size:16px;line-height:1.6;margin:0 0 14px;">It&rsquo;s been a couple of weeks since you last studied on Flashcard Maker, and your ${decks} ${opts.deckCount === 1 ? 'is' : 'are'} still saved. A few minutes of review now is the quickest way to make it stick.</p>
<p style="margin:22px 0;"><a href="${link}" style="background:#004aad;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:8px;display:inline-block;">Pick up where you left off</a></p>
<p style="font-size:12px;line-height:1.6;color:#5a6b85;margin:24px 0 0;">You&rsquo;re getting this because you asked for study reminders. We&rsquo;ll only send it once. <a href="${unsubscribe}" style="color:#5a6b85;">Unsubscribe</a><br>Flashcard Maker, by Boring Labs &middot; flashcardmaker.co.uk</p>
</div></body></html>`;

  return { subject: 'Your flashcards are waiting', text, html, unsubscribe };
}

// Returns null on success, or an error message.
export async function sendEmail(to: string, mail: { subject: string; text: string; html: string; unsubscribe: string }): Promise<string | null> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return 'RESEND_API_KEY is not set';
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: FROM,
        to,
        reply_to: REPLY_TO,
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
        headers: {
          'List-Unsubscribe': `<${mail.unsubscribe}>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
      }),
    });
    if (res.ok) return null;
    return `Resend ${res.status}: ${(await res.text()).slice(0, 200)}`;
  } catch (err) {
    return err instanceof Error ? err.message : 'send failed';
  }
}
