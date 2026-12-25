'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { useDashboard } from '@/lib/dashboard-context';

export const SEEN_KEY = 'analytics_notice_seen';
export const NOTICE_DONE_EVENT = 'analytics-notice-done';

// Shown once to everyone using the dashboard, so people who signed up earlier also know that
// their activity is recorded and where to switch it off.
export default function AnalyticsNotice() {
  const { analyticsEnabled } = useAuth();
  const { setSettingsTab, setSettingsOpen } = useDashboard();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(SEEN_KEY)) setVisible(true);
    } catch {
      // Storage blocked: skip the notice rather than show it on every page.
    }
  }, []);

  if (!visible || !analyticsEnabled) return null;

  const dismiss = () => {
    try { localStorage.setItem(SEEN_KEY, '1'); } catch { /* ignore */ }
    setVisible(false);
    window.dispatchEvent(new Event(NOTICE_DONE_EVENT));
  };

  return (
    <section className="analytics-notice ph-no-capture" aria-label="How we improve the app">
      <h2>Help us improve Flashcard Maker</h2>
      <p>
        We record how the dashboard is used, with all text hidden, so we can fix problems and build new
        features. You can switch this off any time in Settings.
      </p>
      <div className="analytics-notice-buttons">
        <button className="secondary" onClick={() => { dismiss(); setSettingsTab('account'); setSettingsOpen(true); }}>
          Settings
        </button>
        <button onClick={dismiss}>OK</button>
      </div>
    </section>
  );
}
