import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { sendEmail, winBackEmail } from '@/lib/reminder-emails';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const INACTIVE_DAYS = 14;
const MAX_PER_RUN = 40;

// Runs once a day (see vercel.json). Sends ONE "your flashcards are waiting" email to people who
// asked for study reminders, have at least one deck and haven't been active for two weeks.
// Add ?dry=1 to see how many would be emailed without sending anything.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const dry = new URL(req.url).searchParams.get('dry') === '1';
  const cutoff = Date.now() - INACTIVE_DAYS * 24 * 60 * 60 * 1000;

  // 1. Everyone who said yes, hasn't had this email, and hasn't signed in recently.
  type Candidate = { id: string; email: string; name?: string; lastActive: number };
  const candidates: Candidate[] = [];
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    for (const u of data.users) {
      if (u.user_metadata?.reminder_emails !== true) continue;
      if (u.app_metadata?.winback_sent_at) continue;
      if (!u.email || !u.email_confirmed_at) continue;
      const signedIn = Date.parse(u.last_sign_in_at || u.created_at);
      if (signedIn > cutoff) continue;
      candidates.push({ id: u.id, email: u.email, name: u.user_metadata?.full_name, lastActive: signedIn });
    }
    if (data.users.length < 1000) break;
  }

  // 2. Work out real activity (studying, making decks) and how many decks each has.
  const deckCount = new Map<string, number>();
  for (let i = 0; i < candidates.length; i += 100) {
    const chunk = candidates.slice(i, i + 100);
    const ids = chunk.map(c => c.id);
    const { data: decks } = await supabaseAdmin
      .from('decks').select('user_id, created_at, last_studied_at').in('user_id', ids);
    for (const d of decks ?? []) {
      deckCount.set(d.user_id, (deckCount.get(d.user_id) ?? 0) + 1);
      const c = chunk.find(x => x.id === d.user_id)!;
      for (const when of [d.created_at, d.last_studied_at]) {
        const t = when ? Date.parse(when) : 0;
        if (t > c.lastActive) c.lastActive = t;
      }
    }
    const { data: stats } = await supabaseAdmin
      .from('user_stats').select('user_id, last_studied_date').in('user_id', ids);
    for (const s of stats ?? []) {
      const c = chunk.find(x => x.id === s.user_id);
      const t = s.last_studied_date ? Date.parse(s.last_studied_date) : 0;
      if (c && t > c.lastActive) c.lastActive = t;
    }
  }

  const due = candidates
    .filter(c => c.lastActive <= cutoff && (deckCount.get(c.id) ?? 0) >= 1)
    .slice(0, MAX_PER_RUN);

  if (dry) return NextResponse.json({ dry: true, candidates: candidates.length, wouldSend: due.length });

  // 3. Send. The "sent" mark is written first, so a failure can never cause a repeat.
  let sent = 0;
  const failures: string[] = [];
  for (const c of due) {
    const { data: current } = await supabaseAdmin.auth.admin.getUserById(c.id);
    const existing = current?.user?.app_metadata ?? {};
    const { error: markError } = await supabaseAdmin.auth.admin.updateUserById(c.id, {
      app_metadata: { ...existing, winback_sent_at: new Date().toISOString() },
    });
    if (markError) { failures.push(`mark ${c.id}: ${markError.message}`); continue; }

    const failure = await sendEmail(c.email, winBackEmail({ name: c.name, deckCount: deckCount.get(c.id) ?? 1, userId: c.id }));
    if (failure) {
      failures.push(`send ${c.id}: ${failure}`);
      const { winback_sent_at: _unused, ...rest } = existing as Record<string, unknown>;
      void _unused;
      await supabaseAdmin.auth.admin.updateUserById(c.id, { app_metadata: rest });
    } else {
      sent++;
    }
  }
  return NextResponse.json({ candidates: candidates.length, due: due.length, sent, failures });
}
