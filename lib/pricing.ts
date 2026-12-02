// Plus plan ladder shown on the site. Safe to import anywhere (no secrets).
// The Stripe price IDs that back these keys live server-side in lib/stripe.ts.
// Prices are in pence and include VAT where applicable.

export type PlusPlanKey = 'plus_1m' | 'plus_3m' | 'plus_6m' | 'plus_12m';

export interface PlusPlan {
  key: PlusPlanKey;
  months: number;
  label: string;
  pence: number;
}

export const PLUS_PLANS: readonly PlusPlan[] = [
  { key: 'plus_1m',  months: 1,  label: '1 month',   pence: 999 },
  { key: 'plus_3m',  months: 3,  label: '3 months',  pence: 1999 },
  { key: 'plus_6m',  months: 6,  label: '6 months',  pence: 2999 },
  { key: 'plus_12m', months: 12, label: '12 months', pence: 4499 },
] as const;

export const MOST_POPULAR_PLAN: PlusPlanKey = 'plus_6m';

const MONTHLY = PLUS_PLANS[0];
const CHEAPEST_PER_MONTH = PLUS_PLANS[PLUS_PLANS.length - 1];

export const formatGBP = (pence: number) => `£${(pence / 100).toFixed(2)}`;

export const perMonthPence = (plan: PlusPlan) => Math.round(plan.pence / plan.months);

// Saving versus paying month to month, as a whole percentage.
export const savingPercent = (plan: PlusPlan) =>
  Math.round((1 - plan.pence / (plan.months * MONTHLY.pence)) * 100);

export const getPlan = (key: PlusPlanKey) => PLUS_PLANS.find(p => p.key === key)!;

// Handy strings for headlines and metadata
export const MONTHLY_PRICE = formatGBP(MONTHLY.pence);
export const LOWEST_PER_MONTH = formatGBP(perMonthPence(CHEAPEST_PER_MONTH));
