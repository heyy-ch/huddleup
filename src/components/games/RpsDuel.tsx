'use client';

import { Match, Player, RpsState } from '@/lib/types';

interface Props {
  match: Match;
  myId: string;
  players: Record<string, Player>;
  onMove: (
    matchId: string,
    move: { pick: 'rock' | 'paper' | 'scissors' }
  ) => void;
}

const CHOICES: Array<{
  id: 'rock' | 'paper' | 'scissors';
  label: string;
  emoji: string;
}> = [
  { id: 'rock', label: 'Rock', emoji: '✊' },
  { id: 'paper', label: 'Paper', emoji: '✋' },
  { id: 'scissors', label: 'Scissors', emoji: '✌️' },
];

export default function RpsDuel({ match, myId, players, onMove }: Props) {
  const st = match.state as RpsState | null;
  if (!st) return null;

  const isP1 = match.player1Id === myId;
  const myPick = isP1 ? st.p1Pick : st.p2Pick;
  const oppPick = isP1 ? st.p2Pick : st.p1Pick;

  const p1 = players[match.player1Id];
  const p2 = match.player2Id ? players[match.player2Id] : null;

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <div className="flex items-center justify-between w-full bg-slate-800/80 border border-slate-700 rounded-xl p-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{p1?.avatar}</span>
          <div>
            <div className="text-xs font-bold text-cyan-300">{p1?.name}</div>
            <div className="text-xs text-slate-400">Score: {st.scores.p1}</div>
          </div>
        </div>
        <div className="text-xs font-bold px-3 py-1 rounded-full bg-slate-900 text-slate-200">
          Round {st.round}/{st.maxRounds}
        </div>
        <div className="flex items-center gap-2 text-right">
          <div>
            <div className="text-xs font-bold text-amber-300">{p2?.name}</div>
            <div className="text-xs text-slate-400">Score: {st.scores.p2}</div>
          </div>
          <span className="text-2xl">{p2?.avatar}</span>
        </div>
      </div>

      {st.lastOutcome && (
        <div className="text-xs font-semibold px-3 py-1.5 rounded-full bg-slate-800 text-indigo-300 border border-slate-700">
          Last round: {st.lastOutcome}
        </div>
      )}

      {match.status === 'finished' ? (
        <div className="w-full py-4 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-center font-bold">
          {match.winnerId === myId
            ? '🏆 You won the RPS Showdown!'
            : match.isDraw
              ? '🤝 It’s a Draw!'
              : `${players[match.winnerId || '']?.name ?? 'Opponent'} won!`}
        </div>
      ) : myPick ? (
        <div className="w-full py-6 rounded-2xl bg-slate-800/80 border border-slate-700 text-center">
          <div className="text-4xl mb-2">
            {CHOICES.find((c) => c.id === myPick)?.emoji}
          </div>
          <div className="text-sm font-bold text-white">
            You locked in {myPick.toUpperCase()}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            {oppPick
              ? 'Resolving...'
              : 'Waiting for opponent to pick...'}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2.5 w-full">
          {CHOICES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => onMove(match.id, { pick: c.id })}
              className="py-6 rounded-2xl bg-slate-800 hover:bg-indigo-600/30 border-2 border-slate-700 hover:border-indigo-400 active:scale-95 transition flex flex-col items-center gap-2"
            >
              <span className="text-4xl">{c.emoji}</span>
              <span className="text-xs font-bold text-slate-200">
                {c.label}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
