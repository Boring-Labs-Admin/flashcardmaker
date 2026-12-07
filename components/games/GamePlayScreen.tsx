'use client';

import { ComponentType, Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useDashboard } from '@/lib/dashboard-context';
import { invalidateStatsCache } from '@/lib/statsCache';
import { track } from '@/lib/analytics';
import { MIN_PAIRS, playablePairs, type MatchPair } from '@/lib/memoryMatch';

export interface GameProps {
  deckTitle: string;
  pairs: MatchPair[];
  onExit: () => void;
  onPlayAgain: () => void;
  // Called once, with how many pairs were matched, when the game ends or is left early.
  onGameEnd: (pairsMatched: number) => void;
}

interface Props {
  Game: ComponentType<GameProps>;
  gameName: string;
  pickerHref: string;
}

// Full-screen wrapper shared by the games: loads the chosen deck and records the result.
function PlayContent({ Game, gameName, pickerHref }: Props) {
  const router = useRouter();
  const deckId = useSearchParams().get('deckId');
  const { decks, fetching } = useDashboard();
  // Changing the key starts a fresh game with a new shuffle.
  const [gameKey, setGameKey] = useState(0);

  const deck = decks.find(d => d.id === deckId);
  const pairs = useMemo(() => playablePairs(deck?.flashcards ?? []), [deck]);

  const handleGameEnd = async (pairsMatched: number) => {
    track('game_played', { game: gameName, pairs_matched: pairsMatched });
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
        <Link href={pickerHref} className="btn-outline">← Back to {gameName}</Link>
      </div>
    );
  }

  return (
    <Game
      key={gameKey}
      deckTitle={deck.title}
      pairs={pairs}
      onExit={() => router.push(pickerHref)}
      onPlayAgain={() => setGameKey(k => k + 1)}
      onGameEnd={handleGameEnd}
    />
  );
}

export default function GamePlayScreen(props: Props) {
  return (
    <div className="cbr-page-root">
      <Suspense>
        <PlayContent {...props} />
      </Suspense>
    </div>
  );
}
