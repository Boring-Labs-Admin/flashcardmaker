'use client';

import { useState } from 'react';
import { Zap } from 'lucide-react';
import { MOST_POPULAR_PLAN, MONTHLY_PRICE, PlusPlanKey, formatGBP, getPlan, savingPercent } from '@/lib/pricing';

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function UpgradeModal({ isOpen, onClose }: UpgradeModalProps) {
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleCheckout = async (productKey: PlusPlanKey) => {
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
        return;
      }
      setError(data.error || 'Something went wrong. Please try again.');
    } catch {
      setError('Something went wrong. Please try again.');
    }
    setLoading(null);
  };

  const mainPlan = getPlan(MOST_POPULAR_PLAN);
  const yearPlan = getPlan('plus_12m');

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.55)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '1rem',
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#004AAD',
          borderRadius: 16,
          padding: '2rem',
          maxWidth: 400,
          width: '100%',
          fontFamily: '"IBM Plex Mono", monospace',
          boxShadow: '0 20px 60px rgba(0,74,173,0.35)',
          position: 'relative',
          color: 'white',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Recommended badge */}
        <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
          <span style={{
            background: '#F5C518',
            color: '#004AAD',
            fontSize: '0.65rem',
            fontWeight: 800,
            letterSpacing: '0.08em',
            padding: '0.25rem 0.75rem',
            borderRadius: 20,
            textTransform: 'uppercase',
          }}>
            Recommended
          </span>
        </div>

        {/* Header */}
        <div style={{ fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.1em', opacity: 0.6, textTransform: 'uppercase', marginBottom: '0.4rem' }}>
          Use it regularly?
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '1.15rem', fontWeight: 800, marginBottom: '1.25rem' }}>
          <Zap size={18} /> Flashcard Maker Plus
        </div>

        {/* Features */}
        <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 1.5rem 0', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {[
            'Generate decks from any topic with AI',
            'Unlimited deck generation',
            'Create larger decks (up to 60 cards)',
            'Paste entire chapters (up to 100,000 chars)',
            'Upload up to 20 files at once',
            'Faster processing, priority queue',
          ].map(feature => (
            <li key={feature} style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ color: '#F5C518', fontWeight: 800 }}>✓</span>
              {feature}
            </li>
          ))}
        </ul>

        {/* CTA buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          <button
            onClick={() => handleCheckout(mainPlan.key)}
            disabled={!!loading}
            style={{
              width: '100%',
              background: '#F5C518',
              border: 'none',
              borderRadius: 8,
              padding: '0.75rem',
              fontSize: '0.9rem',
              fontFamily: 'inherit',
              fontWeight: 800,
              cursor: loading ? 'not-allowed' : 'pointer',
              color: '#004AAD',
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading === mainPlan.key ? 'Opening…' : `Get Plus — ${formatGBP(mainPlan.pence)} for ${mainPlan.label}`}
          </button>
          <button
            onClick={() => handleCheckout(yearPlan.key)}
            disabled={!!loading}
            style={{
              width: '100%',
              background: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.35)',
              borderRadius: 8,
              padding: '0.65rem',
              fontSize: '0.82rem',
              fontFamily: 'inherit',
              fontWeight: 700,
              cursor: loading ? 'not-allowed' : 'pointer',
              color: 'white',
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading === yearPlan.key ? 'Opening…' : `${formatGBP(yearPlan.pence)} for ${yearPlan.label} — save ${savingPercent(yearPlan)}%`}
          </button>
          {error && <p role="alert" style={{ fontSize: '0.78rem', margin: 0, textAlign: 'center', color: '#F5C518' }}>{error}</p>}
          <a href="/pricing#plans" style={{ textAlign: 'center', fontSize: '0.75rem', color: 'white', opacity: 0.75, textDecoration: 'underline' }}>
            See all plans — from {MONTHLY_PRICE} a month
          </a>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: '1px solid rgba(255,255,255,0.2)',
              borderRadius: 8,
              padding: '0.6rem',
              fontSize: '0.82rem',
              fontFamily: 'inherit',
              fontWeight: 600,
              cursor: 'pointer',
              color: 'white',
              opacity: 0.55,
            }}
          >
            Maybe later
          </button>
        </div>
      </div>
    </div>
  );
}
