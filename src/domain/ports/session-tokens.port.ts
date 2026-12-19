import type { PlayerIdentity } from '../player/player.types.js';

export interface SessionTokens {
  issue(player: PlayerIdentity): string;
  /** Null for expired, forged or malformed tokens. */
  verify(token: string): PlayerIdentity | null;
}
