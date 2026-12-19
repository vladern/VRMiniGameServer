export interface ScoreSubmission {
  gameId: string;
  playerName: string;
  score: number;
  level?: number | null;
}
