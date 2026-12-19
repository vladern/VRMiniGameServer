export interface ScoreEntry {
  id: string;
  gameId: string;
  playerName: string;
  score: number;
  level: number;
  createdAt: string;
}

export interface NewScore {
  gameId: string;
  playerName: string;
  score: number;
  level?: number;
  userId?: string;
}

export interface NormalizedScore {
  gameId: string;
  playerName: string;
  score: number;
  level: number;
  userId: string | null;
}

export function clampLeaderboardLimit(limit = 10): number {
  return Math.max(1, Math.min(Math.floor(limit), 50));
}

export function normalizeScore(input: NewScore): NormalizedScore {
  return {
    gameId: input.gameId,
    playerName: input.playerName.trim().slice(0, 32) || 'Guest',
    score: Math.max(0, Math.floor(input.score)),
    level: Math.max(1, Math.floor(input.level ?? 1)),
    userId: input.userId ?? null,
  };
}
