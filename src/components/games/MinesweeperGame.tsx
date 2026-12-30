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

const SIZE = 6;
const MINES_COUNT = 6;
const SAFE_TOTAL = SIZE * SIZE - MINES_COUNT;

function buildBoard(seed: number) {
  const mineIndices = new Set(
    seededShuffle(
      Array.from({ length: SIZE * SIZE }, (_, i) => i),
      seed + 101
    ).slice(0, MINES_COUNT)
  );

  const counts = Array(SIZE * SIZE).fill(0);
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const idx = r * SIZE + c;
      if (mineIndices.has(idx)) {
        counts[idx] = -1;
        continue;
      }
      let n = 0;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) {
            if (mineIndices.has(nr * SIZE + nc)) n++;
          }
        }
      }
      counts[idx] = n;
    }
  }
  return counts;
}

export default function MinesweeperGame({
  seed,
  roundStartedAt,
  onSubmit,
}: Props) {
  const board = useMemo(() => buildBoard(seed), [seed]);
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [flagged, setFlagged] = useState<Set<number>>(new Set());
  const [flagMode, setFlagMode] = useState(false);
  const [status, setStatus] = useState<'playing' | 'won' | 'boom'>('playing');

  useEffect(() => {
    setRevealed(new Set());
    setFlagged(new Set());
    setFlagMode(false);
    setStatus('playing');
  }, [board]);

  const floodReveal = (startIdx: number, current: Set<number>) => {
    const next = new Set(current);
    const queue = [startIdx];
    while (queue.length > 0) {
      const idx = queue.shift()!;
      if (next.has(idx)) continue;
      next.add(idx);
      if (board[idx] === 0) {
        const r = Math.floor(idx / SIZE);
        const c = idx % SIZE;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) {
              const nIdx = nr * SIZE + nc;
              if (!next.has(nIdx) && board[nIdx] !== -1) {
                queue.push(nIdx);
              }
            }
          }
        }
      }
    }
    return next;
  };

  const handleTap = (idx: number) => {
    if (status !== 'playing') return;

    if (flagMode) {
      if (revealed.has(idx)) return;
      const next = new Set(flagged);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      setFlagged(next);
      return;
    }

    if (flagged.has(idx) || revealed.has(idx)) return;
    const elapsed = Math.max(500, Date.now() - roundStartedAt);

    if (board[idx] === -1) {
      setStatus('boom');
      const safeRevealed = revealed.size;
      onSubmit({
        score: Math.min(70, safeRevealed * 2),
        timeMs: elapsed,
        detail: `Hit a mine (${safeRevealed}/${SAFE_TOTAL} safe)`,
        finished: true,
      });
      return;
    }

    const nextRev = floodReveal(idx, revealed);
    setRevealed(nextRev);

    if (nextRev.size >= SAFE_TOTAL) {
      setStatus('won');
      const speedBonus = Math.max(0, Math.round((65000 - elapsed) / 1300));
      onSubmit({
        score: Math.min(150, 100 + speedBonus),
        timeMs: elapsed,
        detail: `Cleared in ${(elapsed / 1000).toFixed(1)}s`,
        finished: true,
      });
    } else {
      onSubmit({
        score: Math.round((nextRev.size / SAFE_TOTAL) * 80),
        timeMs: elapsed,
        detail: `${nextRev.size}/${SAFE_TOTAL} safe`,
        finished: false,
      });
    }
  };

  const numColor = (n: number) => {
    if (n === 1) return 'text-cyan-300';
    if (n === 2) return 'text-emerald-300';
    if (n === 3) return 'text-rose-400';
    return 'text-amber-300';
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <div className="flex items-center justify-between w-full text-xs text-slate-300 px-1">
        <span>
          Safe: {revealed.size}/{SAFE_TOTAL} • 💣 {MINES_COUNT}
        </span>
        <button
          type="button"
          onClick={() => setFlagMode((f) => !f)}
          className={`px-3 py-1 rounded-full font-bold border transition ${
            flagMode
              ? 'bg-amber-500/20 border-amber-400 text-amber-300'
              : 'bg-slate-800 border-slate-700 text-slate-300'
          }`}
        >
          {flagMode ? '🚩 Flag Mode ON' : '👆 Reveal Mode'}
        </button>
      </div>

      <div className="grid grid-cols-6 gap-1.5 w-full max-w-[300px] aspect-square">
        {board.map((val, idx) => {
          const isRev = revealed.has(idx);
          const isFlag = flagged.has(idx);
          const showMine = status === 'boom' && val === -1;

          return (
            <button
              key={idx}
              type="button"
              onClick={() => handleTap(idx)}
              className={`rounded-lg border flex items-center justify-center font-black text-base transition active:scale-95 ${
                showMine
                  ? 'bg-rose-600/80 border-rose-400 text-white'
                  : isRev
                    ? 'bg-slate-900 border-slate-800'
                    : isFlag
                      ? 'bg-amber-500/20 border-amber-400/60'
                      : 'bg-slate-800 border-slate-600 hover:bg-slate-700'
              }`}
            >
              {showMine
                ? '💥'
                : isRev
                  ? val > 0
                    ? <span className={numColor(val)}>{val}</span>
                    : ''
                  : isFlag
                    ? '🚩'
                    : ''}
            </button>
          );
        })}
      </div>

      {status !== 'playing' && (
        <div
          className={`w-full py-2.5 rounded-xl text-center text-sm font-bold border ${
            status === 'won'
              ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
              : 'bg-rose-500/20 border-rose-400/40 text-rose-300'
          }`}
        >
          {status === 'won'
            ? '🎉 Board cleared! Waiting for others...'
            : '💥 Boom! Waiting for round to end...'}
        </div>
      )}
    </div>
  );
}
