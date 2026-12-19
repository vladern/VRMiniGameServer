import crypto from 'node:crypto';
import { UsernameTakenError } from '../../domain/player/player.errors.js';
import type { User } from '../../domain/player/player.types.js';
import type { NewUser, UserRepository } from '../../domain/ports/user-repository.port.js';

export class InMemoryUserRepository implements UserRepository {
  constructor(private readonly users: User[] = []) {}

  async findByUsername(username: string): Promise<User | undefined> {
    return this.find(username);
  }

  async create({ username, passwordHash, email }: NewUser): Promise<User> {
    if (this.find(username)) throw new UsernameTakenError();
    const user: User = {
      id: `user-${crypto.randomUUID().slice(0, 8)}`,
      username: username.trim(),
      email: email?.trim().toLowerCase() || undefined,
      passwordHash,
      createdAt: new Date().toISOString(),
    };
    this.users.push(user);
    return user;
  }

  private find(username: string): User | undefined {
    const normalized = username.trim().toLowerCase();
    return this.users.find((user) => user.username.toLowerCase() === normalized);
  }
}
