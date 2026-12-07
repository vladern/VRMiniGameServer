export interface Game {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  players: string;
  controls: string;
  accentColor: string;
}

export interface Category {
  id: string;
  name: string;
  description: string;
}

export interface User {
  id: string;
  username: string;
  email?: string;
  passwordHash: string;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  username: string;
  email?: string | null;
}

export interface ScoreEntry {
  id: string;
  gameId: string;
  playerName: string;
  score: number;
  level: number;
  createdAt: string;
}

export type RoomStatus = 'WAITING' | 'PLAYING' | 'FINISHED';

export interface MatchRoom {
  id: string;
  gameId: string;
  hostName: string;
  guestName: string | null;
  status: RoomStatus;
  hostScore: number;
  guestScore: number;
  hostState: string | null;
  guestState: string | null;
  hostSignal: string | null;
  guestSignal: string | null;
  createdAt: string;
  updatedAt: string;
}
