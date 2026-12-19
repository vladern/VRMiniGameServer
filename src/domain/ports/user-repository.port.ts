import type { User } from '../player/player.types.js';

export interface NewUser {
  username: string;
  passwordHash: string;
  email?: string | null;
}

export interface UserRepository {
  /** Ignores case and surrounding spaces. */
  findByUsername(username: string): Promise<User | undefined>;
  /** Throws `UsernameTakenError` when the name exists (case-insensitive). */
  create(user: NewUser): Promise<User>;
}
