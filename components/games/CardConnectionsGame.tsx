'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { X, HelpCircle, Check } from 'lucide-react';
import LatexRenderer from '@/components/LatexRenderer';
import { formatRoundTimer } from '@/components/study/cbrConstants';
import { buildRounds, shuffle, type MatchPair } from '@/lib/memoryMatch';
import type { GameProps } from './GamePlayScreen';

type Side = 'q' | 'a';
type Phase = 'playing' | 'roundComplete' | 'finished';
// question key -> answer key
type Connections = Record<string, string>;
interface Point { x: number; y: number }
interface RoundStats { mistakes: number; checks: number; seconds: number }

const RESULT_DELAY_MS = 1600;
const ROUND_END_DELAY_MS = 1100;
const DRAG_THRESHOLD_PX = 6;

function textSize(text: string): string {
  if (text.length > 140) return ' cc-text-xs';
  if (text.length > 60) return ' cc-text-sm';
  return '';
}

// Two different orders, so the answer is never simply straight across for every row.
function buildColumns(round: MatchPair[]) {
  const left = shuffle(round);
  let right = shuffle(round);
  while (right.every((pair, i) => pair.key === left[i].key)) right = shuffle(round);
  return { left, right };
}

// Cards with identical answers are interchangeable: either one counts as correct.
function isCorrect(question: MatchPair, answer: MatchPair): boolean {
  return question.key === answer.key
    || (question.answer.trim() === answer.answer.trim() && question.answerImage === answer.answerImage);
}

function stringPath(from: Point, to: Point): string {
  const bend = (to.x - from.x) / 2;
  return `M ${from.x} ${from.y} C ${from.x + bend} ${from.y}, ${to.x - bend} ${to.y}, ${to.x} ${to.y}`;
}

export default function CardConnectionsGame({ deckTitle, pairs, onExit, onPlayAgain, onGameEnd }: GameProps) {
  const rounds = useMemo(() => buildRounds(pairs), [pairs]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [columns, setColumns] = useState(() => buildColumns(rounds[0]));
  const [connections, setConnections] = useState<Connections>({});
  const [solved, setSolved] = useState<string[]>([]); // question keys confirmed correct
  const [wrong, setWrong] = useState<string[]>([]);
  const [checking, setChecking] = useState(false);
  const [resultText, setResultText] = useState<string | null>(null);
  const [selected, setSelected] = useState<{ side: Side; key: string } | null>(null);
  const [drag, setDrag] = useState<{ side: Side; key: string; to: Point } | null>(null);
  const [anchors, setAnchors] = useState<Record<string, Point>>({});
  const [mistakes, setMistakes] = useState(0);
  const [checks, setChecks] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [phase, setPhase] = useState<Phase>('playing');
  const [history, setHistory] = useState<RoundStats[]>([]);
  const [helpOpen, setHelpOpen] = useState(false);

  const boardRef = useRef<HTMLDivElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const reported = useRef(false);
  const secondsRef = useRef(0);
  secondsRef.current = seconds;
  const suppressClick = useRef(false);
  const stopDrag = useRef<(() => void) | null>(null);

  const roundPairs = rounds[roundIndex];
  const connectedCount = Object.keys(connections).length;
  const allConnected = connectedCount === roundPairs.length;
  const totalPairs = rounds.reduce((sum, r) => sum + r.length, 0);
  const completedPairs = rounds.slice(0, roundIndex).reduce((sum, r) => sum + r.length, 0)
    + (phase === 'playing' ? solved.length : roundPairs.length);

  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };
  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    stopDrag.current?.();
  }, []);

  useEffect(() => {
    if (phase !== 'playing' || helpOpen) return;
    const timer = setInterval(() => setSeconds(s => s + 1), 1000);
    return () => clearInterval(timer);
  }, [phase, helpOpen]);

  // Where each card's connector dot sits, relative to the board, so the strings can be drawn.
  const measure = useCallback(() => {
    const board = boardRef.current;
    if (!board) return;
    const origin = board.getBoundingClientRect();
    const next: Record<string, Point> = {};
    board.querySelectorAll<HTMLElement>('[data-node]').forEach(node => {
      const rect = node.getBoundingClientRect();
      const isQuestion = node.dataset.side === 'q';
      next[node.dataset.node!] = {
        x: (isQuestion ? rect.right : rect.left) - origin.left,
        y: rect.top + rect.height / 2 - origin.top,
      };
    });
    setAnchors(next);
  }, []);

  useLayoutEffect(() => {
    measure();
    // Card heights can change after first paint (maths, images, fonts, window size).
    const observer = new ResizeObserver(measure);
    if (boardRef.current) {
      observer.observe(boardRef.current);
      boardRef.current.querySelectorAll('[data-node]').forEach(node => observer.observe(node));
    }
    return () => observer.disconnect();
  }, [columns, measure]);

  const report = (pairsMatched: number) => {
    if (reported.current || pairsMatched < 1) return;
    reported.current = true;
    onGameEnd(pairsMatched);
  };

  const isSolved = (side: Side, key: string) =>
    side === 'q' ? solved.includes(key) : solved.some(q => connections[q] === key);

  const interactive = phase === 'playing' && !checking;

  // One string per card: connecting replaces whatever either end was joined to.
  const connect = (questionKey: string, answerKey: string) => {
    if (isSolved('q', questionKey) || isSolved('a', answerKey)) return;
    setConnections(current => {
      const next: Connections = {};
      Object.entries(current).forEach(([q, a]) => { if (q !== questionKey && a !== answerKey) next[q] = a; });
      next[questionKey] = answerKey;
      return next;
    });
    setResultText(null);
  };

  const disconnect = (questionKey: string) => {
    if (!interactive || solved.includes(questionKey)) return;
    setConnections(current => {
      const next = { ...current };
      delete next[questionKey];
      return next;
    });
  };

  const join = (from: { side: Side; key: string }, to: { side: Side; key: string }) => {
    if (from.side === to.side) return;
    const question = from.side === 'q' ? from.key : to.key;
    const answer = from.side === 'a' ? from.key : to.key;
    connect(question, answer);
  };

  // Tap (or keyboard) alternative to dragging: pick one card, then its partner.
  const handleClick = (side: Side, key: string) => {
    if (suppressClick.current || !interactive || isSolved(side, key)) return;
    if (selected && selected.side !== side) {
      join(selected, { side, key });
      setSelected(null);
      return;
    }
    if (selected?.key === key && selected.side === side) {
      setSelected(null);
      return;
    }
    // Clicking a connected card picks its string back up.
    const existing = side === 'q'
      ? (connections[key] ? key : undefined)
      : Object.keys(connections).find(q => connections[q] === key);
    if (existing) disconnect(existing);
    setSelected({ side, key });
  };

  const handlePointerDown = (e: React.PointerEvent, side: Side, key: string) => {
    if (!interactive || isSolved(side, key) || e.button !== 0) return;
    // On touch screens only the dot starts a drag, so swiping a card still scrolls the page.
    if (e.pointerType !== 'mouse' && !(e.target as HTMLElement).closest('.cc-dot')) return;

    const start = { x: e.clientX, y: e.clientY };
    let moved = false;
    const toBoard = (ev: PointerEvent): Point => {
      const rect = boardRef.current!.getBoundingClientRect();
      return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
    };
    const onMove = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < DRAG_THRESHOLD_PX) return;
      moved = true;
      setSelected(null);
      setDrag({ side, key, to: toBoard(ev) });
    };
    const finish = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', finish);
      stopDrag.current = null;
      setDrag(null);
    };
    const onUp = (ev: PointerEvent) => {
      finish();
      if (!moved) return; // a plain click, handled by onClick
      // Don't let the click that follows a drag count as a tap.
      suppressClick.current = true;
      setTimeout(() => { suppressClick.current = false; }, 0);
      const target = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>('[data-node]');
      if (target) join({ side, key }, { side: target.dataset.side as Side, key: target.dataset.key! });
    };
    stopDrag.current?.();
    stopDrag.current = finish;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', finish);
  };

  const handleCheck = () => {
    if (!interactive || !allConnected) return;
    const byKey = new Map(roundPairs.map(p => [p.key, p]));
    const unsolved = Object.keys(connections).filter(q => !solved.includes(q));
    const right = unsolved.filter(q => isCorrect(byKey.get(q)!, byKey.get(connections[q])!));
    const incorrect = unsolved.filter(q => !right.includes(q));
    const nowSolved = [...solved, ...right];
    const roundChecks = checks + 1;
    const roundMistakes = mistakes + incorrect.length;

    setSelected(null);
    setSolved(nowSolved);
    setWrong(incorrect);
    setChecks(roundChecks);
    setMistakes(roundMistakes);

    if (incorrect.length === 0) {
      setResultText('All correct!');
      setChecking(true);
      later(() => {
        setHistory(h => [...h, { mistakes: roundMistakes, checks: roundChecks, seconds: secondsRef.current }]);
        if (roundIndex === rounds.length - 1) {
          report(totalPairs);
          setPhase('finished');
        } else {
          setPhase('roundComplete');
        }
      }, ROUND_END_DELAY_MS);
      return;
    }

    setResultText(`${nowSolved.length} correct, ${incorrect.length} to try again.`);
    setChecking(true);
    later(() => {
      setConnections(current => {
        const next = { ...current };
        incorrect.forEach(q => delete next[q]);
        return next;
      });
      setWrong([]);
      setChecking(false);
    }, RESULT_DELAY_MS);
  };

  const startNextRound = () => {
    const next = roundIndex + 1;
    setRoundIndex(next);
    setColumns(buildColumns(rounds[next]));
    setConnections({});
    setSolved([]);
    setWrong([]);
    setChecking(false);
    setResultText(null);
    setSelected(null);
    setMistakes(0);
    setChecks(0);
    setSeconds(0);
    setPhase('playing');
  };

  const handleExit = () => {
    report(completedPairs);
    onExit();
  };

  const renderCard = (pair: MatchPair, side: Side) => {
    const text = side === 'q' ? pair.question : pair.answer;
    const image = side === 'q' ? pair.questionImage : pair.answerImage;
    const questionKey = side === 'q' ? pair.key : Object.keys(connections).find(q => connections[q] === pair.key);
    const connected = questionKey !== undefined && connections[questionKey] !== undefined;
    const state = isSolved(side, pair.key) ? ' solved'
      : connected && wrong.includes(questionKey!) ? ' wrong'
      : selected?.side === side && selected.key === pair.key ? ' selected'
      : connected ? ' connected'
      : '';
    return (
      <button
        key={pair.key}
        className={`cc-card cc-card-${side}${state}`}
        data-node={`${side}:${pair.key}`}
        data-side={side}
        data-key={pair.key}
        onPointerDown={e => handlePointerDown(e, side, pair.key)}
        onClick={() => handleClick(side, pair.key)}
        onDragStart={e => e.preventDefault()}
      >
        <span className={`cc-text${textSize(text)}`}>
          {image && <img src={image} alt="" className="mm-image" />}
          {text && <LatexRenderer text={text} />}
        </span>
        <span className="cc-dot" aria-hidden="true" />
      </button>
    );
  };

  const total = history.reduce((acc, r) => ({
    mistakes: acc.mistakes + r.mistakes,
    checks: acc.checks + r.checks,
    seconds: acc.seconds + r.seconds,
  }), { mistakes: 0, checks: 0, seconds: 0 });
  const accuracy = Math.round((totalPairs / (totalPairs + total.mistakes)) * 100);
  const lastRound = history[history.length - 1];

  const dragFrom = drag ? anchors[`${drag.side}:${drag.key}`] : undefined;

  return (
    <>
      {phase !== 'finished' && (
        <button className="cbr-exit-btn" onClick={handleExit}><X size={16} strokeWidth={2.5} /> Exit</button>
      )}

      <div className="cbr-layout">
        <aside className="cbr-sidebar mm-sidebar">
          <div className="cbr-sidebar-top">
            <div className="cbr-sidebar-deck-name">{deckTitle}</div>
            <div className="mm-game-name">Card Connections</div>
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
            <div><b>{solved.length}/{roundPairs.length}</b><span>Correct</span></div>
            <div><b>{checks}</b><span>Checks</span></div>
            <div><b>{mistakes}</b><span>Mistakes</span></div>
          </div>

          <div className="cbr-round-timer mm-timer">This Round:<br />{formatRoundTimer(seconds)}</div>
        </aside>

        <div className="cbr-main">
          <div className="mm-check-bar">
            <span className={`mm-check-msg${wrong.length > 0 ? ' wrong' : resultText === 'All correct!' ? ' match' : ''}`} aria-live="polite">
              {resultText
                ?? (allConnected
                  ? 'All connected? Press Check connections.'
                  : `Connect each question to its answer. ${connectedCount} of ${roundPairs.length} connected.`)}
            </span>
            <button className="btn mm-check-btn" onClick={handleCheck} disabled={!allConnected || checking}>
              <Check size={16} strokeWidth={3} /> Check connections
            </button>
          </div>

          <div className="cc-board" ref={boardRef}>
            <div className="cc-column">
              <div className="cc-heading">Questions</div>
              {columns.left.map(pair => renderCard(pair, 'q'))}
            </div>
            <div className="cc-column">
              <div className="cc-heading">Answers</div>
              {columns.right.map(pair => renderCard(pair, 'a'))}
            </div>

            <svg className="cc-strings">
              {Object.entries(connections).map(([q, a]) => {
                const from = anchors[`q:${q}`];
                const to = anchors[`a:${a}`];
                if (!from || !to) return null;
                const state = solved.includes(q) ? ' solved' : wrong.includes(q) ? ' wrong' : '';
                return (
                  <g key={q} className={`cc-string${state}`}>
                    <path className="cc-line" d={stringPath(from, to)} />
                    {/* Wide invisible line so a string is easy to click away */}
                    <path className="cc-hit" d={stringPath(from, to)} onClick={() => disconnect(q)} />
                  </g>
                );
              })}
              {drag && dragFrom && (
                <path
                  className="cc-line cc-dragging"
                  d={drag.side === 'q' ? stringPath(dragFrom, drag.to) : stringPath(drag.to, dragFrom)}
                />
              )}
            </svg>
          </div>
        </div>
      </div>

      <button className="cbr-help-btn" onClick={() => setHelpOpen(true)}><HelpCircle size={14} /> Help</button>

      {helpOpen && (
        <div className="modal-overlay active" style={{ zIndex: 1500 }} onClick={() => setHelpOpen(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">How to play Card Connections</div>
            <ol className="mm-help-list">
              <li>Drag from a <b>question</b> to its <b>answer</b> to join them with a string. You can also tap one card and then the other. On a touch screen, drag from the dot.</li>
              <li>To change a string, connect the card to something else. Click a string or a connected card to remove it.</li>
              <li>Once every card is connected, press <b>Check connections</b>.</li>
              <li>Correct strings lock in green. Wrong ones disappear so you can try them again.</li>
              <li>Get them all right to finish the round. Each round has up to 6 pairs.</li>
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
            <div><b>{lastRound.checks}</b><span>Checks</span></div>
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
          <p className="mm-overlay-sub">You connected all {totalPairs} pairs in {deckTitle}.</p>
          <div className="mm-summary">
            <div><b>{total.checks}</b><span>Checks</span></div>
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
