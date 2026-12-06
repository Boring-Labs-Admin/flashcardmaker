'use client';

import { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useDashboard } from '@/lib/dashboard-context';
import { invalidateStatsCache } from '@/lib/statsCache';
import { MIN_PAIRS, playablePairs } from '@/lib/memoryMatch';
import MemoryMatchGame from '@/components/games/MemoryMatchGame';

function PlayContent() {
  const router = useRouter();
  const deckId = useSearchParams().get('deckId');
  const { decks, fetching } = useDashboard();
  // Changing the key starts a fresh game with a new shuffle.
  const [gameKey, setGameKey] = useState(0);

  const deck = decks.find(d => d.id === deckId);
  const pairs = useMemo(() => playablePairs(deck?.flashcards ?? []), [deck]);

  const handleGameEnd = async (pairsMatched: number) => {
    try {
      const res = await fetch('/api/games/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deckId, pairsMatched }),
      });
      if (res.ok) invalidateStatsCache();
    } catch {
      // Non-fatal: the game itself still finished
    }
  };

  if (fetching && !deck) {
    return (
      <div className="cbr-fullscreen-status">
        <Loader2 size={40} strokeWidth={2} className="cbr-spin" />
      </div>
    );
  }

  if (!deck || pairs.length < MIN_PAIRS) {
    return (
      <div className="cbr-fullscreen-status">
        <p>{!deck ? 'We couldn’t find that deck.' : `This deck needs at least ${MIN_PAIRS} cards to play.`}</p>
        <Link href="/dashboard/games/memory-match" className="btn-outline">← Back to Memory Match</Link>
      </div>
    );
  }

  return (
    <MemoryMatchGame
      key={gameKey}
      deckTitle={deck.title}
      pairs={pairs}
      onExit={() => router.push('/dashboard/games/memory-match')}
      onPlayAgain={() => setGameKey(k => k + 1)}
      onGameEnd={handleGameEnd}
    />
  );
}

export default function MemoryMatchPlayPage() {
  return (
    <div className="cbr-page-root">
      <Suspense>
        <PlayContent />
      </Suspense>
    </div>
  );
}
