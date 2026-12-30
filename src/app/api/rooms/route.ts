import { NextRequest, NextResponse } from 'next/server';
import { PRESET_PLAYLISTS } from '@/lib/games/catalog';
import { generateUniqueRoomCode, saveRoom } from '@/lib/store';
import { GameId, RoomState, TournamentMode } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.name || 'Host').trim().slice(0, 18) || 'Host';
    const avatar = String(body.avatar || '🦊');
    const mode: TournamentMode =
      body.mode === 'bracket' ? 'bracket' : 'gauntlet';
    const playlist: GameId[] =
      Array.isArray(body.playlist) && body.playlist.length > 0
        ? body.playlist
        : PRESET_PLAYLISTS[1].games;

    const code = await generateUniqueRoomCode();
    const playerId =
      typeof body.playerId === 'string' && body.playerId.length > 4
        ? body.playerId
        : `p_${Math.random().toString(36).slice(2, 10)}`;

    const now = Date.now();
    const room: RoomState = {
      code,
      version: 0,
      mode,
      phase: 'lobby',
      playlist,
      currentRoundIndex: 0,
      countdownEndsAt: 0,
      roundStartedAt: 0,
      roundEndsAt: 0,
      seed: 1,
      players: {
        [playerId]: {
          id: playerId,
          name,
          avatar,
          score: 0,
          roundScore: 0,
          isHost: true,
          eliminated: false,
          joinedAt: now,
          lastSeenAt: now,
        },
      },
      matches: [],
      submissions: {},
      bracketHistory: [],
      pastPairings: [],
      createdAt: now,
    };

    const saved = await saveRoom(room);
    return NextResponse.json({ room: saved, playerId, serverNow: Date.now() });
  } catch (err) {
    console.error('Create room error:', err);
    return NextResponse.json(
      { error: 'Failed to create room' },
      { status: 500 }
    );
  }
}
