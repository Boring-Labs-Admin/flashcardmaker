'use client';

import { useState } from 'react';
import { track } from '@/lib/analytics';
import { useAuth } from '@/lib/auth-context';
import FlashboardModal from '@/components/FlashboardModal';
import {
  PLUS_PLANS, MOST_POPULAR_PLAN, PlusPlanKey,
  formatGBP, perMonthPence, savingPercent,
} from '@/lib/pricing';

export default function PricingCheckoutButtons() {
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [showSignIn, setShowSignIn] = useState(false);
  const { user } = useAuth();

  const handleCheckout = async (productKey: PlusPlanKey) => {
    // Where the person came from: a limit popup adds ?from=, otherwise the page they're on.
    const trigger = new URLSearchParams(window.location.search).get('from')
      ?? (window.location.pathname === '/pricing' ? 'pricing_page' : 'dashboard');
    track('upgrade_clicked', { productKey, trigger });
    if (!user) {
      setShowSignIn(true);
      return;
    }
    setError('');
    setLoading(productKey);
    try {
      const res = await fetch('/api/stripe/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productKey }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
        return; // leave the buttons disabled while the browser navigates to Stripe
      }
      setError(data.error || 'Something went wrong. Please try again.');
    } catch {
      setError('Something went wrong. Please try again.');
    }
    setLoading(null);
  };

  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '0.5rem' }}>
        {PLUS_PLANS.map(plan => {
          const popular = plan.key === MOST_POPULAR_PLAN;
          const saving = savingPercent(plan);
          return (
            <button
              key={plan.key}
              onClick={() => handleCheckout(plan.key)}
              disabled={!!loading}
              className={popular ? 'btn-cta-light' : 'btn-cta-ghost'}
              style={{
                width: '100%',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.75rem',
                textAlign: 'left',
                opacity: loading ? 0.7 : 1,
                cursor: loading ? 'not-allowed' : 'pointer',
              }}
            >
              <span>
                <b>{plan.label}</b>
                {popular && <span style={{ marginLeft: '0.5rem', fontSize: '0.65rem', fontWeight: 800, letterSpacing: '0.05em', textTransform: 'uppercase' }}>Most popular</span>}
                <br />
                <small style={{ opacity: 0.8 }}>
                  {formatGBP(perMonthPence(plan))}/month{saving > 0 ? ` · save ${saving}%` : ''}
                </small>
              </span>
              <b>{loading === plan.key ? 'Opening…' : formatGBP(plan.pence)}</b>
            </button>
          );
        })}
        {error && (
          <p role="alert" style={{ fontSize: '0.78rem', margin: '0.25rem 0 0', textAlign: 'center', color: 'var(--yellow-bolt)' }}>{error}</p>
        )}
        <p style={{ fontSize: '0.72rem', opacity: 0.7, textAlign: 'center', margin: '0.25rem 0 0' }}>
          {user
            ? 'Renews automatically at the end of each period. Cancel any time.'
            : 'Sign up free first, then upgrade instantly. Renews automatically; cancel any time.'}
        </p>
      </div>

      <FlashboardModal isOpen={showSignIn} onClose={() => setShowSignIn(false)} next="/pricing" />
    </>
  );
}
