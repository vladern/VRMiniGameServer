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
  /** Second player of a co-op run. */
  partnerName?: string;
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
