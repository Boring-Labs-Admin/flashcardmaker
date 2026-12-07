'use client';

import Link from 'next/link';
import { Gamepad2, Sparkles, ArrowRight, Grid2x2, Waypoints } from 'lucide-react';

const GAMES = [
  {
    href: '/dashboard/games/memory-match',
    icon: Grid2x2,
    title: 'Memory Match',
    description: 'Flip cards to match each question with its answer. Bigger decks play in more rounds.',
  },
  {
    href: '/dashboard/games/card-connections',
    icon: Waypoints,
    title: 'Card Connections',
    description: 'Draw strings to join each question to its answer, then check your connections.',
  },
];

export default function FlashcardGamesPage() {
  return (
    <div className="container">
      <div style={{ marginBottom: '2rem' }}>
        <h1 className="dashboard-page-title">Flashcard Games</h1>
        <p className="dashboard-page-subtitle">Revise your decks the fun way.</p>
      </div>

      <div className="game-grid">
        {GAMES.map(game => (
          <Link key={game.href} href={game.href} className="game-card">
            <span className="game-card-icon"><game.icon size={26} strokeWidth={1.75} /></span>
            <h2>{game.title}</h2>
            <p>{game.description}</p>
            <span className="game-card-play">Choose a deck <ArrowRight size={15} /></span>
          </Link>
        ))}

        <div className="game-card game-card-soon" aria-disabled="true">
          <span className="game-card-icon"><Gamepad2 size={26} strokeWidth={1.75} /></span>
          <h2>More games coming soon</h2>
          <p>We&apos;re adding new ways to practise. Check back soon.</p>
          <span className="game-card-play"><Sparkles size={15} /> Coming soon</span>
        </div>
      </div>
    </div>
  );
}
