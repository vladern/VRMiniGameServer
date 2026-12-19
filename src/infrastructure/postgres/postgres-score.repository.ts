import crypto from 'node:crypto';
import type { ScoreRepository } from '../../domain/ports/score-repository.port.js';
import { clampLeaderboardLimit, normalizeScore } from '../../domain/score/score.js';
import type { NewScore, ScoreEntry } from '../../domain/score/score.types.js';
import type { PostgresDatabase } from './postgres-database.js';
import { toScore } from './to-score.js';

export class PostgresScoreRepository implements ScoreRepository {
  constructor(private readonly db: PostgresDatabase) {}

  async getLeaderboard(gameId: string, limit?: number): Promise<ScoreEntry[]> {
    const rows = await this.db.query(
      `SELECT * FROM scores WHERE game_id = $1
       ORDER BY score DESC, level DESC, created_at ASC LIMIT $2`,
      [gameId, clampLeaderboardLimit(limit)]
    );
    return rows.map(toScore);
  }

  async add(input: NewScore): Promise<ScoreEntry> {
    const s = normalizeScore(input);
    const rows = await this.db.query(
      `INSERT INTO scores (id, game_id, user_id, player_name, score, level)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [`sc-${crypto.randomUUID()}`, s.gameId, s.userId, s.playerName, s.score, s.level]
    );
    return toScore(rows[0]);
  }
}
