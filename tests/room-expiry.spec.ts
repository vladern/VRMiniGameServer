import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  InMemoryStore,
  MATCH_ROOM_TTL_MS,
  WAITING_ROOM_TTL_MS,
  isRoomStale,
} from '../src/infrastructure/store.js';

const START = Date.parse('2026-01-01T12:00:00.000Z');
const at = (ms: number) => new Date(ms).toISOString();

describe('isRoomStale', () => {
  it('expires waiting rooms after the waiting TTL', () => {
    const room = { status: 'WAITING' as const, createdAt: at(START), updatedAt: at(START) };
    expect(isRoomStale(room, START + WAITING_ROOM_TTL_MS)).toBe(false);
    expect(isRoomStale(room, START + WAITING_ROOM_TTL_MS + 1)).toBe(true);
  });

  it.each(['PLAYING', 'FINISHED'] as const)('expires %s rooms after the match TTL', (status) => {
    const room = { status, createdAt: at(START), updatedAt: at(START) };
    expect(isRoomStale(room, START + MATCH_ROOM_TTL_MS)).toBe(false);
    expect(isRoomStale(room, START + MATCH_ROOM_TTL_MS + 1)).toBe(true);
  });

  it('measures from updatedAt and falls back to createdAt', () => {
    const now = START + WAITING_ROOM_TTL_MS + 1;
    expect(isRoomStale({ status: 'WAITING', createdAt: at(START), updatedAt: at(now) }, now)).toBe(false);
    expect(isRoomStale({ status: 'WAITING', createdAt: at(START) }, now)).toBe(true);
  });
});

describe('room expiry in the store', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: START });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts with no rooms', () => {
    expect(new InMemoryStore().listRooms()).toEqual([]);
  });

  it('stops listing and finding an abandoned waiting room', () => {
    const store = new InMemoryStore();
    const old = store.createRoom('cyber-pong', 'Alice');
    vi.setSystemTime(START + WAITING_ROOM_TTL_MS + 1);
    const fresh = store.createRoom('neon-tetris', 'Bob');

    expect(store.listRooms().map((r) => r.id)).toEqual([fresh.id]);
    expect(store.getRoom(old.id)).toBeUndefined();
  });

  it('keeps a waiting room joinable while its host keeps pinging', () => {
    const store = new InMemoryStore();
    const room = store.createRoom('cyber-pong', 'Alice');
    for (let minute = 1; minute <= 25; minute++) {
      vi.setSystemTime(START + minute * 60_000);
      store.syncRoomState(room.id, 'host', '{}');
    }
    expect(store.listRooms()[0]).toMatchObject({ id: room.id, status: 'WAITING' });
    expect(store.joinRoom(room.id, 'Bob').status).toBe('PLAYING');
  });

  it('rejects joining an expired room', () => {
    const store = new InMemoryStore();
    const room = store.createRoom('cyber-pong', 'Alice');
    vi.setSystemTime(START + WAITING_ROOM_TTL_MS + 1);
    expect(() => store.joinRoom(room.id, 'Bob')).toThrow('Room not found');
  });

  it('keeps a match alive while its state keeps syncing', () => {
    const store = new InMemoryStore();
    const room = store.createRoom('cyber-pong', 'Alice');
    store.joinRoom(room.id, 'Bob');
    vi.setSystemTime(START + MATCH_ROOM_TTL_MS - 1);
    store.syncRoomState(room.id, 'host', '{}');
    vi.setSystemTime(START + MATCH_ROOM_TTL_MS + 1);
    expect(store.getRoom(room.id)?.status).toBe('PLAYING');
  });
});
