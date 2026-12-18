import crypto from 'node:crypto';
import { neon } from '@neondatabase/serverless';
import type { ScoreEntry, User } from '../domain/models.js';
import type { InMemoryStore } from './store.js';

export interface NewScore {
  gameId: string;
  playerName: string;
  score: number;
  level?: number;
  userId?: string;
}

/** Persistence for players and their scores; rooms stay in memory. */
export interface PlayerRepository {
  readonly mode: string;
  findUserByUsername(username: string): Promise<User | undefined>;
  /** Throws `UsernameTakenError` when the name exists (case-insensitive). */
  createUser(username: string, passwordHash: string, email?: string): Promise<User>;
  getLeaderboard(gameId: string, limit?: number): Promise<ScoreEntry[]>;
  addScore(input: NewScore): Promise<ScoreEntry>;
}

export class UsernameTakenError extends Error {
  constructor() {
    super('Username already exists.');
  }
}

export function clampLeaderboardLimit(limit = 10): number {
  return Math.max(1, Math.min(Math.floor(limit), 50));
}

export function normalizeScore(input: NewScore): Required<Omit<NewScore, 'userId'>> & { userId: string | null } {
  return {
    gameId: input.gameId,
    playerName: input.playerName.trim().slice(0, 32) || 'Guest',
    score: Math.max(0, Math.floor(input.score)),
    level: Math.max(1, Math.floor(input.level ?? 1)),
    userId: input.userId ?? null,
  };
}

export class InMemoryPlayerRepository implements PlayerRepository {
  readonly mode = 'in-memory-seeded';

  constructor(private readonly store: InMemoryStore) {}

  async findUserByUsername(username: string) {
    return this.store.findUserByUsername(username);
  }

  async createUser(username: string, passwordHash: string, email?: string) {
    if (this.store.findUserByUsername(username)) throw new UsernameTakenError();
    return this.store.createUser(username, passwordHash, email);
  }

  async getLeaderboard(gameId: string, limit = 10) {
    return this.store.getLeaderboard(gameId, limit);
  }

  async addScore(input: NewScore) {
    return this.store.addScore(input);
  }
}

/** Runs one parameterized statement and returns its rows. */
export type SqlQuery = (text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;

export const PLAYER_SCHEMA_SQL = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    email TEXT,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower_idx ON users (lower(username))`,
  `CREATE TABLE IF NOT EXISTS scores (
    id TEXT PRIMARY KEY,
    game_id TEXT NOT NULL,
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    player_name TEXT NOT NULL,
    score INTEGER NOT NULL CHECK (score >= 0),
    level INTEGER NOT NULL DEFAULT 1 CHECK (level >= 1),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS scores_game_rank_idx ON scores (game_id, score DESC, level DESC)`,
];

const PG_UNIQUE_VIOLATION = '23505';

function toIso(value: unknown): string {
  return value instanceof Date ? value.toISOString() : new Date(String(value)).toISOString();
}

function toUser(row: Record<string, unknown>): User {
  return {
    id: String(row.id),
    username: String(row.username),
    email: row.email == null ? undefined : String(row.email),
    passwordHash: String(row.password_hash),
    createdAt: toIso(row.created_at),
  };
}

function toScore(row: Record<string, unknown>): ScoreEntry {
  return {
    id: String(row.id),
    gameId: String(row.game_id),
    playerName: String(row.player_name),
    score: Number(row.score),
    level: Number(row.level),
    createdAt: toIso(row.created_at),
  };
}

export class PostgresPlayerRepository implements PlayerRepository {
  readonly mode = 'postgres';
  private ready: Promise<void> | null = null;

  constructor(private readonly sql: SqlQuery) {}

  /** Creates the tables once per process; safe to run on every cold start. */
  private ensureSchema(): Promise<void> {
    this.ready ??= (async () => {
      for (const statement of PLAYER_SCHEMA_SQL) await this.sql(statement);
    })().catch((err) => {
      this.ready = null;
      throw err;
    });
    return this.ready;
  }

  async findUserByUsername(username: string) {
    await this.ensureSchema();
    const rows = await this.sql('SELECT * FROM users WHERE lower(username) = lower($1) LIMIT 1', [
      username.trim(),
    ]);
    return rows[0] ? toUser(rows[0]) : undefined;
  }

  async createUser(username: string, passwordHash: string, email?: string) {
    await this.ensureSchema();
    try {
      const rows = await this.sql(
        `INSERT INTO users (id, username, email, password_hash)
         VALUES ($1, $2, $3, $4) RETURNING *`,
        [`user-${crypto.randomUUID()}`, username.trim(), email?.trim().toLowerCase() || null, passwordHash]
      );
      return toUser(rows[0]);
    } catch (err) {
      if ((err as { code?: string }).code === PG_UNIQUE_VIOLATION) throw new UsernameTakenError();
      throw err;
    }
  }

  async getLeaderboard(gameId: string, limit = 10) {
    await this.ensureSchema();
    const rows = await this.sql(
      `SELECT * FROM scores WHERE game_id = $1
       ORDER BY score DESC, level DESC, created_at ASC LIMIT $2`,
      [gameId, clampLeaderboardLimit(limit)]
    );
    return rows.map(toScore);
  }

  async addScore(input: NewScore) {
    await this.ensureSchema();
    const s = normalizeScore(input);
    const rows = await this.sql(
      `INSERT INTO scores (id, game_id, user_id, player_name, score, level)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [`sc-${crypto.randomUUID()}`, s.gameId, s.userId, s.playerName, s.score, s.level]
    );
    return toScore(rows[0]);
  }
}

/** Uses Neon when DATABASE_URL is set, otherwise the seeded in-memory store. */
export function createPlayerRepository(
  store: InMemoryStore,
  databaseUrl = process.env.DATABASE_URL
): PlayerRepository {
  if (!databaseUrl) return new InMemoryPlayerRepository(store);
  const client = neon(databaseUrl);
  return new PostgresPlayerRepository((text, params) => client.query(text, params ?? []));
}
