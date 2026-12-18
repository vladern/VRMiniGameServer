import { PGlite } from '@electric-sql/pglite';
import { beforeEach, describe, expect, it } from 'vitest';
import { buildYogaServer } from '../src/graphql/yoga.js';
import {
  PostgresPlayerRepository,
  UsernameTakenError,
  createPlayerRepository,
} from '../src/infrastructure/player-repository.js';
import { InMemoryStore } from '../src/infrastructure/store.js';

function pgliteRepository(): PostgresPlayerRepository {
  const db = new PGlite();
  return new PostgresPlayerRepository(async (text, params) => (await db.query(text, params ?? [])).rows as Record<string, unknown>[]);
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

describe('PostgresPlayerRepository', () => {
  let repo: PostgresPlayerRepository;
  beforeEach(() => {
    repo = pgliteRepository();
  });

  it('creates users and finds them case-insensitively', async () => {
    const created = await repo.createUser('  NeoPlayer ', 'hash', 'Neo@Mail.dev');
    expect(created).toMatchObject({ username: 'NeoPlayer', email: 'neo@mail.dev', passwordHash: 'hash' });
    expect((await repo.findUserByUsername('neoplayer'))?.id).toBe(created.id);
    expect(await repo.findUserByUsername('ghost')).toBeUndefined();
  });

  it('rejects a duplicate username regardless of case', async () => {
    await repo.createUser('NeoPlayer', 'hash');
    await expect(repo.createUser('NEOPLAYER', 'hash')).rejects.toBeInstanceOf(UsernameTakenError);
  });

  it('ranks scores per game by score, then level, and clamps the limit', async () => {
    await repo.addScore({ gameId: 'a-blast', playerName: 'Low', score: 100, level: 1 });
    await repo.addScore({ gameId: 'a-blast', playerName: 'TieLowLevel', score: 500, level: 2 });
    await repo.addScore({ gameId: 'a-blast', playerName: 'TieHighLevel', score: 500, level: 3 });
    await repo.addScore({ gameId: 'cyber-pong', playerName: 'Other', score: 9999 });

    const board = await repo.getLeaderboard('a-blast', 10);
    expect(board.map((s) => s.playerName)).toEqual(['TieHighLevel', 'TieLowLevel', 'Low']);
    expect(await repo.getLeaderboard('a-blast', 0)).toHaveLength(1);
  });

  it('normalizes score input like the in-memory store', async () => {
    const entry = await repo.addScore({ gameId: 'neon-tetris', playerName: '   ', score: -5.7, level: 0 });
    expect(entry).toMatchObject({ playerName: 'Guest', score: 0, level: 1 });
    expect(Number.isNaN(Date.parse(entry.createdAt))).toBe(false);
  });
});

describe('GraphQL on Postgres storage', () => {
  it('reports postgres storage, registers, logs in and keeps scores of the signed-in player', async () => {
    const yoga = buildYogaServer(new InMemoryStore(), pgliteRepository());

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

describe('createPlayerRepository', () => {
  it('falls back to the in-memory store without DATABASE_URL', () => {
    expect(createPlayerRepository(new InMemoryStore(), '').mode).toBe('in-memory-seeded');
  });

  it('uses Postgres when DATABASE_URL is set', () => {
    expect(createPlayerRepository(new InMemoryStore(), 'postgresql://u:p@example.neon.tech/db').mode).toBe('postgres');
  });
});
