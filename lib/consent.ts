// Decides when analytics (PostHog, Google Analytics) may run.
//
// Two separate situations:
//  1. Anyone, anywhere on the site: only after they press Accept on the cookie box. PostHog then
//     stores its usual cookies and browser storage.
//  2. A signed-in user inside /dashboard: on by default, until they switch it off in Settings. In
//     this case PostHog runs in memory-only mode: nothing at all is stored on their device.
// Screen recordings only ever run in situation 2, with all text hidden.
import posthog from 'posthog-js';
import type { User } from '@supabase/supabase-js';

export type ConsentChoice = 'granted' | 'denied';

export const GA_ID = 'G-F10E8QHNE4';
const KEY = 'cookie_consent';
export const CONSENT_EVENT = 'cookie-consent-change';
export const OPEN_SETTINGS_EVENT = 'cookie-settings-open';
// Ask again after six months.
const MAX_AGE_MS = 182 * 24 * 60 * 60 * 1000;
// A copy of the account's "analytics off" setting, so it is honoured at once on this device even
// before the sign-in token has been refreshed.
const OPT_OUT_PREFIX = 'analytics_off_';

type Mode = 'full' | 'memory';
let started = false;
let mode: Mode = 'memory';
// Used if the browser blocks storage, so the choice still holds until the page is closed.
let remembered: ConsentChoice | null = null;
// The signed-in account, as far as analytics is concerned. Set by the auth provider.
let account: { id: string; optedOut: boolean } | null = null;

export function getConsent(): ConsentChoice | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return remembered;
    const { choice, at } = JSON.parse(raw);
    if (Date.now() - at > MAX_AGE_MS) return null;
    return choice === 'granted' || choice === 'denied' ? choice : null;
  } catch {
    return remembered;
  }
}

// ── Account setting ───────────────────────────────────────────────────────────

export function isOptedOut(user: User): boolean {
  if (user.user_metadata?.analytics_off === true) return true;
  try {
    return localStorage.getItem(OPT_OUT_PREFIX + user.id) === '1';
  } catch {
    return false;
  }
}

export function setAnalyticsAccount(user: User | null) {
  const previous = account;
  account = user ? { id: user.id, optedOut: isOptedOut(user) } : null;
  if (previous && !account && started) {
    try { posthog.reset(); } catch { /* ignore */ }
  }
  syncAnalytics();
}

export function setAnalyticsOptOut(userId: string, off: boolean) {
  try {
    if (off) localStorage.setItem(OPT_OUT_PREFIX + userId, '1');
    else localStorage.removeItem(OPT_OUT_PREFIX + userId);
  } catch {
    // ignore
  }
  if (account?.id === userId) account.optedOut = off;
  syncAnalytics();
}

// ── The rules ─────────────────────────────────────────────────────────────────

function inDashboard(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname;
  return path === '/dashboard' || path.startsWith('/dashboard/');
}

function dashboardTrackingAllowed(): boolean {
  return !!account && !account.optedOut && inDashboard();
}

// May an event be sent right now?
function eventsAllowed(): boolean {
  if (account?.optedOut) return false;
  return getConsent() === 'granted' || dashboardTrackingAllowed();
}

// Starts PostHog the first time it is needed. Returns false if it must not be used right now.
export function startPostHog(): boolean {
  if (typeof window === 'undefined' || !eventsAllowed()) return false;

  if (!started) {
    const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
    if (!key) return false;
    mode = getConsent() === 'granted' ? 'full' : 'memory';
    posthog.init(key, {
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
      capture_pageview: false,
      capture_pageleave: true,
      persistence: mode === 'full' ? 'localStorage+cookie' : 'memory',
      disable_surveys: true,
      // Automatic click capture must not pick up deck titles, card wording or names.
      mask_all_text: true,
      mask_all_element_attributes: true,
      // Recordings are started by syncAnalytics(), and only for signed-in dashboard use.
      disable_session_recording: true,
      enable_recording_console_log: false,
      session_recording: {
        maskAllInputs: true,
        maskTextSelector: '*',
        blockSelector: 'img, video, canvas, iframe',
      },
      // Last line of defence: anything not allowed right now is dropped before it is sent.
      before_send: event => (eventsAllowed() ? event : null),
    });
    started = true;
    // The recorder is configured by a message from PostHog that arrives a moment later.
    setTimeout(syncAnalytics, 3000);
  } else if (mode === 'memory' && getConsent() === 'granted') {
    // They accepted the cookie box while already in memory-only mode: switch to normal storage.
    posthog.set_config({ persistence: 'localStorage+cookie' });
    mode = 'full';
  }

  try {
    if (account && posthog.get_distinct_id() !== account.id) posthog.identify(account.id);
  } catch {
    // ignore
  }
  syncAnalytics();
  return true;
}

// Starts or stops screen recording to match the rules.
export function syncAnalytics() {
  if (!started) return;
  try {
    if (dashboardTrackingAllowed()) {
      if (!posthog.sessionRecordingStarted()) posthog.startSessionRecording();
    } else if (posthog.sessionRecordingStarted()) {
      posthog.stopSessionRecording();
    }
  } catch {
    // Recording must never break the app.
  }
}

// ── Cookie box ────────────────────────────────────────────────────────────────

// Removes what the analytics tools have stored in this browser.
function clearAnalyticsStorage() {
  const host = window.location.hostname;
  const domains = ['', host, `.${host.replace(/^www\./, '')}`];
  document.cookie.split(';')
    .map(c => c.split('=')[0].trim())
    .filter(name => /^(_ga|_gid|ph_|__ph)/.test(name))
    .forEach(name => domains.forEach(domain => {
      document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ''}`;
    }));
  for (const store of [localStorage, sessionStorage]) {
    Object.keys(store).filter(k => /^(ph_|__ph)/.test(k)).forEach(k => store.removeItem(k));
  }
}

export function setConsent(choice: ConsentChoice) {
  remembered = choice;
  try {
    localStorage.setItem(KEY, JSON.stringify({ choice, at: Date.now() }));
  } catch {
    // Storage blocked: `remembered` covers this visit.
  }
  // Google's own off switch, for a tag that has already loaded on this page.
  (window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] = choice !== 'granted';

  try {
    if (choice === 'granted') {
      startPostHog();
    } else {
      if (started && mode === 'full') {
        // Drop the stored identity and fall back to memory-only mode, which signed-in dashboard
        // use is still allowed to rely on.
        posthog.reset();
        posthog.set_config({ persistence: 'memory' });
        mode = 'memory';
      }
      clearAnalyticsStorage();
      syncAnalytics();
    }
  } catch {
    // Never let clean-up break the page.
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT));
}
