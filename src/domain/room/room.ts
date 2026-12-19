import { MATCH_ROOM_TTL_MS, WAITING_ROOM_TTL_MS } from './room.constants.js';
import { InvalidRoomRoleError, RoomFinishedError, RoomFullError } from './room.errors.js';
import type { MatchRoom, RoomRole, RoomStatus, RoomSync } from './room.types.js';

export function isRoomStale(
  room: Pick<MatchRoom, 'status' | 'createdAt'> & { updatedAt?: string },
  nowMs: number
): boolean {
  const ttl = room.status === 'WAITING' ? WAITING_ROOM_TTL_MS : MATCH_ROOM_TTL_MS;
  return nowMs - Date.parse(room.updatedAt || room.createdAt) > ttl;
}

/** Players may type the code in any case, with or without its `ROOM-` prefix. */
export function matchesRoomCode(room: Pick<MatchRoom, 'id'>, code: string): boolean {
  const clean = code.trim().toUpperCase();
  const withPrefix = clean && !clean.includes('-') ? `ROOM-${clean}` : clean;
  const id = room.id.toUpperCase();
  return id === clean || id === withPrefix;
}

export function parseRoomRole(role: string): RoomRole {
  if (role !== 'host' && role !== 'guest') throw new InvalidRoomRoleError();
  return role;
}

/** Unknown statuses are ignored instead of rejected. */
export function parseRoomStatus(status?: string | null): RoomStatus | undefined {
  return status === 'WAITING' || status === 'PLAYING' || status === 'FINISHED' ? status : undefined;
}

const cleanName = (name: string, fallback: string) => name.trim().slice(0, 32) || fallback;
const cleanScore = (score: number) => Math.max(0, Math.floor(score));

export function openRoom(id: string, gameId: string, hostName: string, now: Date): MatchRoom {
  const createdAt = now.toISOString();
  return {
    id,
    gameId,
    hostName: cleanName(hostName, 'Host'),
    guestName: null,
    status: 'WAITING',
    hostScore: 0,
    guestScore: 0,
    hostState: null,
    guestState: null,
    hostSignal: null,
    guestSignal: null,
    createdAt,
    updatedAt: createdAt,
  };
}

/** Joining again with the same name is fine, so a guest can reload the page. */
export function joinRoom(room: MatchRoom, guestName: string, now: Date): MatchRoom {
  if (room.status === 'FINISHED') throw new RoomFinishedError(room.id);
  const rawGuest = cleanName(guestName, 'Guest');
  const guest = rawGuest.toLowerCase() === room.hostName.toLowerCase() ? `${rawGuest} (P2)` : rawGuest;
  if (room.guestName && room.guestName.toLowerCase() !== guest.toLowerCase()) throw new RoomFullError(room.id);
  return { ...room, guestName: guest, status: 'PLAYING', updatedAt: now.toISOString() };
}

export function scoreRoom(room: MatchRoom, playerName: string, score: number, now: Date): MatchRoom {
  const isHost = playerName.trim().toLowerCase() === room.hostName.toLowerCase();
  return {
    ...room,
    [isHost ? 'hostScore' : 'guestScore']: cleanScore(score),
    updatedAt: now.toISOString(),
  };
}

export function syncRoom(room: MatchRoom, sync: RoomSync, now: Date): MatchRoom {
  const isHost = sync.role === 'host';
  const hasScore = typeof sync.score === 'number' && Number.isFinite(sync.score);
  return {
    ...room,
    [isHost ? 'hostState' : 'guestState']: sync.stateJson,
    ...(hasScore ? { [isHost ? 'hostScore' : 'guestScore']: cleanScore(sync.score as number) } : {}),
    status: sync.status ?? room.status,
    updatedAt: now.toISOString(),
  };
}

export function signalRoom(room: MatchRoom, role: RoomRole, signalJson: string, now: Date): MatchRoom {
  return {
    ...room,
    [role === 'host' ? 'hostSignal' : 'guestSignal']: signalJson,
    updatedAt: now.toISOString(),
  };
}
