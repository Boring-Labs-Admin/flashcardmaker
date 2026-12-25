// Product analytics (PostHog) helpers. Only an internal account ID, the plan type and counts are
// ever sent from here: never names, email addresses or card content. Nothing is sent or stored
// unless the visitor has accepted analytics cookies.
import posthog from 'posthog-js';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import type { User } from '@supabase/supabase-js';
import type { PlanType } from '@/lib/plans';
import { getConsent, startPostHog } from '@/lib/consent';

const USER_KEY = 'ph_user';
const SIGNUP_KEY_PREFIX = 'ph_signup_';
// An account this young that appears in a browser for the first time has just been created.
const NEW_ACCOUNT_MS = 10 * 60 * 1000;

export function track(event: string, properties?: Record<string, unknown>) {
  try {
    if (!startPostHog()) return;
    posthog.capture(event, properties);
  } catch {
    // Analytics must never break the app.
  }
}

// A session restored from the sign-in cookie (which is how Google sign-in arrives) is rebuilt from
// the access token, and that has no creation date, so ask Supabase for it.
async function accountCreatedAt(user: User): Promise<string | undefined> {
  if (user.created_at) return user.created_at;
  // Wait a tick: calling Supabase from inside its own sign-in listener can stall it.
  await new Promise(resolve => setTimeout(resolve, 0));
  const { data } = await createClientComponentClient().auth.getUser();
  return data.user?.created_at;
}

// Call whenever a session is seen. Supabase repeats its "signed in" notice on page loads and tab
// switches, and Google sign-in returns with the session already set up, so what counts is whether
// this browser has already recorded this account, not which notice arrived.
export async function trackSignedIn(user: User) {
  try {
    // Starting PostHog also links it to the signed-in account.
    if (!startPostHog()) return;
    // The sign-up and login counting below keeps notes in browser storage, so it needs the
    // cookie box to have been accepted. (In-dashboard activity does not.)
    if (getConsent() !== 'granted') return;
    if (localStorage.getItem(USER_KEY) === user.id) return;
    // Claimed before the lookup below, so a second notice arriving meanwhile isn't counted too.
    localStorage.setItem(USER_KEY, user.id);

    const createdAt = await accountCreatedAt(user);
    if (!createdAt) {
      localStorage.removeItem(USER_KEY); // couldn't tell: try again next time
      return;
    }
    const method = user.app_metadata?.provider ?? 'unknown';
    const isNew = Date.now() - new Date(createdAt).getTime() < NEW_ACCOUNT_MS;
    if (isNew && !localStorage.getItem(SIGNUP_KEY_PREFIX + user.id)) {
      localStorage.setItem(SIGNUP_KEY_PREFIX + user.id, '1');
      track('signup_completed', { method });
    } else {
      track('login_completed', { method });
    }
  } catch {
    // Storage blocked or lookup failed: skip rather than count the same sign-in over and over.
  }
}

export function trackSignedOut() {
  try {
    localStorage.removeItem(USER_KEY);
  } catch {
    // ignore
  }
}

export function setPlanProperty(plan: PlanType) {
  try {
    if (!startPostHog()) return;
    posthog.register({ plan });
    posthog.setPersonProperties({ plan });
  } catch {
    // ignore
  }
}

// Turns a failed /api/generate response into a short, stable label.
export function generationFailureReason(
  status: number,
  data: { anonymous?: boolean; limitReason?: string; error?: string },
): string {
  if (status === 429) {
    if (data.anonymous) return 'daily_limit';
    return data.limitReason === 'ai_cards' ? 'ai_cards' : 'rate_limited';
  }
  if (status === 400 && /too long|characters/i.test(data.error ?? '')) return 'chars';
  if (status === 403) return 'plus_only';
  if (status >= 500) return 'server_error';
  return 'rejected';
}
