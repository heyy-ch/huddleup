'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import confetti from 'canvas-confetti';
import {
  Check,
  Copy,
  Crown,
  Play,
  QrCode,
  RotateCcw,
  SkipForward,
  Trophy,
  Users,
} from 'lucide-react';
import { getOrCreatePlayerId, useRoom } from '@/hooks/useRoom';
import { ALL_GAME_IDS, AVATARS, GAME_CATALOG } from '@/lib/games/catalog';
import { GameId, TournamentMode } from '@/lib/types';

import SudokuGame from '@/components/games/SudokuGame';
import TicTacToeDuel from '@/components/games/TicTacToeDuel';
import Connect4Duel from '@/components/games/Connect4Duel';
import WordSprintGame from '@/components/games/WordSprintGame';
import MemoryGame from '@/components/games/MemoryGame';
import MinesweeperGame from '@/components/games/MinesweeperGame';
import RpsDuel from '@/components/games/RpsDuel';
import StopClockGame from '@/components/games/StopClockGame';
import StroopGame from '@/components/games/StroopGame';

export default function RoomPage() {
  const params = useParams<{ code: string }>();
  const router = useRouter();
  const code = (params.code || '').toUpperCase();

  const { room, loading, error, clockOffsetMs, persistent, sendAction, refresh } =
    useRoom(code);

  const [myId, setMyId] = useState('');
  const [nowMs, setNowMs] = useState(Date.now());
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);

  // Direct-join state if arriving via QR/link
  const [joinName, setJoinName] = useState('');
  const [joinAvatar, setJoinAvatar] = useState(AVATARS[1]);
  const [joining, setJoining] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    setMyId(getOrCreatePlayerId());
    const savedName = window.localStorage.getItem('breakroom_name');
    const savedAvatar = window.localStorage.getItem('breakroom_avatar');
    if (savedName) setJoinName(savedName);
    if (savedAvatar) setJoinAvatar(savedAvatar);
  }, []);

  // Local smooth timer tick
  useEffect(() => {
    const id = setInterval(() => {
      setNowMs(Date.now() + clockOffsetMs);
    }, 200);
    return () => clearInterval(id);
  }, [clockOffsetMs]);

  // Confetti on podium
  useEffect(() => {
    if (room?.phase === 'podium') {
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
    }
  }, [room?.phase]);

  const me = room && myId ? room.players[myId] : undefined;

  const sortedPlayers = useMemo(() => {
    if (!room) return [];
    return Object.values(room.players).sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.joinedAt - b.joinedAt;
    });
  }, [room]);

  const inviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/room/${code}`
      : '';

  const handleCopy = async () => {
    if (!inviteUrl) return;
    await navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDirectJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = joinName.trim() || 'Player';
    setJoining(true);
    window.localStorage.setItem('breakroom_name', cleanName);
    window.localStorage.setItem('breakroom_avatar', joinAvatar);
    try {
      const res = await fetch(`/api/rooms/${code}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          avatar: joinAvatar,
          playerId: getOrCreatePlayerId(),
        }),
      });
      if (res.ok) {
        await refresh();
      }
    } finally {
      setJoining(false);
    }
  };

  const safeAction = async (type: string, payload?: Record<string, unknown>) => {
    setActionError(null);
    try {
      await sendAction(type, payload);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Action failed');
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center text-slate-100">
        <div className="text-center">
          <div className="text-3xl mb-2 animate-bounce">🎮</div>
          <div className="text-sm font-semibold">Loading Room {code}...</div>
        </div>
      </main>
    );
  }

  if (error || !room) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <div className="max-w-sm w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center">
          <div className="text-4xl mb-3">🕵️</div>
          <h1 className="text-lg font-bold text-white mb-1">Room Not Found</h1>
          <p className="text-xs text-slate-400 mb-4">
            {error || `Room ${code} does not exist or has expired.`}
          </p>
          <button
            type="button"
            onClick={() => router.push('/')}
            className="w-full py-3 rounded-xl bg-indigo-600 text-white font-bold text-sm"
          >
            Back to Home
          </button>
        </div>
      </main>
    );
  }

  // Direct Join Screen (when scanning QR or opening /room/CODE directly)
  if (!me) {
    return (
      <main className="min-h-screen px-4 py-8 flex items-center justify-center">
        <form
          onSubmit={handleDirectJoin}
          className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col gap-4"
        >
          <div className="text-center">
            <div className="text-xs font-bold uppercase tracking-widest text-indigo-400">
              Joining Room {room.code}
            </div>
            <h1 className="font-display text-2xl font-bold text-white mt-1">
              Hop into HuddleUp
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              {Object.keys(room.players).length} player(s) in room •{' '}
              {room.mode === 'gauntlet' ? 'Office Gauntlet' : 'Elimination Bracket'}
            </p>
          </div>

          <input
            type="text"
            maxLength={18}
            value={joinName}
            onChange={(e) => setJoinName(e.target.value)}
            placeholder="Your nickname"
            className="w-full px-3.5 py-3 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm font-medium focus:outline-none focus:border-indigo-500"
          />

          <div className="grid grid-cols-8 gap-1.5">
            {AVATARS.map((av) => (
              <button
                key={av}
                type="button"
                onClick={() => setJoinAvatar(av)}
                className={`py-1.5 rounded-lg text-xl transition ${
                  joinAvatar === av
                    ? 'bg-indigo-600 ring-2 ring-indigo-300'
                    : 'bg-slate-800'
                }`}
              >
                {av}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={joining}
            className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-base"
          >
            {joining ? 'Joining...' : 'Join Game →'}
          </button>
        </form>
      </main>
    );
  }

  const currentGameId = room.playlist[room.currentRoundIndex];
  const currentGame = currentGameId ? GAME_CATALOG[currentGameId] : null;
  const countdownSec = Math.max(
    1,
    Math.ceil((room.countdownEndsAt - nowMs) / 1000)
  );
  const remainingSec = Math.max(
    0,
    Math.ceil((room.roundEndsAt - nowMs) / 1000)
  );

  const myMatch = room.matches.find(
    (m) => m.player1Id === myId || m.player2Id === myId
  );

  return (
    <main className="min-h-screen px-3 py-4 pb-10">
      <div className="max-w-md mx-auto flex flex-col gap-3">
        {/* Top Bar */}
        <header className="flex items-center justify-between bg-slate-900/90 border border-slate-800 rounded-2xl px-3.5 py-2.5">
          <div className="flex items-center gap-2">
            <span className="text-xl">{me.avatar}</span>
            <div>
              <div className="text-xs font-bold text-white flex items-center gap-1">
                {me.name}
                {me.isHost && (
                  <Crown className="w-3.5 h-3.5 text-amber-400" />
                )}
              </div>
              <div className="text-[11px] text-slate-400">
                Score: <span className="text-indigo-300 font-bold">{me.score}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs font-black tracking-widest text-indigo-300">
              {room.code}
            </span>
            <button
              type="button"
              onClick={() => setShowQr((q) => !q)}
              title="Show QR Code"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
            >
              <QrCode className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleCopy}
              title="Copy Invite Link"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
            >
              {copied ? (
                <Check className="w-4 h-4 text-emerald-400" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
          </div>
        </header>

        {!persistent && process.env.NODE_ENV === 'production' && (
          <div className="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-200 text-[11px]">
            Note: Upstash Redis env vars are not configured; serverless memory may
            reset between instances.
          </div>
        )}

        {showQr && (
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-4 flex flex-col items-center gap-2">
            <div className="bg-white p-3 rounded-xl">
              <QRCodeSVG value={inviteUrl} size={156} />
            </div>
            <div className="text-xs text-slate-300 font-semibold">
              Scan to join Room <span className="text-indigo-300">{room.code}</span>
            </div>
            <div className="text-[11px] text-slate-500 break-all text-center">
              {inviteUrl}
            </div>
          </div>
        )}

        {actionError && (
          <div className="px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs text-center">
            {actionError}
          </div>
        )}

        {/* ==================== PHASE: LOBBY ==================== */}
        {room.phase === 'lobby' && (
          <div className="flex flex-col gap-3">
            {/* Players List */}
            <section className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-1.5 text-sm font-bold text-white">
                  <Users className="w-4 h-4 text-indigo-400" />
                  Who&apos;s In ({sortedPlayers.length})
                </div>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 font-semibold">
                  {room.mode === 'gauntlet'
                    ? 'Office Gauntlet'
                    : 'Elimination Bracket'}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {sortedPlayers.map((p) => (
                  <div
                    key={p.id}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold ${
                      p.id === myId
                        ? 'bg-indigo-600/25 border-indigo-400 text-white'
                        : 'bg-slate-800 border-slate-700 text-slate-200'
                    }`}
                  >
                    <span>{p.avatar}</span>
                    <span>{p.name}</span>
                    {p.isHost && <Crown className="w-3 h-3 text-amber-400" />}
                  </div>
                ))}
              </div>
            </section>

            {/* Playlist Preview & Host Controls */}
            <section className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Tournament Playlist ({room.playlist.length} games)
                </span>
                {me.isHost && (
                  <div className="flex gap-1">
                    {(['gauntlet', 'bracket'] as TournamentMode[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => safeAction('update_settings', { mode: m })}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                          room.mode === m
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {m === 'gauntlet' ? 'Gauntlet' : 'Bracket'}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {(me.isHost ? ALL_GAME_IDS : room.playlist).map((id) => {
                  const g = GAME_CATALOG[id];
                  const active = room.playlist.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={!me.isHost}
                      onClick={() => {
                        const next: GameId[] = active
                          ? room.playlist.length > 1
                            ? room.playlist.filter((x) => x !== id)
                            : room.playlist
                          : [...room.playlist, id];
                        safeAction('update_settings', { playlist: next });
                      }}
                      className={`p-2 rounded-xl border text-center transition ${
                        active
                          ? 'bg-indigo-600/20 border-indigo-400 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-500'
                      }`}
                    >
                      <div className="text-lg">{g.emoji}</div>
                      <div className="text-[11px] font-semibold truncate">
                        {g.shortName}
                      </div>
                    </button>
                  );
                })}
              </div>

              {me.isHost ? (
                <button
                  type="button"
                  onClick={() => safeAction('start_tournament')}
                  className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] text-white font-black text-base flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Start Tournament ({sortedPlayers.length} players)
                </button>
              ) : (
                <div className="py-3 rounded-xl bg-slate-950 border border-slate-800 text-center text-xs text-slate-400 font-semibold">
                  Hang tight — waiting for the host to kick things off...
                </div>
              )}
            </section>
          </div>
        )}

        {/* ==================== PHASE: COUNTDOWN ==================== */}
        {room.phase === 'countdown' && currentGame && (
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center flex flex-col items-center gap-3">
            <div className="text-xs font-bold uppercase tracking-widest text-indigo-400">
              Game {room.currentRoundIndex + 1} of {room.playlist.length}
            </div>
            <div className="text-6xl">{currentGame.emoji}</div>
            <h2 className="text-2xl font-black text-white">
              {currentGame.name}
            </h2>
            <p className="text-xs text-slate-300 max-w-xs">
              {currentGame.rules}
            </p>
            <div className="mt-2 w-20 h-20 rounded-full bg-indigo-600/20 border-2 border-indigo-400 flex items-center justify-center text-4xl font-black text-white animate-pulse">
              {countdownSec}
            </div>
          </section>
        )}

        {/* ==================== PHASE: PLAYING ==================== */}
        {room.phase === 'playing' && currentGame && (
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xl">{currentGame.emoji}</span>
                <div>
                  <div className="text-sm font-black text-white">
                    {currentGame.name}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Round {room.currentRoundIndex + 1}/{room.playlist.length}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div
                  className={`px-3 py-1 rounded-full text-sm font-black tabular-nums ${
                    remainingSec <= 10
                      ? 'bg-rose-500/20 text-rose-300 animate-pulse'
                      : 'bg-slate-800 text-indigo-300'
                  }`}
                >
                  {remainingSec}s
                </div>
                {me.isHost && (
                  <button
                    type="button"
                    onClick={() => safeAction('end_round_early')}
                    title="End Round Early"
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-300"
                  >
                    End
                  </button>
                )}
              </div>
            </div>

            {me.eliminated ? (
              <div className="py-6 text-center flex flex-col gap-3">
                <div className="text-3xl">🍿</div>
                <div className="text-sm font-bold text-white">
                  Spectator Mode
                </div>
                <p className="text-xs text-slate-400">
                  You were eliminated from the bracket—watch the remaining
                  contenders battle it out!
                </p>
                <div className="flex flex-col gap-1.5 text-left mt-2">
                  {room.matches.map((m) => (
                    <div
                      key={m.id}
                      className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs flex justify-between"
                    >
                      <span>
                        {room.players[m.player1Id]?.name} vs{' '}
                        {m.player2Id ? room.players[m.player2Id]?.name : 'BYE'}
                      </span>
                      <span className="text-indigo-300 font-semibold">
                        {m.status === 'finished' ? 'Done' : 'Live'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : currentGame.isDuel ? (
              myMatch ? (
                !myMatch.player2Id ? (
                  <div className="py-10 text-center flex flex-col items-center gap-2">
                    <div className="text-4xl">🍀</div>
                    <div className="text-lg font-black text-emerald-300">
                      Lucky Bye!
                    </div>
                    <p className="text-xs text-slate-400">
                      Odd player count this round—you get +100 pts
                      automatically!
                    </p>
                  </div>
                ) : currentGameId === 'tictactoe' ? (
                  <TicTacToeDuel
                    match={myMatch}
                    myId={myId}
                    players={room.players}
                    onMove={(matchId, move) =>
                      safeAction('duel_move', { matchId, move })
                    }
                  />
                ) : currentGameId === 'connect4' ? (
                  <Connect4Duel
                    match={myMatch}
                    myId={myId}
                    players={room.players}
                    onMove={(matchId, move) =>
                      safeAction('duel_move', { matchId, move })
                    }
                  />
                ) : (
                  <RpsDuel
                    match={myMatch}
                    myId={myId}
                    players={room.players}
                    onMove={(matchId, move) =>
                      safeAction('duel_move', { matchId, move })
                    }
                  />
                )
              ) : (
                <div className="py-8 text-center text-xs text-slate-400">
                  Waiting for match pairing...
                </div>
              )
            ) : currentGameId === 'sudoku' ? (
              <SudokuGame
                seed={room.seed}
                roundStartedAt={room.roundStartedAt}
                onSubmit={(data) => safeAction('submit_score', data)}
              />
            ) : currentGameId === 'wordsprint' ? (
              <WordSprintGame
                seed={room.seed}
                roundStartedAt={room.roundStartedAt}
                onSubmit={(data) => safeAction('submit_score', data)}
              />
            ) : currentGameId === 'memory' ? (
              <MemoryGame
                seed={room.seed}
                roundStartedAt={room.roundStartedAt}
                onSubmit={(data) => safeAction('submit_score', data)}
              />
            ) : currentGameId === 'minesweeper' ? (
              <MinesweeperGame
                seed={room.seed}
                roundStartedAt={room.roundStartedAt}
                onSubmit={(data) => safeAction('submit_score', data)}
              />
            ) : currentGameId === 'stopclock' ? (
              <StopClockGame
                seed={room.seed}
                onSubmit={(data) => safeAction('submit_score', data)}
              />
            ) : (
              <StroopGame
                seed={room.seed}
                roundStartedAt={room.roundStartedAt}
                onSubmit={(data) => safeAction('submit_score', data)}
              />
            )}
          </section>
        )}

        {/* ==================== PHASE: ROUND RESULTS ==================== */}
        {room.phase === 'round_results' && (
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col gap-3">
            <div className="text-center">
              <div className="text-xs font-bold uppercase tracking-widest text-indigo-400">
                Round {room.currentRoundIndex + 1} Complete
              </div>
              <h2 className="text-xl font-black text-white mt-0.5">
                {currentGame?.emoji} {currentGame?.name}
              </h2>
            </div>

            <div className="flex flex-col gap-1.5">
              {sortedPlayers.map((p, idx) => {
                const sub = room.submissions[p.id];
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-xl border ${
                      p.id === myId
                        ? 'bg-indigo-600/20 border-indigo-400/60'
                        : 'bg-slate-950 border-slate-800'
                    } ${p.eliminated ? 'opacity-50' : ''}`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-black text-slate-400 w-5">
                        #{idx + 1}
                      </span>
                      <span className="text-xl">{p.avatar}</span>
                      <div>
                        <div className="text-xs font-bold text-white flex items-center gap-1">
                          {p.name}
                          {p.eliminated && (
                            <span className="text-[10px] text-rose-400">
                              (Out)
                            </span>
                          )}
                        </div>
                        {sub?.detail && (
                          <div className="text-[11px] text-slate-400">
                            {sub.detail}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-black text-white">
                        {p.score}
                      </div>
                      {p.roundScore > 0 && (
                        <div className="text-[11px] font-bold text-emerald-400">
                          +{p.roundScore}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {me.isHost ? (
              <button
                type="button"
                onClick={() => safeAction('next_round')}
                className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-base flex items-center justify-center gap-2"
              >
                <SkipForward className="w-4 h-4" />
                {room.currentRoundIndex + 1 >= room.playlist.length
                  ? 'Show Final Podium 🏆'
                  : 'Next Game →'}
              </button>
            ) : (
              <div className="py-3 rounded-xl bg-slate-950 border border-slate-800 text-center text-xs text-slate-400 font-semibold">
                Waiting for host to launch next round...
              </div>
            )}
          </section>
        )}

        {/* ==================== PHASE: PODIUM ==================== */}
        {room.phase === 'podium' && (
          <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col gap-4 text-center">
            <div>
              <Trophy className="w-10 h-10 text-amber-400 mx-auto mb-1" />
              <h2 className="font-display text-2xl font-bold text-white">
                Who Took the Crown
              </h2>
              <p className="text-xs text-slate-400">
                Final scores after {room.playlist.length} game(s)
              </p>
            </div>

            {/* Top 3 Podium */}
            <div className="grid grid-cols-3 gap-2 items-end pt-2">
              {[1, 0, 2].map((rankIdx) => {
                const p = sortedPlayers[rankIdx];
                if (!p) return <div key={rankIdx} />;
                const heights = ['h-28', 'h-20', 'h-16'];
                const medals = ['🥇', '🥈', '🥉'];
                return (
                  <div key={p.id} className="flex flex-col items-center gap-1">
                    <span className="text-3xl">{p.avatar}</span>
                    <span className="text-xs font-bold text-white truncate max-w-full">
                      {p.name}
                    </span>
                    <div
                      className={`w-full ${heights[rankIdx]} rounded-t-xl border-t-2 flex flex-col items-center justify-center ${
                        rankIdx === 0
                          ? 'bg-amber-500/20 border-amber-400'
                          : rankIdx === 1
                            ? 'bg-slate-400/15 border-slate-300'
                            : 'bg-orange-500/15 border-orange-400'
                      }`}
                    >
                      <span className="text-xl">{medals[rankIdx]}</span>
                      <span className="text-xs font-black text-white">
                        {p.score} pts
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Full Standings */}
            <div className="flex flex-col gap-1.5 text-left">
              {sortedPlayers.map((p, i) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs"
                >
                  <span className="font-semibold text-slate-200">
                    #{i + 1} {p.avatar} {p.name}
                  </span>
                  <span className="font-black text-indigo-300">
                    {p.score} pts
                  </span>
                </div>
              ))}
            </div>

            {me.isHost && (
              <button
                type="button"
                onClick={() => safeAction('restart_lobby')}
                className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                Run It Back
              </button>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
