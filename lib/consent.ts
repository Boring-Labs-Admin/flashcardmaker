// The visitor's analytics cookie choice. Nothing from PostHog or Google Analytics may run, or store
// anything in the browser, unless the choice is "granted".
import posthog from 'posthog-js';

export type ConsentChoice = 'granted' | 'denied';

export const GA_ID = 'G-F10E8QHNE4';
const KEY = 'cookie_consent';
export const CONSENT_EVENT = 'cookie-consent-change';
export const OPEN_SETTINGS_EVENT = 'cookie-settings-open';
// Ask again after six months.
const MAX_AGE_MS = 182 * 24 * 60 * 60 * 1000;

let started = false;
// Used if the browser blocks storage, so the choice still holds until the page is closed.
let remembered: ConsentChoice | null = null;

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

// Starts PostHog the first time it is needed after consent. Returns false if it must not be used.
export function startPostHog(): boolean {
  if (getConsent() !== 'granted') return false;
  if (started) return true;
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key) return false;
  posthog.init(key, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
    capture_pageview: false,
    capture_pageleave: true,
    // Automatic click capture must not pick up deck titles, card wording or names.
    mask_all_text: true,
    mask_all_element_attributes: true,
    disable_session_recording: true,
  });
  // Undo an earlier "reject" if they have changed their mind.
  if (posthog.has_opted_out_capturing()) posthog.opt_in_capturing();
  started = true;
  return true;
}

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

  if (choice === 'granted') {
    if (started) posthog.opt_in_capturing();
    else startPostHog();
  } else {
    try {
      if (started) {
        posthog.reset();
        posthog.opt_out_capturing();
      }
      clearAnalyticsStorage();
    } catch {
      // Never let clean-up break the page.
    }
  }
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT));
}
