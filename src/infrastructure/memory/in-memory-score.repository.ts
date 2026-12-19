import crypto from 'node:crypto';
import type { ScoreRepository } from '../../domain/ports/score-repository.port.js';
import { clampLeaderboardLimit, normalizeScore } from '../../domain/score/score.js';
import type { NewScore, ScoreEntry } from '../../domain/score/score.types.js';

export class InMemoryScoreRepository implements ScoreRepository {
  constructor(private readonly scores: ScoreEntry[] = []) {}

  async getLeaderboard(gameId: string, limit?: number): Promise<ScoreEntry[]> {
    return this.scores
      .filter((entry) => entry.gameId === gameId)
      .sort((a, b) => b.score - a.score || b.level - a.level)
      .slice(0, clampLeaderboardLimit(limit));
  }

  async add(input: NewScore): Promise<ScoreEntry> {
    const { gameId, playerName, score, level } = normalizeScore(input);
    const entry: ScoreEntry = {
      id: `sc-${crypto.randomUUID().slice(0, 8)}`,
      gameId,
      playerName,
      score,
      level,
      createdAt: new Date().toISOString(),
    };
    this.scores.push(entry);
    return entry;
  }
}
