'use client';

import { useEffect, useState } from 'react';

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

const COLORS = [
  { id: 'red', label: 'RED', textClass: 'text-rose-400', btnClass: 'bg-rose-600 hover:bg-rose-500' },
  { id: 'blue', label: 'BLUE', textClass: 'text-sky-400', btnClass: 'bg-sky-600 hover:bg-sky-500' },
  { id: 'green', label: 'GREEN', textClass: 'text-emerald-400', btnClass: 'bg-emerald-600 hover:bg-emerald-500' },
  { id: 'yellow', label: 'YELLOW', textClass: 'text-amber-300', btnClass: 'bg-amber-500 hover:bg-amber-400' },
];

function nextPrompt(prevInk?: string) {
  const word = COLORS[Math.floor(Math.random() * COLORS.length)];
  let ink = COLORS[Math.floor(Math.random() * COLORS.length)];
  if (ink.id === prevInk) {
    ink = COLORS[(COLORS.indexOf(ink) + 1) % COLORS.length];
  }
  return { word, ink };
}

export default function StroopGame({ seed, roundStartedAt, onSubmit }: Props) {
  const [prompt, setPrompt] = useState(() => nextPrompt());
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);

  useEffect(() => {
    setPrompt(nextPrompt());
    setScore(0);
    setStreak(0);
    setCorrectCount(0);
  }, [seed]);

  const handlePick = (colorId: string) => {
    const isRight = colorId === prompt.ink.id;
    const nextStreak = isRight ? streak + 1 : 0;
    const delta = isRight ? 8 + Math.min(6, nextStreak) : -5;
    const nextScore = Math.max(0, Math.min(150, score + delta));
    const nextCorrect = isRight ? correctCount + 1 : correctCount;

    setStreak(nextStreak);
    setScore(nextScore);
    setCorrectCount(nextCorrect);
    setPrompt(nextPrompt(prompt.ink.id));

    onSubmit({
      score: nextScore,
      timeMs: Math.max(500, Date.now() - roundStartedAt),
      detail: `${nextCorrect} hits (streak ${nextStreak})`,
      finished: false,
    });
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <div className="flex items-center justify-between w-full text-xs text-slate-300 px-1">
        <span>Tap the INK COLOR, not the word!</span>
        <span className="font-bold text-indigo-300">
          {score} pts {streak >= 3 ? `🔥×${streak}` : ''}
        </span>
      </div>

      <div className="w-full py-10 rounded-3xl bg-slate-900 border-2 border-slate-700 flex items-center justify-center">
        <span className={`text-5xl font-black tracking-wider ${prompt.ink.textClass}`}>
          {prompt.word.label}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 w-full">
        {COLORS.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => handlePick(c.id)}
            className={`py-5 rounded-2xl font-black text-white text-lg active:scale-95 transition shadow-md ${c.btnClass}`}
          >
            {c.label}
          </button>
        ))}
      </div>
    </div>
  );
}
