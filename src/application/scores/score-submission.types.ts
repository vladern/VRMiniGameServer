export interface ScoreSubmission {
  gameId: string;
  playerName: string;
  score: number;
  level?: number | null;
  /** The other player of a co-op run: both names share one row. */
  partnerName?: string | null;
}
