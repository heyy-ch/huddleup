'use client';

import { Connect4State, Match, Player } from '@/lib/types';

interface Props {
  match: Match;
  myId: string;
  players: Record<string, Player>;
  onMove: (matchId: string, move: { col: number }) => void;
}

export default function Connect4Duel({ match, myId, players, onMove }: Props) {
  const st = match.state as Connect4State | null;
  if (!st) return null;

  const isP1 = match.player1Id === myId;
  const myDisc = isP1 ? 'R' : 'Y';
  const isMyTurn = match.status === 'active' && st.turn === myDisc;

  const p1 = players[match.player1Id];
  const p2 = match.player2Id ? players[match.player2Id] : null;

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <div className="flex items-center justify-between w-full bg-slate-800/80 border border-slate-700 rounded-xl p-3">
        <div className="flex items-center gap-2">
          <span className="w-4 h-4 rounded-full bg-rose-500 inline-block" />
          <span className="text-xs font-bold text-rose-300">{p1?.name}</span>
        </div>
        <span className="text-xs text-slate-400 font-semibold">VS</span>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-amber-300">{p2?.name}</span>
          <span className="w-4 h-4 rounded-full bg-amber-400 inline-block" />
        </div>
      </div>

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
            ? '🏆 Connect 4! You won!'
            : match.isDraw
              ? '🤝 Board Full — Draw!'
              : `${players[match.winnerId || '']?.name ?? 'Opponent'} won!`
          : isMyTurn
            ? `Your turn — tap a column`
            : `Waiting for ${st.turn === 'R' ? p1?.name : p2?.name}...`}
      </div>

      {/* 7x6 Board */}
      <div className="bg-blue-900/60 border-2 border-blue-500/40 rounded-2xl p-2 w-full max-w-[340px]">
        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: 7 }, (_, col) => {
            const colFull = st.board[0][col] !== null;
            return (
              <button
                key={col}
                type="button"
                disabled={!isMyTurn || colFull}
                onClick={() => onMove(match.id, { col })}
                className={`flex flex-col gap-1.5 p-0.5 rounded-lg transition ${
                  isMyTurn && !colFull
                    ? 'hover:bg-blue-700/40 active:scale-[0.98]'
                    : ''
                }`}
              >
                {Array.from({ length: 6 }, (_, row) => {
                  const cell = st.board[row][col];
                  const isLast =
                    st.lastMove?.row === row && st.lastMove?.col === col;
                  return (
                    <div
                      key={row}
                      className={`w-full aspect-square rounded-full border transition-all ${
                        cell === 'R'
                          ? 'bg-rose-500 border-rose-300 shadow-inner'
                          : cell === 'Y'
                            ? 'bg-amber-400 border-amber-200 shadow-inner'
                            : 'bg-slate-950/90 border-slate-800'
                      } ${isLast ? 'ring-2 ring-white' : ''}`}
                    />
                  );
                })}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
