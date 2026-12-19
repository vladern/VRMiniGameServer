import { MissingCredentialsError, UsernameTakenError } from '../../domain/player/player.errors.js';
import { toPublicUser } from '../../domain/player/player.js';
import type { PlayerSession } from '../../domain/player/player.types.js';
import type { PasswordHasher } from '../../domain/ports/password-hasher.port.js';
import type { SessionTokens } from '../../domain/ports/session-tokens.port.js';
import type { UserRepository } from '../../domain/ports/user-repository.port.js';
import type { Registration } from './registration.types.js';

export class PlayerRegistrar {
  constructor(
    private readonly users: UserRepository,
    private readonly passwords: PasswordHasher,
    private readonly tokens: SessionTokens
  ) {}

  async run({ username, password, email }: Registration): Promise<PlayerSession> {
    const cleanUsername = username.trim();
    if (!cleanUsername || !password) throw new MissingCredentialsError();
    // Checked before hashing because hashing is slow; the repository still guards against races.
    if (await this.users.findByUsername(cleanUsername)) throw new UsernameTakenError();
    const passwordHash = await this.passwords.hash(password);
    const user = await this.users.create({ username: cleanUsername, passwordHash, email });
    return { token: this.tokens.issue({ id: user.id, username: user.username }), user: toPublicUser(user) };
  }
}
