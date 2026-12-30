import { Redis } from '@upstash/redis';
import { RoomState } from './types';

const ROOM_TTL_SECONDS = 60 * 60 * 6; // 6 hours

declare global {
  // eslint-disable-next-line no-var
  var __breakroomStore: Map<string, RoomState> | undefined;
}

const memoryStore: Map<string, RoomState> =
  globalThis.__breakroomStore ?? new Map<string, RoomState>();
if (!globalThis.__breakroomStore) {
  globalThis.__breakroomStore = memoryStore;
}

function getRedisClient(): Redis | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

  if (!url || !token) return null;
  return new Redis({ url, token });
}

export function isPersistentStoreConfigured(): boolean {
  return Boolean(
    (process.env.UPSTASH_REDIS_REST_URL &&
      process.env.UPSTASH_REDIS_REST_TOKEN) ||
      (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN)
  );
}

function roomKey(code: string): string {
  return `breakroom:room:${code.toUpperCase()}`;
}

export async function getRoom(code: string): Promise<RoomState | null> {
  const normalized = code.trim().toUpperCase();
  const redis = getRedisClient();
  if (redis) {
    const data = await redis.get<RoomState>(roomKey(normalized));
    return data ?? null;
  }
  return memoryStore.get(normalized) ?? null;
}

export async function saveRoom(room: RoomState): Promise<RoomState> {
  const normalized = room.code.toUpperCase();
  room.code = normalized;
  room.version = (room.version ?? 0) + 1;

  const redis = getRedisClient();
  if (redis) {
    await redis.set(roomKey(normalized), room, { ex: ROOM_TTL_SECONDS });
  } else {
    memoryStore.set(normalized, room);
  }
  return room;
}

export async function generateUniqueRoomCode(): Promise<string> {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 20; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    const existing = await getRoom(code);
    if (!existing) return code;
  }
  return Math.random().toString(36).substring(2, 6).toUpperCase();
}
