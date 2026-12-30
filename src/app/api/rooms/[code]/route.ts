import { NextRequest, NextResponse } from 'next/server';
import {
  getRoom,
  isPersistentStoreConfigured,
  saveRoom,
} from '@/lib/store';
import { advanceRoomIfTimerExpired } from '@/lib/tournament';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: { code: string } }
) {
  const room = await getRoom(params.code);
  if (!room) {
    return NextResponse.json({ error: 'Room not found' }, { status: 404 });
  }

  const changed = advanceRoomIfTimerExpired(room);
  if (changed) {
    await saveRoom(room);
  }

  const clientVersion = Number(req.nextUrl.searchParams.get('v') || 0);
  if (!changed && clientVersion > 0 && clientVersion === room.version) {
    return NextResponse.json({
      unchanged: true,
      version: room.version,
      serverNow: Date.now(),
    });
  }

  return NextResponse.json({
    room,
    serverNow: Date.now(),
    persistent: isPersistentStoreConfigured(),
  });
}
