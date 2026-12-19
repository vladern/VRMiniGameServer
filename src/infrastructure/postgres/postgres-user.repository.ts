import crypto from 'node:crypto';
import { UsernameTakenError } from '../../domain/player/player.errors.js';
import type { User } from '../../domain/player/player.types.js';
import type { NewUser, UserRepository } from '../../domain/ports/user-repository.port.js';
import type { PostgresDatabase } from './postgres-database.js';
import { toUser } from './to-user.js';

const PG_UNIQUE_VIOLATION = '23505';

export class PostgresUserRepository implements UserRepository {
  constructor(private readonly db: PostgresDatabase) {}

  async findByUsername(username: string): Promise<User | undefined> {
    const rows = await this.db.query('SELECT * FROM users WHERE lower(username) = lower($1) LIMIT 1', [
      username.trim(),
    ]);
    return rows[0] ? toUser(rows[0]) : undefined;
  }

  async create({ username, passwordHash, email }: NewUser): Promise<User> {
    try {
      const rows = await this.db.query(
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
}
