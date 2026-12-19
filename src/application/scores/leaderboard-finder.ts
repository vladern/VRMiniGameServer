import type { ScoreRepository } from '../../domain/ports/score-repository.port.js';
import type { ScoreEntry } from '../../domain/score/score.types.js';

export class LeaderboardFinder {
  constructor(private readonly scores: ScoreRepository) {}

  run(gameId: string, limit?: number | null): Promise<ScoreEntry[]> {
    return this.scores.getLeaderboard(gameId, limit ?? undefined);
  }
}
