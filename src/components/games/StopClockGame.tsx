'use client';

import { useEffect, useRef, useState } from 'react';

interface Props {
  seed: number;
  onSubmit: (data: {
    score: number;
    timeMs: number;
    detail: string;
    finished: boolean;
  }) => void;
}

const TARGET_MS = 5000;

export default function StopClockGame({ seed, onSubmit }: Props) {
  const [phase, setPhase] = useState<'ready' | 'running' | 'stopped'>('ready');
  const [elapsedMs, setElapsedMs] = useState(0);
  const startRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    setPhase('ready');
    setElapsedMs(0);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [seed]);

  const startClock = () => {
    startRef.current = performance.now();
    setPhase('running');
    const tick = () => {
      setElapsedMs(performance.now() - startRef.current);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  const stopClock = () => {
    if (phase !== 'running') return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const finalMs = performance.now() - startRef.current;
    setElapsedMs(finalMs);
    setPhase('stopped');

    const diffMs = Math.abs(finalMs - TARGET_MS);
    // 0ms diff -> 150 pts; 2000ms diff -> 10 pts
    const score = Math.max(10, Math.round(150 - diffMs * 0.07));
    onSubmit({
      score,
      timeMs: Math.round(diffMs),
      detail: `${(finalMs / 1000).toFixed(2)}s (off by ${(diffMs / 1000).toFixed(2)}s)`,
      finished: true,
    });
  };

  const isHidden = phase === 'running' && elapsedMs > 1500;
  const diffSec = Math.abs(elapsedMs - TARGET_MS) / 1000;

  return (
    <div className="flex flex-col items-center gap-5 w-full py-2">
      <div className="text-center">
        <div className="text-xs uppercase tracking-widest text-slate-400">
          Target Time
        </div>
        <div className="text-3xl font-black text-indigo-300">5.00s</div>
      </div>

      <div className="w-full max-w-[280px] py-8 rounded-3xl bg-slate-900 border-2 border-slate-700 flex flex-col items-center justify-center">
        {isHidden ? (
          <div className="text-4xl font-black text-slate-500 animate-pulse">
            ?.??s
          </div>
        ) : (
          <div className="text-5xl font-black tabular-nums text-white">
            {(elapsedMs / 1000).toFixed(2)}s
          </div>
        )}
        <div className="text-xs text-slate-400 mt-2">
          {isHidden
            ? 'Timer hidden! Trust your instincts...'
            : phase === 'stopped'
              ? `Off by ${diffSec.toFixed(2)}s`
              : 'Timer hides after 1.50s'}
        </div>
      </div>

      {phase === 'ready' && (
        <button
          type="button"
          onClick={startClock}
          className="w-full max-w-[280px] py-5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white font-black text-xl transition shadow-lg shadow-indigo-600/30"
        >
          START CLOCK
        </button>
      )}

      {phase === 'running' && (
        <button
          type="button"
          onClick={stopClock}
          className="w-full max-w-[280px] py-5 rounded-2xl bg-rose-600 hover:bg-rose-500 active:scale-95 text-white font-black text-xl transition shadow-lg shadow-rose-600/30"
        >
          STOP AT 5.00s!
        </button>
      )}

      {phase === 'stopped' && (
        <div className="w-full py-3 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-center text-sm font-bold">
          ✅ Locked in! Waiting for other players...
        </div>
      )}
    </div>
  );
}
