import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { FREE_AI_CARD_ALLOWANCE, type UserPlanData } from '@/lib/plans';

export async function GET() {
  const supabase = createRouteHandlerClient({ cookies });
  const { data: { session } } = await supabase.auth.getSession();

  if (!session?.user) {
    return NextResponse.json({ anonymous: true } satisfies Partial<UserPlanData> & { anonymous: boolean });
  }

  const { data: planData } = await supabaseAdmin
    .from('user_plans')
    .select('*')
    .eq('user_id', session.user.id)
    .single();

  if (!planData) {
    // Row not yet created (existing user pre-trigger) — return defaults
    return NextResponse.json({
      plan: 'free',
      ai_cards_remaining: FREE_AI_CARD_ALLOWANCE,
    } satisfies UserPlanData);
  }

  return NextResponse.json({
    plan: planData.plan,
    ai_cards_remaining:
      planData.plan === 'plus' ? null : Math.max(0, FREE_AI_CARD_ALLOWANCE - (planData.ai_cards_used ?? 0)),
  } satisfies UserPlanData);
}
