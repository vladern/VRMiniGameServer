import { PLAYER_SCHEMA_SQL } from './player-schema.js';
import type { SqlQuery } from './sql.types.js';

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

