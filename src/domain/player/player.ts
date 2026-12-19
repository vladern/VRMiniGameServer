import { DomainError } from '../domain.error.js';

export interface User {
  id: string;
  username: string;
  email?: string;
  passwordHash: string;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  username: string;
  email?: string | null;
}

/** Who a session token belongs to. */
export interface PlayerIdentity {
  id: string;
  username: string;
}

export interface PlayerSession {
  token: string;
  user: PublicUser;
}

/** Leaves the password hash out. */
export function toPublicUser(user: User): PublicUser {
  return { id: user.id, username: user.username, email: user.email ?? null };
}

export class UsernameTakenError extends DomainError {
  constructor() {
    super('Username already exists.');
  }
}

export class MissingCredentialsError extends DomainError {
  constructor() {
    super('Username and password are required.');
  }
}

/** Says the same for an unknown name and a wrong password, so names can't be probed. */
export class InvalidCredentialsError extends DomainError {
  constructor() {
    super('Invalid username or password.');
  }
}
