import { PGlite } from '@electric-sql/pglite';
import { beforeEach, describe, expect, it } from 'vitest';
import { createArcade, createPlayerStorage } from '../src/composition-root.js';
import { UsernameTakenError } from '../src/domain/player/player.errors.js';
import { buildYogaServer } from '../src/infrastructure/graphql/yoga.js';
import { createPostgresStorage } from '../src/infrastructure/postgres/postgres-storage.js';
import type { PlayerStorage } from '../src/infrastructure/storage.types.js';

function pgliteStorage(): PlayerStorage {
  const db = new PGlite();
  return createPostgresStorage(async (text, params) => (await db.query(text, params ?? [])).rows as Record<string, unknown>[]);
}

async function gql(
  yoga: ReturnType<typeof buildYogaServer>,
  query: string,
  variables?: Record<string, unknown>,
  token?: string
) {
  const response = await yoga.fetch('http://localhost:3333/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ query, variables }),
  });
  return response.json() as Promise<{ data?: Record<string, any>; errors?: Array<{ message: string }> }>;
}

describe('Postgres storage', () => {
  let storage: PlayerStorage;
  beforeEach(() => {
    storage = pgliteStorage();
  });

  it('creates users and finds them case-insensitively', async () => {
    const created = await storage.users.create({ username: '  NeoPlayer ', passwordHash: 'hash', email: 'Neo@Mail.dev' });
    expect(created).toMatchObject({ username: 'NeoPlayer', email: 'neo@mail.dev', passwordHash: 'hash' });
    expect((await storage.users.findByUsername('neoplayer'))?.id).toBe(created.id);
    expect(await storage.users.findByUsername('ghost')).toBeUndefined();
  });

  it('rejects a duplicate username regardless of case', async () => {
    await storage.users.create({ username: 'NeoPlayer', passwordHash: 'hash' });
    await expect(storage.users.create({ username: 'NEOPLAYER', passwordHash: 'hash' })).rejects.toBeInstanceOf(UsernameTakenError);
  });

  it('ranks scores per game by score, then level, and clamps the limit', async () => {
    await storage.scores.add({ gameId: 'a-blast', playerName: 'Low', score: 100, level: 1 });
    await storage.scores.add({ gameId: 'a-blast', playerName: 'TieLowLevel', score: 500, level: 2 });
    await storage.scores.add({ gameId: 'a-blast', playerName: 'TieHighLevel', score: 500, level: 3 });
    await storage.scores.add({ gameId: 'cyber-pong', playerName: 'Other', score: 9999 });

    const board = await storage.scores.getLeaderboard('a-blast', 10);
    expect(board.map((s) => s.playerName)).toEqual(['TieHighLevel', 'TieLowLevel', 'Low']);
    expect(await storage.scores.getLeaderboard('a-blast', 0)).toHaveLength(1);
  });

  it('normalizes score input like the in-memory store', async () => {
    const entry = await storage.scores.add({ gameId: 'neon-tetris', playerName: '   ', score: -5.7, level: 0 });
    expect(entry).toMatchObject({ playerName: 'Guest', score: 0, level: 1 });
    expect(Number.isNaN(Date.parse(entry.createdAt))).toBe(false);
  });
});

describe('GraphQL on Postgres storage', () => {
  it('reports postgres storage, registers, logs in and keeps scores of the signed-in player', async () => {
    const yoga = buildYogaServer(createArcade(pgliteStorage()));

    const health = await gql(yoga, '{ health { storageMode } }');
    expect(health.data?.health.storageMode).toBe('postgres');

    const reg = await gql(
      yoga,
      'mutation($input: RegisterInput!) { register(input: $input) { token user { username } } }',
      { input: { username: 'VRHero', password: 'pw' } }
    );
    expect(reg.errors).toBeUndefined();

    const dup = await gql(
      yoga,
      'mutation($input: RegisterInput!) { register(input: $input) { token } }',
      { input: { username: 'vrhero', password: 'pw' } }
    );
    expect(dup.errors?.[0].message).toBe('Username already exists.');

    const login = await gql(
      yoga,
      'mutation($input: LoginInput!) { login(input: $input) { token user { username } } }',
      { input: { username: 'vrhero', password: 'pw' } }
    );
    expect(login.data?.login.user.username).toBe('VRHero');
    const token = login.data?.login.token as string;

    const submit = 'mutation($input: SubmitScoreInput!) { submitScore(input: $input) { playerName score } }';
    const signed = await gql(yoga, submit, { input: { gameId: 'a-blast', playerName: 'Impostor', score: 900 } }, token);
    expect(signed.data?.submitScore).toEqual({ playerName: 'VRHero', score: 900 });

    const guest = await gql(yoga, submit, { input: { gameId: 'a-blast', playerName: 'Guesty', score: 300 } }, 'bad-token');
    expect(guest.data?.submitScore.playerName).toBe('Guesty');

    const board = await gql(yoga, '{ leaderboard(gameId: "a-blast") { playerName score } }');
    expect(board.data?.leaderboard).toEqual([
      { playerName: 'VRHero', score: 900 },
      { playerName: 'Guesty', score: 300 },
    ]);
  });
});

describe('createPlayerStorage', () => {
  it('falls back to the in-memory store without DATABASE_URL', () => {
    expect(createPlayerStorage('').mode).toBe('in-memory-seeded');
  });

  it('uses Postgres when DATABASE_URL is set', () => {
    expect(createPlayerStorage('postgresql://u:p@example.neon.tech/db').mode).toBe('postgres');
  });
});
