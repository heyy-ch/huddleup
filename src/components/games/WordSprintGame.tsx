'use client';

import { useEffect, useMemo, useState } from 'react';
import { mulberry32 } from '@/lib/games/rng';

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

const WORDS = [
  'STACK', 'CLOUD', 'SLACK', 'BOOST', 'SPARK', 'PIXEL', 'BRAIN', 'CHESS',
  'QUEST', 'SCORE', 'TIMER', 'PRIZE', 'SWIFT', 'BLAZE', 'CRISP', 'FOCUS',
  'LOGIC', 'SMART', 'TEAMS', 'BREAK', 'LUNCH', 'BADGE', 'CHART', 'FLASH',
  'MATCH', 'SPEED', 'TRICK', 'VALID', 'WORLD', 'BOARD', 'ROUND', 'CLASH',
  'PRIDE', 'SHINE', 'POWER', 'DRIVE', 'BUILD', 'CRAFT', 'PULSE', 'SOLVE',
];

const KEY_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'DEL'],
];

type LetterState = 'correct' | 'present' | 'absent';

function evaluateGuess(guess: string, target: string): LetterState[] {
  const result: LetterState[] = Array(5).fill('absent');
  const targetArr = target.split('');
  const used = Array(5).fill(false);

  for (let i = 0; i < 5; i++) {
    if (guess[i] === targetArr[i]) {
      result[i] = 'correct';
      used[i] = true;
    }
  }
  for (let i = 0; i < 5; i++) {
    if (result[i] === 'correct') continue;
    const idx = targetArr.findIndex((ch, j) => !used[j] && ch === guess[i]);
    if (idx !== -1) {
      result[i] = 'present';
      used[idx] = true;
    }
  }
  return result;
}

export default function WordSprintGame({
  seed,
  roundStartedAt,
  onSubmit,
}: Props) {
  const target = useMemo(() => {
    const rand = mulberry32(seed + 42);
    return WORDS[Math.floor(rand() * WORDS.length)];
  }, [seed]);

  const [guesses, setGuesses] = useState<string[]>([]);
  const [current, setCurrent] = useState('');
  const [done, setDone] = useState(false);
  const [won, setWon] = useState(false);

  useEffect(() => {
    setGuesses([]);
    setCurrent('');
    setDone(false);
    setWon(false);
  }, [target]);

  const keyColors = useMemo(() => {
    const map: Record<string, LetterState> = {};
    for (const g of guesses) {
      const states = evaluateGuess(g, target);
      for (let i = 0; i < 5; i++) {
        const ch = g[i];
        const st = states[i];
        if (st === 'correct') map[ch] = 'correct';
        else if (st === 'present' && map[ch] !== 'correct') map[ch] = 'present';
        else if (!map[ch]) map[ch] = 'absent';
      }
    }
    return map;
  }, [guesses, target]);

  const handleKey = (key: string) => {
    if (done) return;
    if (key === 'DEL') {
      setCurrent((c) => c.slice(0, -1));
      return;
    }
    if (key === 'ENTER') {
      if (current.length !== 5) return;
      const nextGuesses = [...guesses, current];
      setGuesses(nextGuesses);
      setCurrent('');

      const elapsed = Math.max(500, Date.now() - roundStartedAt);
      if (current === target) {
        setDone(true);
        setWon(true);
        const guessScore = (7 - nextGuesses.length) * 20; // 120 down to 20
        const speedBonus = Math.max(0, Math.round((70000 - elapsed) / 2500));
        onSubmit({
          score: Math.min(150, guessScore + speedBonus),
          timeMs: elapsed,
          detail: `Solved in ${nextGuesses.length}/6 (${(elapsed / 1000).toFixed(1)}s)`,
          finished: true,
        });
      } else if (nextGuesses.length >= 6) {
        setDone(true);
        onSubmit({
          score: 15,
          timeMs: elapsed,
          detail: `Out of tries (${target})`,
          finished: true,
        });
      } else {
        const bestMatch = evaluateGuess(current, target).filter(
          (s) => s === 'correct'
        ).length;
        onSubmit({
          score: bestMatch * 10,
          timeMs: elapsed,
          detail: `Try ${nextGuesses.length}/6`,
          finished: false,
        });
      }
      return;
    }
    if (/^[A-Z]$/.test(key) && current.length < 5) {
      setCurrent((c) => c + key);
    }
  };

  return (
    <div className="flex flex-col items-center gap-2.5 w-full">
      {/* 6x5 Grid */}
      <div className="grid grid-rows-6 gap-1.5 w-full max-w-[260px]">
        {Array.from({ length: 6 }, (_, r) => {
          const word =
            r < guesses.length
              ? guesses[r]
              : r === guesses.length
                ? current.padEnd(5, ' ')
                : '     ';
          const states =
            r < guesses.length ? evaluateGuess(guesses[r], target) : null;

          return (
            <div key={r} className="grid grid-cols-5 gap-1.5">
              {Array.from({ length: 5 }, (_, c) => {
                const ch = word[c]?.trim() || '';
                const st = states?.[c];
                return (
                  <div
                    key={c}
                    className={`aspect-square rounded-lg border-2 flex items-center justify-center font-black text-lg transition ${
                      st === 'correct'
                        ? 'bg-emerald-600 border-emerald-500 text-white'
                        : st === 'present'
                          ? 'bg-amber-500 border-amber-400 text-white'
                          : st === 'absent'
                            ? 'bg-slate-700 border-slate-600 text-slate-300'
                            : ch
                              ? 'bg-slate-800 border-slate-400 text-white'
                              : 'bg-slate-900 border-slate-800 text-white'
                    }`}
                  >
                    {ch}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {done ? (
        <div
          className={`w-full py-2.5 rounded-xl text-center text-sm font-bold border ${
            won
              ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
              : 'bg-rose-500/20 border-rose-400/40 text-rose-300'
          }`}
        >
          {won
            ? `🎉 Nailed "${target}" in ${guesses.length}/6!`
            : `The word was "${target}". Waiting for others...`}
        </div>
      ) : (
        <div className="flex flex-col gap-1.5 w-full max-w-[350px]">
          {KEY_ROWS.map((row, idx) => (
            <div key={idx} className="flex justify-center gap-1">
              {row.map((k) => {
                const st = keyColors[k];
                const isWide = k === 'ENTER' || k === 'DEL';
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => handleKey(k)}
                    className={`${
                      isWide ? 'px-2.5 text-[11px]' : 'flex-1 text-sm'
                    } py-3 rounded-lg font-bold active:scale-95 transition ${
                      st === 'correct'
                        ? 'bg-emerald-600 text-white'
                        : st === 'present'
                          ? 'bg-amber-500 text-white'
                          : st === 'absent'
                            ? 'bg-slate-800 text-slate-500'
                            : 'bg-slate-700 text-white hover:bg-slate-600'
                    }`}
                  >
                    {k === 'DEL' ? '⌫' : k}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
