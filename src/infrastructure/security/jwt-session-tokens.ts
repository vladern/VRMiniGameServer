import jwt from 'jsonwebtoken';
import type { PlayerIdentity } from '../../domain/player/player.types.js';
import type { SessionTokens } from '../../domain/ports/session-tokens.port.js';

export class JwtSessionTokens implements SessionTokens {
  constructor(private readonly secret: string) {}

  issue(player: PlayerIdentity): string {
    return jwt.sign({ sub: player.id, username: player.username }, this.secret, { expiresIn: '7d' });
  }

  verify(token: string): PlayerIdentity | null {
    try {
      const payload = jwt.verify(token, this.secret) as { sub?: string; username?: string };
      return payload.sub && payload.username ? { id: payload.sub, username: payload.username } : null;
    } catch {
      return null;
    }
  }
}
