'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { SEEN_KEY, NOTICE_DONE_EVENT } from './AnalyticsNotice';

// A one-off question for people who have never been asked about study reminder emails (everyone
// who signed up before this existed, and Google sign-ups). The answer is saved on their account,
// so nobody is asked twice. We only email people who press "Yes".
export default function ReminderPrompt() {
  const { user, analyticsEnabled, reminderEmails, setReminderEmails } = useAuth();
  const [noticeDone, setNoticeDone] = useState(false);

  // Wait until the "help us improve" notice has been dealt with, so the two never overlap.
  useEffect(() => {
    try {
      if (localStorage.getItem(SEEN_KEY) || !analyticsEnabled) setNoticeDone(true);
    } catch {
      setNoticeDone(true);
    }
    const done = () => setNoticeDone(true);
    window.addEventListener(NOTICE_DONE_EVENT, done);
    return () => window.removeEventListener(NOTICE_DONE_EVENT, done);
  }, [analyticsEnabled]);

  if (!user || !noticeDone || reminderEmails !== null) return null;

  return (
    <section className="analytics-notice ph-no-capture" aria-label="Study reminder emails">
      <h2>Want a study reminder?</h2>
      <p>
        If you stop studying for a couple of weeks, we can send you one email to help you pick up where
        you left off. You can unsubscribe any time.
      </p>
      <div className="analytics-notice-buttons">
        <button className="secondary" onClick={() => setReminderEmails(false)}>No thanks</button>
        <button onClick={() => setReminderEmails(true)}>Yes please</button>
      </div>
    </section>
  );
}
