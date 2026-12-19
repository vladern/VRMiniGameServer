import type { ScoreEntry } from '../../domain/score/score.types.js';
import { toIso } from './to-iso.js';

/** Reads a row of the scores table. */
export function toScore(row: Record<string, unknown>): ScoreEntry {
  return {
    id: String(row.id),
    gameId: String(row.game_id),
    playerName: String(row.player_name),
    score: Number(row.score),
    level: Number(row.level),
    createdAt: toIso(row.created_at),
  };
}
