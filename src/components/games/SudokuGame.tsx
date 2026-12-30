'use client';

import { useEffect, useMemo, useState } from 'react';
import { mulberry32, seededShuffle } from '@/lib/games/rng';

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

// Valid 6x6 Sudoku base (2x3 boxes: 2 rows x 3 cols)
const BASE_GRID = [
  [1, 2, 3, 4, 5, 6],
  [4, 5, 6, 1, 2, 3],
  [2, 3, 1, 5, 6, 4],
  [5, 6, 4, 2, 3, 1],
  [3, 1, 2, 6, 4, 5],
  [6, 4, 5, 3, 1, 2],
];

function generateSudoku6x6(seed: number) {
  const digits = seededShuffle([1, 2, 3, 4, 5, 6], seed);
  const rand = mulberry32(seed + 17);

  // Permute digits
  let grid = BASE_GRID.map((row) => row.map((v) => digits[v - 1]));

  // Swap rows within 2-row bands
  for (let band = 0; band < 3; band++) {
    if (rand() > 0.5) {
      const r1 = band * 2;
      const r2 = band * 2 + 1;
      [grid[r1], grid[r2]] = [grid[r2], grid[r1]];
    }
  }

  // Swap cols within 3-col stacks
  for (let stack = 0; stack < 2; stack++) {
    const perm = seededShuffle([0, 1, 2], seed + stack * 31);
    grid = grid.map((row) => {
      const copy = [...row];
      for (let i = 0; i < 3; i++) {
        copy[stack * 3 + i] = row[stack * 3 + perm[i]];
      }
      return copy;
    });
  }

  // Pick 16 cells to blank out (leaving 20 clues -> fast 45-60s solve)
  const indices = seededShuffle(
    Array.from({ length: 36 }, (_, i) => i),
    seed + 99
  ).slice(0, 16);
  const blankSet = new Set(indices);

  const puzzle = grid.map((row, r) =>
    row.map((val, c) => (blankSet.has(r * 6 + c) ? 0 : val))
  );

  return { solution: grid, puzzle };
}

export default function SudokuGame({ seed, roundStartedAt, onSubmit }: Props) {
  const { solution, puzzle } = useMemo(() => generateSudoku6x6(seed), [seed]);
  const [board, setBoard] = useState<number[][]>(() =>
    puzzle.map((r) => [...r])
  );
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    setBoard(puzzle.map((r) => [...r]));
    setSelected(null);
    setDone(false);
  }, [puzzle]);

  const countCorrectBlanks = (b: number[][]) => {
    let correct = 0;
    let totalBlanks = 0;
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        if (puzzle[r][c] === 0) {
          totalBlanks++;
          if (b[r][c] === solution[r][c]) correct++;
        }
      }
    }
    return { correct, totalBlanks };
  };

  const hasConflict = (r: number, c: number, val: number): boolean => {
    if (val === 0) return false;
    for (let i = 0; i < 6; i++) {
      if (i !== c && board[r][i] === val) return true;
      if (i !== r && board[i][c] === val) return true;
    }
    const br = Math.floor(r / 2) * 2;
    const bc = Math.floor(c / 3) * 3;
    for (let rr = br; rr < br + 2; rr++) {
      for (let cc = bc; cc < bc + 3; cc++) {
        if ((rr !== r || cc !== c) && board[rr][cc] === val) return true;
      }
    }
    return false;
  };

  const handleInput = (num: number) => {
    if (done || !selected) return;
    const [r, c] = selected;
    if (puzzle[r][c] !== 0) return;

    const next = board.map((row) => [...row]);
    next[r][c] = num;
    setBoard(next);

    const { correct, totalBlanks } = countCorrectBlanks(next);
    const elapsed = Math.max(500, Date.now() - roundStartedAt);
    const solved = correct === totalBlanks;

    if (solved) {
      setDone(true);
      const timeBonus = Math.max(0, Math.round((75000 - elapsed) / 1500));
      onSubmit({
        score: Math.min(150, 100 + timeBonus),
        timeMs: elapsed,
        detail: `Solved in ${(elapsed / 1000).toFixed(1)}s`,
        finished: true,
      });
    } else {
      onSubmit({
        score: Math.round((correct / totalBlanks) * 75),
        timeMs: elapsed,
        detail: `${correct}/${totalBlanks} cells`,
        finished: false,
      });
    }
  };

  const { correct, totalBlanks } = countCorrectBlanks(board);

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <div className="flex items-center justify-between w-full text-xs text-slate-300 px-1">
        <span>Tap a blank cell, then pick 1–6</span>
        <span className="font-semibold text-indigo-300">
          {correct}/{totalBlanks} solved
        </span>
      </div>

      {/* 6x6 Grid */}
      <div className="grid grid-cols-6 bg-slate-800 p-1 rounded-xl border-2 border-slate-600 w-full max-w-[320px] aspect-square">
        {board.map((row, r) =>
          row.map((val, c) => {
            const isGiven = puzzle[r][c] !== 0;
            const isSel = selected?.[0] === r && selected?.[1] === c;
            const conflict = !isGiven && hasConflict(r, c, val);
            const borderRight = c === 2 ? 'border-r-2 border-r-slate-400' : 'border-r border-r-slate-700';
            const borderBottom =
              r === 1 || r === 3
                ? 'border-b-2 border-b-slate-400'
                : r === 5
                  ? ''
                  : 'border-b border-b-slate-700';

            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => !isGiven && !done && setSelected([r, c])}
                className={`flex items-center justify-center text-lg font-bold transition select-none ${borderRight} ${borderBottom} ${
                  isSel
                    ? 'bg-indigo-600 text-white'
                    : isGiven
                      ? 'bg-slate-900/90 text-slate-200'
                      : conflict
                        ? 'bg-rose-900/60 text-rose-300'
                        : 'bg-slate-800/70 text-cyan-300 hover:bg-slate-700'
                }`}
              >
                {val !== 0 ? val : ''}
              </button>
            );
          })
        )}
      </div>

      {done ? (
        <div className="w-full py-3 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-center font-semibold">
          🎉 Sudoku Solved! Waiting for other players...
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-1.5 w-full max-w-[320px]">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => handleInput(n)}
              className="py-3 rounded-xl bg-slate-800 hover:bg-indigo-600 active:scale-95 border border-slate-700 text-white font-bold text-lg transition"
            >
              {n}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleInput(0)}
            className="py-3 rounded-xl bg-slate-800 hover:bg-rose-600/80 active:scale-95 border border-slate-700 text-slate-300 font-bold text-sm transition"
          >
            CLR
          </button>
        </div>
      )}
    </div>
  );
}
