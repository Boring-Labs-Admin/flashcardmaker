import { supabaseAdmin } from './supabase-admin';
import { FREE_AI_CARD_ALLOWANCE } from './plans';

// Cards held against a free account's allowance while a generation is in flight.
export interface CardHold {
  userId: string;
  count: number;
}

// Returns null if the database call failed; a hold with count 0 means nothing is left.
export async function reserveAiCards(userId: string, requested: number): Promise<CardHold | null> {
  const { data, error } = await supabaseAdmin.rpc('reserve_ai_cards', {
    p_user_id: userId,
    p_requested: requested,
    p_limit: FREE_AI_CARD_ALLOWANCE,
  });
  if (error) {
    console.error('Failed to reserve AI cards:', error.message);
    return null;
  }
  return { userId, count: Number(data) || 0 };
}

export async function refundAiCards(userId: string, count: number): Promise<void> {
  if (count <= 0) return;
  const { error } = await supabaseAdmin.rpc('refund_ai_cards', { p_user_id: userId, p_count: count });
  if (error) console.error('Failed to refund AI cards:', error.message);
}
