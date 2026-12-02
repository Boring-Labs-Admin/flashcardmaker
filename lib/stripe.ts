import Stripe from 'stripe';
import type { PlusPlanKey } from '@/lib/pricing';

// Server-side only — never import this in client components
export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

// Price IDs for plans sold to NEW customers. They are identifiers, not secrets.
// An environment variable overrides the default, e.g. to point at test-mode prices locally.
//
// The old £4.99/month and £39/year prices (STRIPE_PRICE_PLUS_MONTHLY / _YEARLY) are deliberately
// not sold any more. Existing subscribers stay on them inside Stripe, and nothing in this app
// reads or changes those subscriptions.
export const PRICE_IDS: Record<PlusPlanKey, string> = {
  plus_1m:  process.env.STRIPE_PRICE_PLUS_1M  || 'price_1UiLQHRzujAYfZTBfiBC9MZv',
  plus_3m:  process.env.STRIPE_PRICE_PLUS_3M  || 'price_1UiLRVRzujAYfZTBaUp5mxqT',
  plus_6m:  process.env.STRIPE_PRICE_PLUS_6M  || 'price_1UiLSJRzujAYfZTB2IpV2wnP',
  plus_12m: process.env.STRIPE_PRICE_PLUS_12M || 'price_1UiLT9RzujAYfZTBrkzN1o69',
};
