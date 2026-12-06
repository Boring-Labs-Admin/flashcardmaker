import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';

// POST /api/games/complete — record a finished (or abandoned) game.
// Counts towards the daily streak and study history only. It never touches card ratings, mastery,
// points or the deck's "recently studied" time.
export async function POST(request: NextRequest) {
  const supabase = createRouteHandlerClient({ cookies });
  const { data: { session } } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let deckId: unknown, pairsMatched: unknown;
  try {
    const body = await request.json();
    deckId = body.deckId;
    pairsMatched = body.pairsMatched;
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  if (typeof deckId !== 'string' || typeof pairsMatched !== 'number' || !Number.isInteger(pairsMatched) || pairsMatched < 1) {
    return NextResponse.json({ error: 'deckId and a positive pairsMatched are required.' }, { status: 400 });
  }

  const userId = session.user.id;

  const { data: deck, error: deckError } = await supabase
    .from('decks')
    .select('id, flashcards')
    .eq('id', deckId)
    .eq('user_id', userId)
    .single();

  if (deckError || !deck) {
    return NextResponse.json({ error: 'Deck not found.' }, { status: 404 });
  }

  // A game can't match more pairs than the deck has cards.
  const cardCount = Array.isArray(deck.flashcards) ? deck.flashcards.length : 0;
  const counted = Math.min(pairsMatched, cardCount);
  if (counted < 1) {
    return NextResponse.json({ error: 'Deck has no cards.' }, { status: 400 });
  }

  const { error: insertError } = await supabaseAdmin
    .from('study_sessions')
    .insert({
      user_id: userId,
      deck_id: deckId,
      completed_at: new Date().toISOString(),
      cards_studied: counted,
      points_earned: 0,
      avg_confidence: null,
    });

  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  const { error: streakError } = await supabaseAdmin.rpc('update_study_streak', {
    p_user_id: userId,
    p_points: 0,
  });
  if (streakError) {
    console.error('Failed to update study streak:', streakError.message);
  }

  return NextResponse.json({ success: true });
}
