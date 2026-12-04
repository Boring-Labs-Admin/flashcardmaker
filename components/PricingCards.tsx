'use client';

import { ReactNode } from 'react';
import { Check, Zap } from 'lucide-react';
import PricingCheckoutButtons from '@/components/PricingCheckoutButtons';
import PricingSignUpButton from '@/components/PricingSignUpButton';
import { LOWEST_PER_MONTH, MONTHLY_PRICE } from '@/lib/pricing';
import { FREE_AI_CARD_ALLOWANCE, MAX_CARDS_PER_DECK } from '@/lib/plans';

const FREE_FEATURES = [
  `${FREE_AI_CARD_ALLOWANCE} AI-generated cards (paste or upload)`,
  `Up to ${MAX_CARDS_PER_DECK} AI cards at a time`,
  'Unlimited cards you type or import yourself',
  'Save decks to your Dashboard',
  'Spaced repetition & random study modes',
  'Download decks as PDF',
];

export const PLUS_FEATURES: ReactNode[] = [
  <span key="unlimited"><b>Unlimited</b> AI-generated cards</span>,
  <span key="topic">Generate decks from <b>any topic</b> with AI</span>,
  '100,000 character input',
  'Up to 20 files per generation',
  'Priority generation speed',
  'Everything in Free',
];

function Tick({ light }: { light?: boolean }) {
  return <Check size={17} strokeWidth={3} className="tick-icon" color={light ? 'var(--yellow-bolt)' : undefined} />;
}

export default function PricingCards() {
  return (
    <div className="pricing-cards-grid">

      {/* Free */}
      <div className="tier">
        <div className="kicker">Free account</div>
        <div className="price">£0<small> /forever</small></div>
        <p className="sub">No card required</p>
        <PricingSignUpButton />
        <ul>
          {FREE_FEATURES.map((f) => (
            <li key={f}><Tick />{f}</li>
          ))}
        </ul>
      </div>

      {/* Plus — highlighted */}
      <div className="tier pop">
        <span className="pop-badge">Best value</span>
        <div className="kicker"><Zap size={13} /> Flashcard Maker Plus</div>
        <div className="price">From {LOWEST_PER_MONTH}<small> /month</small></div>
        <p className="sub">on the 12-month plan · or {MONTHLY_PRICE} month to month</p>
        <PricingCheckoutButtons />
        <ul>
          {PLUS_FEATURES.map((f, i) => (
            <li key={i}><Tick light />{f}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
