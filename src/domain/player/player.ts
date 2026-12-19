import type { PublicUser, User } from './player.types.js';

/** Leaves the password hash out. */
export function toPublicUser(user: User): PublicUser {
  return { id: user.id, username: user.username, email: user.email ?? null };
}

