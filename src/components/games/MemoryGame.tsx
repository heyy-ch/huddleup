'use client';

import { useEffect, useMemo, useState } from 'react';
import { seededShuffle } from '@/lib/games/rng';

interface Props {
  seed: number;
  roundStartedAt: number;
  onSubmit: (data: {
    score: number;
    timeMs: number;
    detail: string;
    finished: boolean;
  }) => void;
}

const SYMBOLS = ['🚀', '🔥', '💎', '⚡', '🎯', '🍕', '🎧', '🏆'];

export default function MemoryGame({ seed, roundStartedAt, onSubmit }: Props) {
  const cards = useMemo(
    () => seededShuffle([...SYMBOLS, ...SYMBOLS], seed + 7),
    [seed]
  );

  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    setFlipped([]);
    setMatched(new Set());
    setMoves(0);
    setLocked(false);
  }, [cards]);

  const handleFlip = (idx: number) => {
    if (locked || flipped.includes(idx) || matched.has(idx)) return;
    const nextFlipped = [...flipped, idx];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      const [a, b] = nextFlipped;

      if (cards[a] === cards[b]) {
        const nextMatched = new Set(matched);
        nextMatched.add(a);
        nextMatched.add(b);
        setMatched(nextMatched);
        setFlipped([]);

        const elapsed = Math.max(500, Date.now() - roundStartedAt);
        const pairs = nextMatched.size / 2;

        if (nextMatched.size === cards.length) {
          const efficiencyBonus = Math.max(0, (20 - nextMoves) * 4);
          const speedBonus = Math.max(0, Math.round((55000 - elapsed) / 1500));
          onSubmit({
            score: Math.min(150, 90 + efficiencyBonus + speedBonus),
            timeMs: elapsed,
            detail: `${nextMoves} moves in ${(elapsed / 1000).toFixed(1)}s`,
            finished: true,
          });
        } else {
          onSubmit({
            score: pairs * 9,
            timeMs: elapsed,
            detail: `${pairs}/8 pairs`,
            finished: false,
          });
        }
      } else {
        setLocked(true);
        setTimeout(() => {
          setFlipped([]);
          setLocked(false);
        }, 550);
      }
    }
  };

  const allDone = matched.size === cards.length;

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <div className="flex items-center justify-between w-full text-xs text-slate-300 px-1">
        <span>Pairs: {matched.size / 2}/8</span>
        <span className="font-semibold text-indigo-300">Moves: {moves}</span>
      </div>

      <div className="grid grid-cols-4 gap-2 w-full max-w-[300px] aspect-square">
        {cards.map((sym, idx) => {
          const isOpen = flipped.includes(idx) || matched.has(idx);
          const isDone = matched.has(idx);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleFlip(idx)}
              className={`rounded-xl border-2 flex items-center justify-center text-3xl transition-all active:scale-95 ${
                isDone
                  ? 'bg-emerald-500/20 border-emerald-400/60'
                  : isOpen
                    ? 'bg-indigo-600/30 border-indigo-400'
                    : 'bg-slate-800 border-slate-700 hover:border-slate-500'
              }`}
            >
              {isOpen ? sym : '❓'}
            </button>
          );
        })}
      </div>

      {allDone && (
        <div className="w-full py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-center text-sm font-bold">
          🎉 Cleared in {moves} moves! Waiting for others...
        </div>
      )}
    </div>
  );
}
