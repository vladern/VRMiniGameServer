import type { NewScore, ScoreEntry } from '../score/score.types.js';

export interface ScoreRepository {
  /** Best first: by score, then by level. */
  getLeaderboard(gameId: string, limit?: number): Promise<ScoreEntry[]>;
  add(score: NewScore): Promise<ScoreEntry>;
}
