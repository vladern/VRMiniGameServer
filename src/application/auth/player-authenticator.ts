import { InvalidCredentialsError } from '../../domain/player/player.errors.js';
import { toPublicUser } from '../../domain/player/player.js';
import type { PlayerSession } from '../../domain/player/player.types.js';
import type { PasswordHasher } from '../../domain/ports/password-hasher.port.js';
import type { SessionTokens } from '../../domain/ports/session-tokens.port.js';
import type { UserRepository } from '../../domain/ports/user-repository.port.js';

export class PlayerAuthenticator {
  constructor(
    private readonly users: UserRepository,
    private readonly passwords: PasswordHasher,
    private readonly tokens: SessionTokens
  ) {}

  async run(username: string, password: string): Promise<PlayerSession> {
    const user = await this.users.findByUsername(username);
    if (!user || !(await this.passwords.matches(password, user.passwordHash))) throw new InvalidCredentialsError();
    return { token: this.tokens.issue({ id: user.id, username: user.username }), user: toPublicUser(user) };
  }
}
