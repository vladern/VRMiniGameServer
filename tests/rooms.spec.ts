import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createArcade } from '../src/composition-root.js';
import { MATCH_ROOM_TTL_MS, WAITING_ROOM_TTL_MS } from '../src/domain/room/room.constants.js';
import { isRoomStale } from '../src/domain/room/room.js';
import { createInMemoryStorage } from '../src/infrastructure/memory/in-memory-storage.js';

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

describe('room expiry', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: START });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts with no rooms', async () => {
    expect(await createArcade(createInMemoryStorage()).roomFinder.list()).toEqual([]);
  });

  it('stops listing and finding an abandoned waiting room', async () => {
    const arcade = createArcade(createInMemoryStorage());
    const old = await arcade.roomCreator.run('cyber-pong', 'Alice');
    vi.setSystemTime(START + WAITING_ROOM_TTL_MS + 1);
    const fresh = await arcade.roomCreator.run('neon-tetris', 'Bob');

    expect((await arcade.roomFinder.list()).map((r) => r.id)).toEqual([fresh.id]);
    expect(await arcade.roomFinder.run(old.id)).toBeNull();
  });

  it('keeps a waiting room joinable while its host keeps pinging', async () => {
    const arcade = createArcade(createInMemoryStorage());
    const room = await arcade.roomCreator.run('cyber-pong', 'Alice');
    for (let minute = 1; minute <= 25; minute++) {
      vi.setSystemTime(START + minute * 60_000);
      await arcade.roomStateSynchronizer.run(room.id, { role: 'host', stateJson: '{}' });
    }
    expect((await arcade.roomFinder.list())[0]).toMatchObject({ id: room.id, status: 'WAITING' });
    expect((await arcade.roomJoiner.run(room.id, 'Bob')).status).toBe('PLAYING');
  });

  it('rejects joining an expired room', async () => {
    const arcade = createArcade(createInMemoryStorage());
    const room = await arcade.roomCreator.run('cyber-pong', 'Alice');
    vi.setSystemTime(START + WAITING_ROOM_TTL_MS + 1);
    await expect(arcade.roomJoiner.run(room.id, 'Bob')).rejects.toThrow('Room not found');
  });

  it('keeps a match alive while its state keeps syncing', async () => {
    const arcade = createArcade(createInMemoryStorage());
    const room = await arcade.roomCreator.run('cyber-pong', 'Alice');
    await arcade.roomJoiner.run(room.id, 'Bob');
    vi.setSystemTime(START + MATCH_ROOM_TTL_MS - 1);
    await arcade.roomStateSynchronizer.run(room.id, { role: 'host', stateJson: '{}' });
    vi.setSystemTime(START + MATCH_ROOM_TTL_MS + 1);
    expect((await arcade.roomFinder.run(room.id))?.status).toBe('PLAYING');
  });
});

describe('taking the guest seat', () => {
  it('lets only one of two simultaneous guests in, and the same guest back in', async () => {
    const arcade = createArcade(createInMemoryStorage());
    const room = await arcade.roomCreator.run('cyber-pong', 'Alice');
    const results = await Promise.allSettled([
      arcade.roomJoiner.run(room.id, 'Bob'),
      arcade.roomJoiner.run(room.id, 'Carol'),
    ]);
    expect(results.map((r) => r.status)).toEqual(['fulfilled', 'rejected']);
    expect((await arcade.roomJoiner.run(room.id, 'bob')).guestName).toBe('bob');
  });

  it('rejects joining a finished match', async () => {
    const arcade = createArcade(createInMemoryStorage());
    const room = await arcade.roomCreator.run('cyber-pong', 'Alice');
    await arcade.roomStateSynchronizer.run(room.id, { role: 'host', stateJson: '{}', status: 'FINISHED' });
    await expect(arcade.roomJoiner.run(room.id, 'Bob')).rejects.toThrow(`Room ${room.id} is already finished`);
  });
});
