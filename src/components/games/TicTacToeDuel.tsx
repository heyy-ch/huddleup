'use client';

import { Match, Player, TicTacToeState } from '@/lib/types';

interface Props {
  match: Match;
  myId: string;
  players: Record<string, Player>;
  onMove: (matchId: string, move: { index: number }) => void;
}

export default function TicTacToeDuel({
  match,
  myId,
  players,
  onMove,
}: Props) {
  const st = match.state as TicTacToeState | null;
  if (!st) return null;

  const isP1 = match.player1Id === myId;
  const myMark = isP1 ? 'X' : 'O';
  const isMyTurn = match.status === 'active' && st.turn === myMark;

  const p1 = players[match.player1Id];
  const p2 = match.player2Id ? players[match.player2Id] : null;

  const oldestX = st.xQueue.length >= 3 ? st.xQueue[0] : -1;
  const oldestO = st.oQueue.length >= 3 ? st.oQueue[0] : -1;

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      {/* Matchup Header */}
      <div className="flex items-center justify-between w-full bg-slate-800/80 border border-slate-700 rounded-xl p-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{p1?.avatar}</span>
          <div>
            <div className="text-xs font-bold text-cyan-300">
              {p1?.name} (X)
            </div>
            <div className="text-xs text-slate-400">Wins: {st.scores.X}/2</div>
          </div>
        </div>
        <div className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-900 text-slate-300">
          Round {st.roundNumber}
        </div>
        <div className="flex items-center gap-2 text-right">
          <div>
            <div className="text-xs font-bold text-amber-300">
              {p2?.name} (O)
            </div>
            <div className="text-xs text-slate-400">Wins: {st.scores.O}/2</div>
          </div>
          <span className="text-2xl">{p2?.avatar}</span>
        </div>
      </div>

      {/* Turn Indicator */}
      <div
        className={`text-sm font-bold px-4 py-1.5 rounded-full ${
          match.status === 'finished'
            ? 'bg-emerald-500/20 text-emerald-300'
            : isMyTurn
              ? 'bg-indigo-500 text-white animate-pulse'
              : 'bg-slate-800 text-slate-400'
        }`}
      >
        {match.status === 'finished'
          ? match.winnerId === myId
            ? '🏆 You won the duel!'
            : match.isDraw
              ? '🤝 Draw!'
              : `${players[match.winnerId || '']?.name ?? 'Opponent'} won!`
          : isMyTurn
            ? `Your turn (${myMark})`
            : `Waiting for ${st.turn === 'X' ? p1?.name : p2?.name}...`}
      </div>

      {/* 3x3 Board */}
      <div className="grid grid-cols-3 gap-2.5 w-full max-w-[290px] aspect-square">
        {st.board.map((cell, idx) => {
          const isFading = idx === oldestX || idx === oldestO;
          return (
            <button
              key={idx}
              type="button"
              disabled={!isMyTurn || cell !== null}
              onClick={() => onMove(match.id, { index: idx })}
              className={`rounded-2xl border-2 flex flex-col items-center justify-center text-4xl font-black transition active:scale-95 ${
                cell === 'X'
                  ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-300'
                  : cell === 'O'
                    ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
                    : isMyTurn
                      ? 'bg-slate-800 border-slate-600 hover:border-indigo-400'
                      : 'bg-slate-800/50 border-slate-700/60'
              } ${isFading ? 'opacity-45 border-dashed' : ''}`}
            >
              <span>{cell}</span>
              {isFading && (
                <span className="text-[9px] uppercase tracking-wider font-semibold text-slate-400 -mt-1">
                  fading
                </span>
              )}
            </button>
          );
        })}
      </div>

      <p className="text-xs text-slate-400 text-center">
        Max 3 marks per player — dashed mark disappears on your next move!
      </p>
    </div>
  );
}
