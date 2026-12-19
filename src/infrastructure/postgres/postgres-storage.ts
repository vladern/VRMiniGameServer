import { neon } from '@neondatabase/serverless';
import type { PlayerStorage } from '../storage.types.js';
import { PostgresDatabase } from './postgres-database.js';
import { PostgresScoreRepository } from './postgres-score.repository.js';
import { PostgresUserRepository } from './postgres-user.repository.js';
import type { SqlQuery } from './sql.types.js';

export function createPostgresStorage(sql: SqlQuery): PlayerStorage {
  const db = new PostgresDatabase(sql);
  return { mode: 'postgres', users: new PostgresUserRepository(db), scores: new PostgresScoreRepository(db) };
}

export function createNeonStorage(databaseUrl: string): PlayerStorage {
  const client = neon(databaseUrl);
  return createPostgresStorage((text, params) => client.query(text, params ?? []));
}
