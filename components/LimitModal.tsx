'use client';

import { useEffect, type CSSProperties } from 'react';
import Link from 'next/link';
import { track } from '@/lib/analytics';
import { CalendarClock, FileWarning, Zap, Scissors } from 'lucide-react';
import { FREE_AI_CARD_ALLOWANCE, MAX_CARDS_PER_DECK, PLANS } from '@/lib/plans';

type LimitReason = 'daily' | 'ai_cards' | 'chars';

interface LimitModalProps {
  isOpen: boolean;
  onClose: () => void;
  reason: LimitReason;
  onSignIn?: () => void;
  charsOver?: number;
  onTrimText?: () => void;
  isLoggedIn?: boolean;
  isPlus?: boolean;
}

const FREE_CHARS = PLANS.free.charLimit.toLocaleString('en-GB');
const PLUS_CHARS = PLANS.plus.charLimit.toLocaleString('en-GB');

function content(reason: LimitReason, isLoggedIn: boolean, isPlus: boolean) {
  if (reason === 'daily') {
    return {
      title: "You've used today's free generation",
      body: `Create a free account to get ${FREE_AI_CARD_ALLOWANCE} AI-generated cards, decks of up to ${MAX_CARDS_PER_DECK}, and a place to save and study them.`,
    };
  }
  if (reason === 'ai_cards') {
    return {
      title: 'Free AI cards used up',
      body: `You've used all ${FREE_AI_CARD_ALLOWANCE} AI-generated cards on the free plan. Add cards by hand for free, or upgrade to Plus for unlimited AI cards.`,
    };
  }
  return {
    title: 'Text too long',
    body: isPlus
      ? `Your plan supports up to ${PLUS_CHARS} characters at a time.`
      : `The free limit is ${FREE_CHARS} characters (~10 pages)${isLoggedIn ? '' : ', with or without an account'}. Plus raises it to ${PLUS_CHARS}, so you can paste entire chapters and full documents.`,
  };
}

const BUTTON: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: '0.4rem',
  width: '100%',
  borderRadius: 8,
  padding: '0.7rem 1.25rem',
  fontSize: '0.88rem',
  fontFamily: 'inherit',
  fontWeight: 700,
  textAlign: 'center',
  textDecoration: 'none',
  cursor: 'pointer',
};
const PRIMARY: CSSProperties = { ...BUTTON, background: '#004AAD', color: 'white', border: '1.5px solid #004AAD' };
const SECONDARY: CSSProperties = { ...BUTTON, background: 'transparent', color: '#004AAD', border: '1.5px solid #004AAD' };
const QUIET: CSSProperties = { ...BUTTON, background: 'transparent', color: '#004AAD', border: '1.5px solid #E0E8F5', fontWeight: 600, opacity: 0.75 };

export default function LimitModal({ isOpen, onClose, reason, onSignIn, charsOver, onTrimText, isLoggedIn = false, isPlus = false }: LimitModalProps) {
  // The two popups that offer Plus to someone who doesn't have it.
  const offersPlus = reason !== 'daily' && !isPlus;

  useEffect(() => {
    if (!isOpen) return;
    track('limit_hit', { reason });
    if (offersPlus) track('upgrade_shown', { trigger: `limit_${reason}` });
  }, [isOpen, reason, offersPlus]);

  if (!isOpen) return null;

  const { title, body } = content(reason, isLoggedIn, isPlus);
  const overText = charsOver && charsOver > 0
    ? ` Your text is ${charsOver.toLocaleString('en-GB')} characters over the limit.`
    : '';
  const needsAccount = reason === 'chars' && !isLoggedIn;
  const offerClicked = (action: string) => track('upgrade_offer_clicked', { trigger: `limit_${reason}`, action });

  // Opens in a new tab so the notes already pasted into the generator aren't lost.
  const plansLink = (style: CSSProperties) => (
    <a
      href={`/pricing?from=limit_${reason}`}
      target="_blank"
      rel="noopener"
      style={style}
      onClick={() => offerClicked('see_plans')}
    >
      See Plus plans
    </a>
  );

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
          background: 'white',
          borderRadius: 14,
          padding: '2rem',
          maxWidth: 420,
          width: '100%',
          fontFamily: '"IBM Plex Mono", monospace',
          boxShadow: '0 20px 60px rgba(0,74,173,0.18)',
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Icon */}
        <div style={{ color: '#004AAD', marginBottom: '0.75rem' }}>
          {reason === 'daily' ? <CalendarClock size={40} strokeWidth={1.75} /> : reason === 'chars' ? <FileWarning size={40} strokeWidth={1.75} /> : <Zap size={40} strokeWidth={1.75} />}
        </div>

        {/* Title */}
        <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#004AAD', marginBottom: '0.75rem', lineHeight: 1.3 }}>
          {title}
        </h2>

        {/* Body */}
        <p style={{ fontSize: '0.85rem', opacity: 0.7, marginBottom: '1.5rem', lineHeight: 1.6 }}>
          {body}{overText}
        </p>

        {/* CTAs */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          {reason === 'daily' && (onSignIn ? (
            <button onClick={() => { onSignIn(); onClose(); }} style={PRIMARY}>Sign up free</button>
          ) : (
            <Link href="/dashboard" onClick={onClose} style={PRIMARY}>Sign up free</Link>
          ))}

          {needsAccount && (
            <a href="/login?mode=signup" target="_blank" rel="noopener" style={PRIMARY} onClick={() => offerClicked('create_account')}>
              Create a free account
            </a>
          )}
          {offersPlus && !needsAccount && plansLink(PRIMARY)}

          {reason === 'chars' && onTrimText && (
            <button onClick={onTrimText} style={isPlus ? PRIMARY : SECONDARY}>
              <Scissors size={15} /> Trim text and try again
            </button>
          )}
          {needsAccount && plansLink(QUIET)}

          {reason === 'ai_cards' && (
            <Link href="/dashboard" onClick={onClose} style={SECONDARY}>Add cards by hand</Link>
          )}

          <button onClick={onClose} style={QUIET}>Close</button>
        </div>
      </div>
    </div>
  );
}
