'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useDashboard } from '@/lib/dashboard-context';
import { restorePendingDeck, takePendingDeck } from '@/lib/pendingDeck';
import { Check, X, Zap } from 'lucide-react';
import { track } from '@/lib/analytics';
import type { Deck } from '@/lib/types';

// Mounted inside the dashboard. If the user generated a deck while logged out, then signed in,
// this saves it to their account, takes them to their decks and invites them to study it.
export default function PendingDeckSaver() {
  const { handleDeckSaved } = useDashboard();
  const router = useRouter();
  const pathname = usePathname();
  const ran = useRef(false);
  const [saved, setSaved] = useState<Deck | null>(null);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;

    const pending = takePendingDeck();
    if (!pending) return;

    (async () => {
      try {
        const res = await fetch('/api/decks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: pending.title, topic: pending.topic, flashcards: pending.flashcards }),
        });
        const data = await res.json();
        if (!res.ok || !data.deck) {
          restorePendingDeck(pending);
          return;
        }
        handleDeckSaved(data.deck);
        setSaved(data.deck);
        if (pathname !== '/dashboard/decks') router.replace('/dashboard/decks');
      } catch {
        restorePendingDeck(pending);
      }
    })();
  }, [handleDeckSaved, pathname, router]);

  if (!saved) return null;

  return (
    <div className="modal-overlay active" onClick={() => setSaved(null)}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="saved-deck-title" onClick={e => e.stopPropagation()}>
        <div className="modal-logo"><Check size={40} strokeWidth={2} /></div>
        <div className="modal-title" id="saved-deck-title">Your deck is saved</div>
        <div className="modal-subtitle">{saved.title} is ready. A first study round is the best way to start remembering it.</div>
        <button
          className="modal-btn"
          autoFocus
          onClick={() => {
            track('study_now_clicked', { from: 'after_signup' });
            setSaved(null);
            router.push(`/dashboard/study?deckId=${saved.id}`);
          }}
        >
          <Zap size={16} style={{ verticalAlign: '-2px', marginRight: 6 }} />
          Study now
        </button>
        <button className="modal-close" onClick={() => setSaved(null)}><X size={14} /> Not now</button>
      </div>
    </div>
  );
}
