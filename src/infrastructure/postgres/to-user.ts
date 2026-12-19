import type { User } from '../../domain/player/player.types.js';
import { toIso } from './to-iso.js';

/** Reads a row of the users table. */
export function toUser(row: Record<string, unknown>): User {
  return {
    id: String(row.id),
    username: String(row.username),
    email: row.email == null ? undefined : String(row.email),
    passwordHash: String(row.password_hash),
    createdAt: toIso(row.created_at),
  };
}
