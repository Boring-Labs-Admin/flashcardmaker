export const PLANS = {
  free: { charLimit: 20000,  fileLimit: 5  },
  plus: { charLimit: 100000, fileLimit: 20 },
} as const;

export type PlanType = 'free' | 'plus';

// Users pick "up to N" cards per AI-generated deck.
export const MIN_CARD_COUNT = 5;
export const DEFAULT_CARD_COUNT = 30;
export const MAX_CARDS_PER_DECK = 100;
// Visitors without an account stay at 30 per deck, so signing up is still the better deal.
export const ANONYMOUS_MAX_CARDS = 30;
// One-off total of AI-generated cards on a free account. Cards typed or imported by hand don't count.
export const FREE_AI_CARD_ALLOWANCE = 200;

export interface UserPlanData {
  plan: PlanType;
  ai_cards_remaining: number | null; // null = unlimited (Plus)
  anonymous?: boolean;
}

// Largest "up to" value this visitor can currently choose. 0 means the free allowance is used up.
export function maxCardsFor(data: UserPlanData | null): number {
  if (!data || data.anonymous) return ANONYMOUS_MAX_CARDS;
  if (data.ai_cards_remaining === null) return MAX_CARDS_PER_DECK;
  return Math.max(0, Math.min(MAX_CARDS_PER_DECK, data.ai_cards_remaining));
}
