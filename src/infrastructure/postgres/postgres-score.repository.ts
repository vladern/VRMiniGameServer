import crypto from 'node:crypto';
import type { ScoreRepository } from '../../domain/ports/score-repository.port.js';
import { type NewScore, type ScoreEntry, clampLeaderboardLimit, normalizeScore } from '../../domain/score/score.js';
import { type PostgresDatabase, toIso } from './postgres-database.js';

function toScore(row: Record<string, unknown>): ScoreEntry {
  return {
    id: String(row.id),
    gameId: String(row.game_id),
    playerName: String(row.player_name),
    score: Number(row.score),
    level: Number(row.level),
    createdAt: toIso(row.created_at),
  };
}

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
