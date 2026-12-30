'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { RoomState } from '@/lib/types';

export function getOrCreatePlayerId(): string {
  if (typeof window === 'undefined') return '';
  let id = window.localStorage.getItem('breakroom_player_id');
  if (!id) {
    id = `p_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
    window.localStorage.setItem('breakroom_player_id', id);
  }
  return id;
}

export function useRoom(code: string) {
  const [room, setRoom] = useState<RoomState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [clockOffsetMs, setClockOffsetMs] = useState(0);
  const [persistent, setPersistent] = useState(true);
  const versionRef = useRef(0);

  const fetchRoom = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/rooms/${code.toUpperCase()}?v=${versionRef.current}`,
        { cache: 'no-store' }
      );
      if (res.status === 404) {
        setError('Room not found. Check the code or create a new room.');
        setLoading(false);
        return;
      }
      if (!res.ok) throw new Error('Failed to fetch room');
      const data = await res.json();
      if (typeof data.serverNow === 'number') {
        setClockOffsetMs(data.serverNow - Date.now());
      }
      if (typeof data.persistent === 'boolean') {
        setPersistent(data.persistent);
      }
      if (!data.unchanged && data.room) {
        versionRef.current = data.room.version;
        setRoom(data.room);
      }
      setError(null);
      setLoading(false);
    } catch {
      setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    versionRef.current = 0;
    fetchRoom();
  }, [fetchRoom]);

  useEffect(() => {
    const intervalMs =
      room?.phase === 'playing' || room?.phase === 'countdown'
        ? 500
        : room?.phase === 'podium'
          ? 2500
          : 1200;

    const id = setInterval(fetchRoom, intervalMs);
    return () => clearInterval(id);
  }, [fetchRoom, room?.phase]);

  const sendAction = useCallback(
    async (type: string, payload?: Record<string, unknown>) => {
      const playerId = getOrCreatePlayerId();
      const res = await fetch(`/api/rooms/${code.toUpperCase()}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId, type, payload }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Action failed');
      }
      if (data.room) {
        versionRef.current = data.room.version;
        setRoom(data.room);
      }
      if (typeof data.serverNow === 'number') {
        setClockOffsetMs(data.serverNow - Date.now());
      }
      return data.room as RoomState;
    },
    [code]
  );

  return {
    room,
    setRoom,
    loading,
    error,
    clockOffsetMs,
    persistent,
    sendAction,
    refresh: fetchRoom,
  };
}
