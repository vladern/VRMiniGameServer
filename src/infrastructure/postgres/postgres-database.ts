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

/** Creates the tables before the first statement, once per process. */
export class PostgresDatabase {
  private ready: Promise<void> | null = null;

  constructor(private readonly sql: SqlQuery) {}

  async query(text: string, params?: unknown[]): Promise<Record<string, unknown>[]> {
    await this.ensureSchema();
    return this.sql(text, params);
  }

  private ensureSchema(): Promise<void> {
    this.ready ??= (async () => {
      for (const statement of PLAYER_SCHEMA_SQL) await this.sql(statement);
    })().catch((err) => {
      this.ready = null;
      throw err;
    });
    return this.ready;
  }
}

export function toIso(value: unknown): string {
  return value instanceof Date ? value.toISOString() : new Date(String(value)).toISOString();
}
