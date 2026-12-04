-- Free accounts get a one-off total of AI-generated cards (see FREE_AI_CARD_ALLOWANCE in lib/plans.ts).
-- Run this in the Supabase SQL editor BEFORE deploying the code that uses it. Safe to re-run.
-- Every existing account starts at 0 used.

alter table public.user_plans
  add column if not exists ai_cards_used integer not null default 0;

-- Atomically takes up to p_requested cards from the allowance and returns how many were granted.
-- The row lock stops parallel requests from spending the same cards twice.
create or replace function public.reserve_ai_cards(p_user_id uuid, p_requested integer, p_limit integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_used integer;
  v_granted integer;
begin
  select ai_cards_used into v_used from public.user_plans where user_id = p_user_id for update;
  if not found then
    return 0;
  end if;

  v_granted := greatest(0, least(p_requested, p_limit - v_used));
  update public.user_plans set ai_cards_used = v_used + v_granted where user_id = p_user_id;
  return v_granted;
end;
$$;

-- Hands back cards that were reserved but not generated.
create or replace function public.refund_ai_cards(p_user_id uuid, p_count integer)
returns void
language sql
security definer
set search_path = public
as $$
  update public.user_plans
  set ai_cards_used = greatest(0, ai_cards_used - greatest(p_count, 0))
  where user_id = p_user_id;
$$;

-- Server only: these must never be callable with the public browser key.
revoke execute on function public.reserve_ai_cards(uuid, integer, integer) from public, anon, authenticated;
revoke execute on function public.refund_ai_cards(uuid, integer) from public, anon, authenticated;
grant execute on function public.reserve_ai_cards(uuid, integer, integer) to service_role;
grant execute on function public.refund_ai_cards(uuid, integer) to service_role;
