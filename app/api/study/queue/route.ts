import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { fetchAllRows } from '@/lib/fetchAllRows';
import { Flashcard, StudyQueueCard } from '@/lib/types';

// GET /api/study/queue?deckId=uuid — ordered CBR study queue for a session
export async function GET(request: NextRequest) {
  const supabase = createRouteHandlerClient({ cookies });
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const deckId = request.nextUrl.searchParams.get('deckId');
  if (!deckId) {
    return NextResponse.json({ error: 'deckId query param required.' }, { status: 400 });
  }

  const { data: deck, error: deckError } = await supabase
    .from('decks')
    .select('id, flashcards')
    .eq('id', deckId)
    .eq('user_id', session.user.id)
    .single();

  if (deckError || !deck) {
    return NextResponse.json({ error: 'Deck not found.' }, { status: 404 });
  }

  const { data: confidenceRows, error: confError } = await fetchAllRows((from, to) => supabase
    .from('card_confidence')
    .select('card_index, confidence, next_review')
    .eq('user_id', session.user.id)
    .eq('deck_id', deckId)
    .order('id')
    .range(from, to));

  if (confError) {
    return NextResponse.json({ error: confError.message }, { status: 500 });
  }

  const confidenceByIndex = new Map(
    (confidenceRows ?? []).map(row => [row.card_index, row])
  );

  const cards: Flashcard[] = deck.flashcards ?? [];
  const now = Date.now();

  // ?all=1 = "practise anyway": include cards that were rated recently and aren't due yet.
  const practiseAll = request.nextUrl.searchParams.get('all') === '1';

  const unrated: StudyQueueCard[] = [];
  const due: (StudyQueueCard & { nextReviewAt: number })[] = [];
  const notDue: (StudyQueueCard & { nextReviewAt: number })[] = [];

  cards.forEach((card, index) => {
    const row = confidenceByIndex.get(index);
    if (!row) {
      unrated.push({ index, question: card.question, answer: card.answer, currentConfidence: null });
      return;
    }
    const nextReviewAt = row.next_review ? new Date(row.next_review).getTime() : 0;
    const entry = {
      index,
      question: card.question,
      answer: card.answer,
      currentConfidence: row.confidence as StudyQueueCard['currentConfidence'],
      nextReviewAt,
    };
    (nextReviewAt <= now ? due : notDue).push(entry);
  });

  due.sort((a, b) => a.nextReviewAt - b.nextReviewAt);
  notDue.sort((a, b) => a.nextReviewAt - b.nextReviewAt);

  // When the next rated card comes due, so the app can say "back in 8 minutes" instead of a dead end.
  const nextDueAt = notDue.length > 0 ? new Date(notDue[0].nextReviewAt).toISOString() : null;

  const strip = ({ nextReviewAt: _nextReviewAt, ...rest }: StudyQueueCard & { nextReviewAt: number }) => rest;
  const queue: StudyQueueCard[] = [
    ...unrated,
    ...due.map(strip),
    ...(practiseAll ? notDue.map(strip) : []),
  ];

  // Every rated card's confidence, including ones not due yet (the queue leaves those out).
  const ratings: Record<number, number> = {};
  (confidenceRows ?? []).forEach(row => { ratings[row.card_index] = row.confidence; });

  return NextResponse.json({
    queue,
    ratings,
    totalCards: cards.length,
    dueCards: queue.length,
    nextDueAt,
  });
}
