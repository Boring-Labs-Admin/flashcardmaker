import type { Flashcard } from '@/lib/types';

export const PAIRS_PER_ROUND = 6;
export const MIN_PAIRS = 2;

export interface MatchPair {
  key: string;
  question: string;
  answer: string;
  questionImage?: string;
  answerImage?: string;
}

export interface MatchTile {
  id: string;
  pairKey: string;
  side: 'question' | 'answer';
  text: string;
  image?: string;
}

export function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Cards with nothing on one side can't be matched, so they are left out.
export function playablePairs(cards: Flashcard[]): MatchPair[] {
  return cards.flatMap((card, index) => {
    const hasQuestion = card.question?.trim() || card.questionImage;
    const hasAnswer = card.answer?.trim() || card.answerImage;
    if (!hasQuestion || !hasAnswer) return [];
    return [{
      key: `${index}`,
      question: card.question ?? '',
      answer: card.answer ?? '',
      questionImage: card.questionImage,
      answerImage: card.answerImage,
    }];
  });
}

// How many rounds a deck of this many playable cards makes.
export function roundCount(pairCount: number): number {
  const rounds = Math.ceil(pairCount / PAIRS_PER_ROUND);
  return rounds > 1 && pairCount % PAIRS_PER_ROUND === 1 ? rounds - 1 : Math.max(1, rounds);
}

// Shuffles the deck and splits it into rounds of PAIRS_PER_ROUND. A lone leftover card joins the
// previous round rather than making a round of one.
export function buildRounds(pairs: MatchPair[]): MatchPair[][] {
  const shuffled = shuffle(pairs);
  const rounds: MatchPair[][] = [];
  for (let i = 0; i < shuffled.length; i += PAIRS_PER_ROUND) {
    rounds.push(shuffled.slice(i, i + PAIRS_PER_ROUND));
  }
  if (rounds.length > 1 && rounds[rounds.length - 1].length < MIN_PAIRS) {
    const leftover = rounds.pop()!;
    rounds[rounds.length - 1].push(...leftover);
  }
  return rounds;
}

// Every pair becomes two tiles, a question and its answer, shuffled together.
export function buildTiles(round: MatchPair[]): MatchTile[] {
  return shuffle(
    round.flatMap(pair => [
      { id: `${pair.key}-q`, pairKey: pair.key, side: 'question' as const, text: pair.question, image: pair.questionImage },
      { id: `${pair.key}-a`, pairKey: pair.key, side: 'answer' as const, text: pair.answer, image: pair.answerImage },
    ])
  );
}
