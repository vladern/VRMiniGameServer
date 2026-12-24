import type { NewScore, NormalizedScore } from './score.types.js';

export function clampLeaderboardLimit(limit = 10): number {
  return Math.max(1, Math.min(Math.floor(limit), 50));
}

const cleanName = (name: string): string => name.trim().slice(0, 32);

/** A co-op run is listed under both names. */
function rowName({ playerName, partnerName }: NewScore): string {
  const player = cleanName(playerName) || 'Guest';
  const partner = cleanName(partnerName ?? '');
  return partner ? `${player} + ${partner}` : player;
}

export function normalizeScore(input: NewScore): NormalizedScore {
  return {
    gameId: input.gameId,
    playerName: rowName(input),
    score: Math.max(0, Math.floor(input.score)),
    level: Math.max(1, Math.floor(input.level ?? 1)),
    userId: input.userId ?? null,
  };
}
