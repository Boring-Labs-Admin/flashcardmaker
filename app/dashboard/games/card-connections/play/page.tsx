'use client';

import GamePlayScreen from '@/components/games/GamePlayScreen';
import CardConnectionsGame from '@/components/games/CardConnectionsGame';

export default function CardConnectionsPlayPage() {
  return <GamePlayScreen Game={CardConnectionsGame} gameName="Card Connections" pickerHref="/dashboard/games/card-connections" />;
}
