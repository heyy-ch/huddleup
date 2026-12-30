import { NextRequest, NextResponse } from 'next/server';
import { getRoom, saveRoom } from '@/lib/store';
import {
  advanceRoomIfTimerExpired,
  applyDuelMove,
  finalizeRound,
  startRound,
} from '@/lib/tournament';
import { GameId, TournamentMode } from '@/lib/types';

export async function POST(
  req: NextRequest,
  { params }: { params: { code: string } }
) {
  try {
    const room = await getRoom(params.code);
    if (!room) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    }

    advanceRoomIfTimerExpired(room);

    const body = await req.json();
    const { playerId, type, payload } = body as {
      playerId: string;
      type: string;
      payload?: Record<string, unknown>;
    };

    const player = room.players[playerId];
    if (!player) {
      return NextResponse.json({ error: 'Player not in room' }, { status: 403 });
    }
    player.lastSeenAt = Date.now();

    if (type === 'update_settings') {
      if (!player.isHost) {
        return NextResponse.json({ error: 'Host only' }, { status: 403 });
      }
      if (room.phase !== 'lobby') {
        return NextResponse.json(
          { error: 'Can only edit settings in lobby' },
          { status: 400 }
        );
      }
      if (payload?.mode === 'gauntlet' || payload?.mode === 'bracket') {
        room.mode = payload.mode as TournamentMode;
      }
      if (Array.isArray(payload?.playlist) && payload.playlist.length > 0) {
        room.playlist = payload.playlist as GameId[];
      }
    } else if (type === 'start_tournament') {
      if (!player.isHost) {
        return NextResponse.json({ error: 'Host only' }, { status: 403 });
      }
      if (room.playlist.length === 0) {
        return NextResponse.json(
          { error: 'Select at least 1 game' },
          { status: 400 }
        );
      }
      for (const p of Object.values(room.players)) {
        p.score = 0;
        p.roundScore = 0;
        p.eliminated = false;
      }
      room.bracketHistory = [];
      room.pastPairings = [];
      startRound(room, 0);
    } else if (type === 'next_round') {
      if (!player.isHost) {
        return NextResponse.json({ error: 'Host only' }, { status: 403 });
      }
      startRound(room, room.currentRoundIndex + 1);
    } else if (type === 'end_round_early') {
      if (!player.isHost) {
        return NextResponse.json({ error: 'Host only' }, { status: 403 });
      }
      finalizeRound(room);
    } else if (type === 'restart_lobby') {
      if (!player.isHost) {
        return NextResponse.json({ error: 'Host only' }, { status: 403 });
      }
      room.phase = 'lobby';
      room.currentRoundIndex = 0;
      room.matches = [];
      room.submissions = {};
      room.bracketHistory = [];
      room.pastPairings = [];
      for (const p of Object.values(room.players)) {
        p.score = 0;
        p.roundScore = 0;
        p.eliminated = false;
      }
    } else if (type === 'duel_move') {
      const res = applyDuelMove(room, playerId, {
        matchId: String(payload?.matchId || ''),
        move: payload?.move,
      });
      if (!res.ok) {
        return NextResponse.json({ error: res.error }, { status: 400 });
      }
      advanceRoomIfTimerExpired(room);
    } else if (type === 'submit_score') {
      if (room.phase !== 'playing') {
        return NextResponse.json(
          { error: 'Round is not active' },
          { status: 400 }
        );
      }
      const rawScore = Math.max(0, Math.min(200, Number(payload?.score || 0)));
      const timeMs = Math.max(0, Number(payload?.timeMs || 0));
      const detail = String(payload?.detail || '').slice(0, 80);
      const finished = Boolean(payload?.finished);

      const prev = room.submissions[playerId];
      // Only overwrite if not already finished, or if new submission is finished / higher score
      if (!prev || !prev.finished || (finished && rawScore >= prev.score)) {
        room.submissions[playerId] = {
          playerId,
          score: Math.round(rawScore),
          timeMs: Math.round(timeMs),
          detail,
          finished,
          updatedAt: Date.now(),
        };
      }
      advanceRoomIfTimerExpired(room);
    } else {
      return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
    }

    const saved = await saveRoom(room);
    return NextResponse.json({ room: saved, serverNow: Date.now() });
  } catch (err) {
    console.error('Action error:', err);
    return NextResponse.json(
      { error: 'Failed to process action' },
      { status: 500 }
    );
  }
}
