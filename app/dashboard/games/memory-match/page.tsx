'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, Layers, Plus, Play } from 'lucide-react';
import { useDashboard } from '@/lib/dashboard-context';
import { MIN_PAIRS, playablePairs, roundCount } from '@/lib/memoryMatch';

export default function MemoryMatchPickerPage() {
  const router = useRouter();
  const { decks, fetching } = useDashboard();

  return (
    <div className="container">
      <Link href="/dashboard/games" className="page-back"><ArrowLeft size={15} /> Back to Games</Link>
      <div style={{ marginBottom: '2rem' }}>
        <h1 className="dashboard-page-title">Memory Match</h1>
        <p className="dashboard-page-subtitle">Choose a deck to play. Every 6 cards make a round.</p>
      </div>

      {fetching ? (
        <div className="loading">
          <div className="spinner"><Loader2 size={40} strokeWidth={2} /></div>
          <p style={{ opacity: 0.7, marginTop: '1rem' }}>Loading your decks...</p>
        </div>
      ) : decks.length === 0 ? (
        <div className="dashboard-empty">
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem', color: 'var(--cobalt-blue)', opacity: 0.5 }}><Layers size={64} strokeWidth={1.5} /></div>
          <h2 style={{ marginBottom: '0.5rem' }}>No decks yet</h2>
          <p style={{ opacity: 0.7, marginBottom: '1rem' }}>Create a deck first, then come back to play.</p>
          <button className="btn-outline" onClick={() => router.push('/dashboard')}><Plus size={15} /> Create Deck</button>
        </div>
      ) : (
        <div className="game-deck-grid">
          {decks.map(deck => {
            const pairs = playablePairs(deck.flashcards ?? []).length;
            const playable = pairs >= MIN_PAIRS;
            const rounds = roundCount(pairs);
            return (
              <div key={deck.id} className={`game-deck${playable ? '' : ' disabled'}`}>
                <div className="game-deck-info">
                  <b title={deck.title}>{deck.title}</b>
                  <span>
                    {playable
                      ? `${pairs} cards · ${rounds} round${rounds === 1 ? '' : 's'}`
                      : `Needs at least ${MIN_PAIRS} cards`}
                  </span>
                </div>
                <button
                  className="btn-outline"
                  disabled={!playable}
                  onClick={() => router.push(`/dashboard/games/memory-match/play?deckId=${deck.id}`)}
                >
                  <Play size={14} /> Play
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
