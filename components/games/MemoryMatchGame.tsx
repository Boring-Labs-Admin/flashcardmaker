'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { X, HelpCircle, Zap, Check } from 'lucide-react';
import LatexRenderer from '@/components/LatexRenderer';
import { formatRoundTimer } from '@/components/study/cbrConstants';
import { buildRounds, buildTiles, type MatchPair, type MatchTile } from '@/lib/memoryMatch';

interface RoundStats {
  moves: number;
  mistakes: number;
  seconds: number;
}

type Phase = 'playing' | 'roundComplete' | 'finished';

const MATCH_DELAY_MS = 900;
const MISMATCH_DELAY_MS = 1500;
const ROUND_END_DELAY_MS = 700;

function textSize(text: string): string {
  if (text.length > 140) return ' mm-text-xs';
  if (text.length > 60) return ' mm-text-sm';
  return '';
}

function Tile({ tile, flipped, matched, wrong, onClick }: {
  tile: MatchTile;
  flipped: boolean;
  matched: boolean;
  wrong: boolean;
  onClick: () => void;
}) {
  return (
    <button
      className={`mm-tile${flipped ? ' flipped' : ''}${matched ? ' matched' : ''}${wrong ? ' wrong' : ''}`}
      onClick={onClick}
      aria-label={flipped ? `${tile.side}: ${tile.text}` : 'Hidden card'}
    >
      <span className="mm-tile-inner">
        <span className="mm-face mm-front"><Zap size={26} strokeWidth={2.5} /></span>
        <span className={`mm-face mm-back mm-${tile.side}`}>
          <span className="mm-side-label">{tile.side === 'question' ? 'Q' : 'A'}</span>
          <span className={`mm-text${textSize(tile.text)}`}>
            {tile.image && <img src={tile.image} alt="" className="mm-image" />}
            {tile.text && <LatexRenderer text={tile.text} />}
          </span>
        </span>
      </span>
    </button>
  );
}

export default function MemoryMatchGame({ deckTitle, pairs, onExit, onPlayAgain, onGameEnd }: {
  deckTitle: string;
  pairs: MatchPair[];
  onExit: () => void;
  onPlayAgain: () => void;
  // Called once, with how many pairs were matched, when the game ends or is left early.
  onGameEnd: (pairsMatched: number) => void;
}) {
  const rounds = useMemo(() => buildRounds(pairs), [pairs]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [tiles, setTiles] = useState<MatchTile[]>(() => buildTiles(rounds[0]));
  const [flipped, setFlipped] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [result, setResult] = useState<'match' | 'wrong' | null>(null);
  const [locked, setLocked] = useState(false);
  const [moves, setMoves] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [phase, setPhase] = useState<Phase>('playing');
  const [history, setHistory] = useState<RoundStats[]>([]);
  const [helpOpen, setHelpOpen] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const reported = useRef(false);
  const secondsRef = useRef(0);
  secondsRef.current = seconds;

  const roundPairs = rounds[roundIndex];
  const matchedPairs = matched.length / 2;
  const completedPairs = rounds.slice(0, roundIndex).reduce((sum, r) => sum + r.length, 0)
    + (phase === 'playing' ? matchedPairs : roundPairs.length);

  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  // The clock only runs while a round is being played and the help window is closed.
  useEffect(() => {
    if (phase !== 'playing' || helpOpen) return;
    const timer = setInterval(() => setSeconds(s => s + 1), 1000);
    return () => clearInterval(timer);
  }, [phase, helpOpen]);

  const report = (pairsMatched: number) => {
    if (reported.current || pairsMatched < 1) return;
    reported.current = true;
    onGameEnd(pairsMatched);
  };

  // Flipping a card only turns it over. Click a flipped card again to take it back, then press
  // "Check match" once two are showing, so there's time to read both before the result.
  const handleTile = (tile: MatchTile) => {
    if (phase !== 'playing' || locked || matched.includes(tile.id)) return;
    if (flipped.includes(tile.id)) {
      setFlipped(f => f.filter(id => id !== tile.id));
      return;
    }
    if (flipped.length >= 2) return;
    setFlipped([...flipped, tile.id]);
  };

  const handleCheck = () => {
    if (phase !== 'playing' || locked || flipped.length !== 2) return;

    const nowFlipped = flipped;
    setMoves(m => m + 1);
    setLocked(true);
    const first = tiles.find(t => t.id === nowFlipped[0])!;
    const second = tiles.find(t => t.id === nowFlipped[1])!;
    // Cards with identical answers are interchangeable, so compare what the answer says, not
    // which card it came from.
    const question = first.side === 'question' ? first : second;
    const answer = first.side === 'question' ? second : first;
    const expected = tiles.find(t => t.pairKey === question.pairKey && t.side === 'answer')!;
    const isMatch = first.side !== second.side
      && answer.text.trim() === expected.text.trim()
      && answer.image === expected.image;

    if (isMatch) {
      setResult('match');
      later(() => {
        const nextMatched = [...matched, ...nowFlipped];
        setMatched(nextMatched);
        setFlipped([]);
        setResult(null);
        setLocked(false);
        if (nextMatched.length === tiles.length) {
          later(() => {
            setHistory(h => [...h, { moves: moves + 1, mistakes, seconds: secondsRef.current }]);
            if (roundIndex === rounds.length - 1) {
              report(rounds.reduce((sum, r) => sum + r.length, 0));
              setPhase('finished');
            } else {
              setPhase('roundComplete');
            }
          }, ROUND_END_DELAY_MS);
        }
      }, MATCH_DELAY_MS);
    } else {
      setMistakes(m => m + 1);
      setResult('wrong');
      setWrongIds(nowFlipped);
      later(() => {
        setWrongIds([]);
        setFlipped([]);
        setResult(null);
        setLocked(false);
      }, MISMATCH_DELAY_MS);
    }
  };

  const startNextRound = () => {
    const next = roundIndex + 1;
    setRoundIndex(next);
    setTiles(buildTiles(rounds[next]));
    setFlipped([]);
    setMatched([]);
    setWrongIds([]);
    setResult(null);
    setLocked(false);
    setMoves(0);
    setMistakes(0);
    setSeconds(0);
    setPhase('playing');
  };

  const handleExit = () => {
    report(completedPairs);
    onExit();
  };

  const total = history.reduce((acc, r) => ({
    moves: acc.moves + r.moves,
    mistakes: acc.mistakes + r.mistakes,
    seconds: acc.seconds + r.seconds,
  }), { moves: 0, mistakes: 0, seconds: 0 });
  const totalPairs = rounds.reduce((sum, r) => sum + r.length, 0);
  const accuracy = total.moves > 0 ? Math.round((totalPairs / total.moves) * 100) : 100;
  const lastRound = history[history.length - 1];

  return (
    <>
      {phase !== 'finished' && (
        <button className="cbr-exit-btn" onClick={handleExit}><X size={16} strokeWidth={2.5} /> Exit</button>
      )}

      <div className="cbr-layout">
        <aside className="cbr-sidebar mm-sidebar">
          <div className="cbr-sidebar-top">
            <div className="cbr-sidebar-deck-name">{deckTitle}</div>
            <div className="mm-game-name">Memory Match</div>
          </div>

          <div className="mm-rounds">
            <div className="mm-round-label">Round {roundIndex + 1} of {rounds.length}</div>
            <div className="mm-round-dots">
              {rounds.map((_, i) => (
                <span
                  key={i}
                  className="cbr-dot"
                  style={{ background: i < roundIndex || (i === roundIndex && phase !== 'playing') ? '#4caf50' : i === roundIndex ? '#ffffff' : '#9aa5b1' }}
                />
              ))}
            </div>
          </div>

          <div className="mm-stats">
            <div><b>{matchedPairs}/{roundPairs.length}</b><span>Pairs matched</span></div>
            <div><b>{moves}</b><span>Moves</span></div>
            <div><b>{mistakes}</b><span>Mistakes</span></div>
          </div>

          <div className="cbr-round-timer mm-timer">This Round:<br />{formatRoundTimer(seconds)}</div>
        </aside>

        <div className="cbr-main">
          <div className="mm-check-bar">
            <span className={`mm-check-msg${result ? ` ${result}` : ''}`} aria-live="polite">
              {result === 'match' ? "It's a match!"
                : result === 'wrong' ? 'Not a match. Remember where they are!'
                : flipped.length === 2 ? 'Ready? Press Check match.'
                : flipped.length === 1 ? 'Now flip a second card.'
                : 'Flip two cards to find a question and its answer.'}
            </span>
            <button className="btn mm-check-btn" onClick={handleCheck} disabled={flipped.length !== 2 || locked}>
              <Check size={16} strokeWidth={3} /> Check match
            </button>
          </div>
          <div className="mm-grid">
            {tiles.map(tile => (
              <Tile
                key={tile.id}
                tile={tile}
                flipped={flipped.includes(tile.id) || matched.includes(tile.id)}
                matched={matched.includes(tile.id) || (result === 'match' && flipped.includes(tile.id))}
                wrong={wrongIds.includes(tile.id)}
                onClick={() => handleTile(tile)}
              />
            ))}
          </div>
        </div>
      </div>

      <button className="cbr-help-btn" onClick={() => setHelpOpen(true)}><HelpCircle size={14} /> Help</button>

      {helpOpen && (
        <div className="modal-overlay active" style={{ zIndex: 1500 }} onClick={() => setHelpOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">How to play Memory Match</div>
            <ol className="mm-help-list">
              <li>Click a card to flip it, then click a second card. Take your time to read both. Click a flipped card again to turn it back.</li>
              <li>Press <b>Check match</b> to see if you found a question and its correct answer. Matching pairs stay face up.</li>
              <li>If the two cards don&apos;t match, they flip back over. Remember where they were!</li>
              <li>Match every pair to finish the round. Each round has up to 6 pairs, so bigger decks have more rounds.</li>
              <li>The timer pauses while this window is open.</li>
            </ol>
            <p className="mm-help-note">Playing keeps your daily streak going. It doesn&apos;t change your Study progress or mastery.</p>
            <button className="modal-close" onClick={() => setHelpOpen(false)}><X size={14} /> Close</button>
          </div>
        </div>
      )}

      {phase === 'roundComplete' && lastRound && (
        <div className="cbr-overlay">
          <h1 className="mm-overlay-title">Round {roundIndex + 1} complete!</h1>
          <div className="mm-summary">
            <div><b>{lastRound.moves}</b><span>Moves</span></div>
            <div><b>{lastRound.mistakes}</b><span>Mistakes</span></div>
            <div><b>{formatRoundTimer(lastRound.seconds)}</b><span>Time</span></div>
          </div>
          <button className="cbr-outline-btn" onClick={startNextRound}>Start round {roundIndex + 2}</button>
          <button className="mm-link-btn" onClick={handleExit}>Exit game</button>
        </div>
      )}

      {phase === 'finished' && (
        <div className="cbr-overlay">
          <h1 className="mm-overlay-title">{rounds.length > 1 ? 'All rounds complete!' : 'Round complete!'}</h1>
          <p className="mm-overlay-sub">You matched all {totalPairs} pairs in {deckTitle}.</p>
          <div className="mm-summary">
            <div><b>{total.moves}</b><span>Moves</span></div>
            <div><b>{total.mistakes}</b><span>Mistakes</span></div>
            <div><b>{accuracy}%</b><span>Accuracy</span></div>
            <div><b>{formatRoundTimer(total.seconds)}</b><span>Total time</span></div>
          </div>
          <div className="mm-overlay-actions">
            <button className="cbr-outline-btn" onClick={onPlayAgain}>Play again</button>
            <button className="cbr-solid-btn" onClick={onExit}>Back to games</button>
          </div>
        </div>
      )}
    </>
  );
}
