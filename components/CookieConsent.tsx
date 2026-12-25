'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { GoogleAnalytics } from '@next/third-parties/google';
import { useAuth } from '@/lib/auth-context';
import { track, trackSignedIn } from '@/lib/analytics';
import {
  CONSENT_EVENT, OPEN_SETTINGS_EVENT, GA_ID, getConsent, setConsent, type ConsentChoice,
} from '@/lib/consent';

// undefined until the browser has been checked, so nothing flashes up during page load.
function useConsent() {
  const [choice, setChoice] = useState<ConsentChoice | null | undefined>(undefined);
  useEffect(() => {
    const read = () => setChoice(getConsent());
    read();
    window.addEventListener(CONSENT_EVENT, read);
    return () => window.removeEventListener(CONSENT_EVENT, read);
  }, []);
  return choice;
}

// Records page views where allowed.
function Pageviews({ granted, accountId }: { granted: boolean; accountId?: string }) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  useEffect(() => {
    if (!pathname) return;
    // track() itself decides whether this page may be recorded (accepted cookies, or a signed-in
    // user inside the dashboard).
    track('$pageview', { $current_url: window.location.origin + pathname + (search ? `?${search}` : '') });
  }, [granted, accountId, pathname, search]);
  return null;
}

// The cookie box, plus the analytics tools that depend on the answer.
export default function CookieConsent() {
  const choice = useConsent();
  const { user } = useAuth();
  const [reopened, setReopened] = useState(false);
  const granted = choice === 'granted';

  useEffect(() => {
    const open = () => setReopened(true);
    window.addEventListener(OPEN_SETTINGS_EVENT, open);
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, open);
  }, []);

  // Someone already signed in who accepts now still needs linking to their account.
  useEffect(() => {
    if (granted && user) trackSignedIn(user);
  }, [granted, user]);

  const choose = (next: ConsentChoice) => {
    setConsent(next);
    setReopened(false);
  };

  return (
    <>
      {granted && <GoogleAnalytics gaId={GA_ID} />}
      <Pageviews granted={granted} accountId={user?.id} />
      {(choice === null || reopened) && (
        <section className="cookie-box" aria-label="Cookie choice">
          <h2>Cookies on Flashcard Maker</h2>
          <p>
            We&apos;d like to use analytics cookies to see how the site is used and improve it.{' '}
            <Link href="/privacy-policy">Privacy policy</Link>
          </p>
          {reopened && choice && <p className="cookie-box-current">Your current choice: {granted ? 'accepted' : 'rejected'}.</p>}
          <div className="cookie-box-buttons">
            <button onClick={() => choose('denied')}>Reject</button>
            <button onClick={() => choose('granted')}>Accept</button>
          </div>
        </section>
      )}
    </>
  );
}
