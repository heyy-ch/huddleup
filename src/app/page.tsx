'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ALL_GAME_IDS,
  AVATARS,
  GAME_CATALOG,
  PRESET_PLAYLISTS,
} from '@/lib/games/catalog';
import { GameId, TournamentMode } from '@/lib/types';
import { getOrCreatePlayerId } from '@/hooks/useRoom';
import { Sparkles, Trophy, Users, Zap } from 'lucide-react';

export default function HomePage() {
  const router = useRouter();
  const [tab, setTab] = useState<'join' | 'create'>('create');
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState(AVATARS[0]);
  const [roomCode, setRoomCode] = useState('');
  const [mode, setMode] = useState<TournamentMode>('gauntlet');
  const [playlist, setPlaylist] = useState<GameId[]>(PRESET_PLAYLISTS[1].games);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const savedName = window.localStorage.getItem('breakroom_name');
    const savedAvatar = window.localStorage.getItem('breakroom_avatar');
    if (savedName) setName(savedName);
    if (savedAvatar) setAvatar(savedAvatar);

    const params = new URLSearchParams(window.location.search);
    const joinCode = params.get('join');
    if (joinCode) {
      setRoomCode(joinCode.toUpperCase());
      setTab('join');
    }
  }, []);

  const persistProfile = (n: string, a: string) => {
    window.localStorage.setItem('breakroom_name', n);
    window.localStorage.setItem('breakroom_avatar', a);
  };

  const toggleGame = (id: GameId) => {
    setPlaylist((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((g) => g !== id)
          : prev
        : [...prev, id]
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim() || 'Host';
    setBusy(true);
    setError(null);
    persistProfile(cleanName, avatar);

    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          avatar,
          mode,
          playlist,
          playerId: getOrCreatePlayerId(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not create room');
      router.push(`/room/${data.room.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create room');
      setBusy(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = roomCode.trim().toUpperCase();
    if (cleanCode.length < 4) {
      setError('Enter a 4-character room code');
      return;
    }
    const cleanName = name.trim() || 'Player';
    setBusy(true);
    setError(null);
    persistProfile(cleanName, avatar);

    try {
      const res = await fetch(`/api/rooms/${cleanCode}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          avatar,
          playerId: getOrCreatePlayerId(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Room not found');
      router.push(`/room/${cleanCode}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to join room');
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen px-4 py-6">
      <div className="max-w-md mx-auto flex flex-col gap-5">
        {/* Header */}
        <header className="text-center pt-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-yellow-400/20 border border-yellow-300/40 text-yellow-200 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            9 Quick Mini-Games • No Sign-Up
          </div>
          <h1 className="font-display text-5xl font-bold tracking-tight text-white drop-shadow-sm">
            Huddle<span className="text-yellow-300">Up</span>
          </h1>
          <p className="text-sm text-purple-100/85 mt-1.5">
            Grab your phone, pick an emoji, and settle who&apos;s the office
            champ on your break.
          </p>
        </header>

        {/* Profile Card */}
        <section className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 flex flex-col gap-3 shadow-xl">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              What should we call you?
            </label>
            <input
              type="text"
              maxLength={18}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Chirag"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-yellow-400 text-sm font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Pick your vibe
            </label>
            <div className="grid grid-cols-8 gap-1.5">
              {AVATARS.map((av) => (
                <button
                  key={av}
                  type="button"
                  onClick={() => setAvatar(av)}
                  className={`py-1.5 rounded-lg text-xl transition ${
                    avatar === av
                      ? 'bg-indigo-600 ring-2 ring-indigo-300 scale-105'
                      : 'bg-slate-800/80 hover:bg-slate-700'
                  }`}
                >
                  {av}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Mode Switcher Tabs */}
        <div className="grid grid-cols-2 gap-2 bg-slate-900 p-1 rounded-xl border border-slate-800">
          <button
            type="button"
            onClick={() => {
              setTab('create');
              setError(null);
            }}
            className={`py-2.5 rounded-lg text-sm font-bold transition ${
              tab === 'create'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Start a Room
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('join');
              setError(null);
            }}
            className={`py-2.5 rounded-lg text-sm font-bold transition ${
              tab === 'join'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Join a Room
          </button>
        </div>

        {error && (
          <div className="px-4 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-semibold text-center">
            {error}
          </div>
        )}

        {tab === 'join' ? (
          <form
            onSubmit={handleJoin}
            className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-col gap-3"
          >
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
              4-Letter Room Code
            </label>
            <input
              type="text"
              maxLength={6}
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              placeholder="ABCD"
              className="w-full px-4 py-3.5 rounded-xl bg-slate-950 border border-slate-700 text-center text-2xl font-black tracking-[0.35em] text-white uppercase focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-base transition active:scale-[0.99]"
            >
              {busy ? 'Hopping in...' : 'Let’s Play →'}
            </button>
          </form>
        ) : (
          <form
            onSubmit={handleCreate}
            className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-col gap-4"
          >
            {/* Tournament Mode */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Tournament Format
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMode('gauntlet')}
                  className={`p-3 rounded-xl border text-left transition ${
                    mode === 'gauntlet'
                      ? 'bg-indigo-600/20 border-indigo-400 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold text-xs">
                    <Users className="w-3.5 h-3.5 text-indigo-400" />
                    Office Gauntlet
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Everyone plays every round. Best for 3–100+ players.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('bracket')}
                  className={`p-3 rounded-xl border text-left transition ${
                    mode === 'bracket'
                      ? 'bg-indigo-600/20 border-indigo-400 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold text-xs">
                    <Trophy className="w-3.5 h-3.5 text-amber-400" />
                    Elimination Bracket
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    1v1 knockout rounds until 1 champion remains.
                  </p>
                </button>
              </div>
            </div>

            {/* Presets */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                Game Playlist ({playlist.length} selected)
              </label>
              <div className="flex flex-col gap-1.5 mb-2.5">
                {PRESET_PLAYLISTS.map((p) => {
                  const active =
                    playlist.length === p.games.length &&
                    p.games.every((g, i) => playlist[i] === g);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPlaylist(p.games)}
                      className={`px-3 py-2 rounded-xl border text-left transition ${
                        active
                          ? 'bg-indigo-600/20 border-indigo-400'
                          : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="text-xs font-bold text-white">
                        {p.label}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {p.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Individual Game Toggles */}
              <div className="grid grid-cols-3 gap-1.5">
                {ALL_GAME_IDS.map((id) => {
                  const g = GAME_CATALOG[id];
                  const selected = playlist.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => toggleGame(id)}
                      className={`p-2 rounded-xl border text-center transition ${
                        selected
                          ? 'bg-indigo-600/25 border-indigo-400 text-white'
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
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold text-base transition active:scale-[0.99] flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/25"
            >
              <Zap className="w-4 h-4" />
              {busy ? 'Setting up room...' : 'Open the Room'}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
