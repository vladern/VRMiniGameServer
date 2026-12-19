import { UnknownGameError } from '../../domain/catalog/game.js';
import type { GameCatalog } from '../../domain/ports/game-catalog.port.js';
import type { ScoreRepository } from '../../domain/ports/score-repository.port.js';
import type { SessionTokens } from '../../domain/ports/session-tokens.port.js';
import type { ScoreEntry } from '../../domain/score/score.js';

export interface ScoreSubmission {
  gameId: string;
  playerName: string;
  score: number;
  level?: number | null;
}

export class ScoreSubmitter {
  constructor(
    private readonly catalog: GameCatalog,
    private readonly scores: ScoreRepository,
    private readonly tokens: SessionTokens
  ) {}

  /** A valid session wins over the submitted name; without one the score counts as a guest's. */
  async run(submission: ScoreSubmission, sessionToken: string | null): Promise<ScoreEntry> {
    const game = await this.catalog.findGame(submission.gameId);
    if (!game) throw new UnknownGameError(submission.gameId);
    const player = sessionToken ? this.tokens.verify(sessionToken) : null;
    return this.scores.add({
      gameId: game.id,
      playerName: player?.username ?? submission.playerName,
      userId: player?.id,
      score: submission.score,
      level: submission.level ?? undefined,
    });
  }
}
