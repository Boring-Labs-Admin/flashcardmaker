'use client';

import { useEffect } from 'react';
import { Check, X, Zap } from 'lucide-react';
import { PLUS_FEATURES } from '@/components/PricingCards';
import PricingCheckoutButtons from '@/components/PricingCheckoutButtons';
import { LOWEST_PER_MONTH, MONTHLY_PRICE } from '@/lib/pricing';
import { useDashboard } from '@/lib/dashboard-context';

export default function UpgradePlanModal() {
  const { isUpgradeOpen, setUpgradeOpen } = useDashboard();

  useEffect(() => {
    if (!isUpgradeOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setUpgradeOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isUpgradeOpen, setUpgradeOpen]);

  if (!isUpgradeOpen) return null;

  return (
    <div className="modal-overlay active" onClick={() => setUpgradeOpen(false)}>
      <div className="modal modal-upgrade" role="dialog" aria-modal="true" aria-labelledby="upgrade-title" onClick={(e) => e.stopPropagation()}>
        <button className="modal-x" onClick={() => setUpgradeOpen(false)} aria-label="Close"><X size={18} /></button>
        <div className="upgrade-scroll">
          <div className="upgrade-grid">
            <div className="upgrade-left">
              <div className="modal-title" id="upgrade-title">Upgrade to Plus</div>
              <div className="modal-subtitle">Start free. Upgrade when you need more.</div>
              <ul className="upgrade-features">
                {PLUS_FEATURES.map((f, i) => (
                  <li key={i}><Check size={16} strokeWidth={3} />{f}</li>
                ))}
              </ul>
            </div>
            <div className="upgrade-right">
              <div className="kicker"><Zap size={13} /> Flashcard Maker Plus</div>
              <div className="price">From {LOWEST_PER_MONTH}<small> /month</small></div>
              <p className="sub">on the 12-month plan · or {MONTHLY_PRICE} month to month</p>
              <PricingCheckoutButtons />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
