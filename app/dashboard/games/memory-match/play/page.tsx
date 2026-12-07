'use client';

import GamePlayScreen from '@/components/games/GamePlayScreen';
import MemoryMatchGame from '@/components/games/MemoryMatchGame';

export default function MemoryMatchPlayPage() {
  return <GamePlayScreen Game={MemoryMatchGame} gameName="Memory Match" pickerHref="/dashboard/games/memory-match" />;
}
