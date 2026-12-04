'use client';

import { FREE_AI_CARD_ALLOWANCE, MIN_CARD_COUNT, maxCardsFor, type UserPlanData } from '@/lib/plans';

interface CardCountSliderProps {
  value: number;
  onChange: (value: number) => void;
  planData: UserPlanData | null;
}

// "Up to N cards" picker for AI generation, with the free-plan allowance underneath.
export default function CardCountSlider({ value, onChange, planData }: CardCountSliderProps) {
  const max = maxCardsFor(planData);
  const anonymous = !planData || planData.anonymous;
  const remaining = anonymous ? null : planData.ai_cards_remaining;

  if (max === 0) {
    return (
      <div className="card-count">
        <p className="card-count-note">
          You&apos;ve used all {FREE_AI_CARD_ALLOWANCE} free AI-generated cards. Add cards by hand, or upgrade to Plus.
        </p>
      </div>
    );
  }

  const min = Math.min(MIN_CARD_COUNT, max);
  const shown = Math.min(Math.max(value, min), max);

  return (
    <div className="card-count">
      <label className="card-count-label">
        <span>Number of cards</span>
        <b>Up to {shown}</b>
      </label>
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={shown}
        onChange={e => onChange(Number(e.target.value))}
        aria-label="Maximum number of cards"
      />
      <p className="card-count-note">
        AI may make fewer if your material doesn&apos;t support that many.
        {anonymous && ` Sign up free for decks of up to 100 cards.`}
        {remaining !== null && ` ${remaining} of ${FREE_AI_CARD_ALLOWANCE} free AI cards left.`}
      </p>
    </div>
  );
}
