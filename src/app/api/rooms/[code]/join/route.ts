import { NextRequest, NextResponse } from 'next/server';
import { getRoom, saveRoom } from '@/lib/store';

export async function POST(
  req: NextRequest,
  { params }: { params: { code: string } }
) {
  try {
    const room = await getRoom(params.code);
    if (!room) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    }

    const body = await req.json();
    const name = String(body.name || 'Player').trim().slice(0, 18) || 'Player';
    const avatar = String(body.avatar || '🐼');
    const playerId =
      typeof body.playerId === 'string' && body.playerId.length > 4
        ? body.playerId
        : `p_${Math.random().toString(36).slice(2, 10)}`;

    const now = Date.now();
    const existing = room.players[playerId];
    if (existing) {
      existing.name = name;
      existing.avatar = avatar;
      existing.lastSeenAt = now;
    } else {
      const isLateBracket =
        room.mode === 'bracket' && room.phase !== 'lobby';
      room.players[playerId] = {
        id: playerId,
        name,
        avatar,
        score: 0,
        roundScore: 0,
        isHost: Object.keys(room.players).length === 0,
        eliminated: isLateBracket,
        joinedAt: now,
        lastSeenAt: now,
      };
    }

    const saved = await saveRoom(room);
    return NextResponse.json({ room: saved, playerId, serverNow: Date.now() });
  } catch (err) {
    console.error('Join room error:', err);
    return NextResponse.json({ error: 'Failed to join room' }, { status: 500 });
  }
}
